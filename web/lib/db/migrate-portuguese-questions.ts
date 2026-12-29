import type { Client, ResultSet } from "@libsql/client";

import { EDITAIS } from "@/lib/editais";

const OLD_ID = 1;
const NEW_ID = 11;

const COUNTS = `SELECT disciplina_id AS id, count(*) AS sessions, sum(feitas) AS questions, sum(acertos) AS correct,
  sum(chutes) AS guesses, min(data) AS first, max(data) AS last FROM registros GROUP BY disciplina_id`;

export type QuestionCounts = { sessions: number; questions: number; correct: number; guesses: number; first: string | null; last: string | null };
type Snapshot = { old: QuestionCounts; new: QuestionCounts; all: Pick<QuestionCounts, "sessions" | "questions" | "correct" | "guesses"> };

export type PortugueseQuestionsReport = {
  applied: boolean;
  /** Sessions that this run moved, or would move in a simulation. */
  sessions: number;
  before: Snapshot;
  after: Snapshot;
  /** Records of the 2024 discipline that are not questions: this migration leaves them there. */
  kept: { studiedTopics: number; notes: number; manualLevels: number };
};

function snapshot(result: ResultSet | undefined): Snapshot {
  const rows = (result?.rows ?? []).map((row) => ({
    id: Number(row.id),
    sessions: Number(row.sessions),
    questions: Number(row.questions),
    correct: Number(row.correct),
    guesses: Number(row.guesses),
    first: String(row.first),
    last: String(row.last),
  }));
  const of = (id: number): QuestionCounts => {
    const row = rows.find((item) => item.id === id);
    return row
      ? { sessions: row.sessions, questions: row.questions, correct: row.correct, guesses: row.guesses, first: row.first, last: row.last }
      : { sessions: 0, questions: 0, correct: 0, guesses: 0, first: null, last: null };
  };
  const total = (key: "sessions" | "questions" | "correct" | "guesses") => rows.reduce((sum, row) => sum + row[key], 0);
  return { old: of(OLD_ID), new: of(NEW_ID), all: { sessions: total("sessions"), questions: total("questions"), correct: total("correct"), guesses: total("guesses") } };
}

async function assertPortuguese(client: Client): Promise<void> {
  const { rows } = await client.execute(`SELECT id, nome FROM disciplinas WHERE id IN (${OLD_ID}, ${NEW_ID})`);
  const names = rows.filter((row) => String(row.nome).startsWith("Língua Portuguesa"));
  if (names.length !== 2) throw new Error(`Nothing was written. Disciplines ${OLD_ID} and ${NEW_ID} must both be "Língua Portuguesa".`);
}

/**
 * Moves the Portuguese questions of the Pré-edital to the Pós-edital, whose topics are the same. Only
 * `disciplina_id` changes: dates, topics and results stay as they were recorded. Safe to repeat. To undo:
 * UPDATE registros SET disciplina_id = 1 WHERE disciplina_id = 11 AND data < '2026-12-28'
 */
export async function migratePortugueseQuestions(client: Client, options: { apply: boolean }): Promise<PortugueseQuestionsReport> {
  await assertPortuguese(client);
  const cutoff = EDITAIS["pos-edital"].from;
  const move = { sql: "UPDATE registros SET disciplina_id = ? WHERE disciplina_id = ? AND data < ?", args: [NEW_ID, OLD_ID, cutoff] };
  const [pending, kept, before, moved, after] = await client.batch([
    { sql: "SELECT count(*) AS total FROM registros WHERE disciplina_id = ? AND data < ?", args: [OLD_ID, cutoff] },
    `SELECT (SELECT count(*) FROM materias WHERE disciplina_id = ${OLD_ID}) AS topics,
      (SELECT count(*) FROM anotacoes WHERE disciplina_id = ${OLD_ID}) AS notes,
      (SELECT count(*) FROM niveis_materias WHERE disciplina_id = ${OLD_ID}) AS levels`,
    COUNTS,
    ...(options.apply ? [move, COUNTS] : []),
  ], options.apply ? "write" : "read");
  return {
    applied: options.apply,
    sessions: options.apply ? Number(moved?.rowsAffected) : Number(pending?.rows[0]?.total),
    before: snapshot(before),
    after: snapshot(after ?? before),
    kept: { studiedTopics: Number(kept?.rows[0]?.topics), notes: Number(kept?.rows[0]?.notes), manualLevels: Number(kept?.rows[0]?.levels) },
  };
}
