import type { Client } from "@libsql/client";

import { DISCIPLINES_2026 } from "@/lib/catalog";
import { EDITAIS } from "@/lib/editais";

const TABLES = ["disciplinas", "registros", "materias", "horas_estudo", "anotacoes", "ciclo_estudos"] as const;

export type TableCounts = Record<(typeof TABLES)[number], number>;

export type SeedReport = {
  applied: boolean;
  /** Disciplines missing before this run: inserted when `applied`, only planned otherwise. */
  missing: { id: number; name: string }[];
  countsBefore: TableCounts;
  countsAfter: TableCounts;
  /** Records dated in the new period that still use a 2024 discipline. */
  misplaced: { questionSessions: number; studiedTopics: number };
  /** Records of the previous period without a topic. */
  withoutTopic: { questionSessions: number; questions: number };
};

async function countTables(client: Client): Promise<TableCounts> {
  const results = await client.batch(TABLES.map((table) => `SELECT count(*) AS total FROM ${table}`), "read");
  return Object.fromEntries(TABLES.map((table, index) => [table, Number(results[index]?.rows[0]?.total)])) as TableCounts;
}

async function assertLegacySchema(client: Client): Promise<void> {
  const result = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table'");
  const available = new Set(result.rows.map((row) => String(row.name)));
  const missing = TABLES.filter((table) => !available.has(table));
  if (missing.length > 0) throw new Error(`This database does not have the tables the app uses: ${missing.join(", ")}.`);
}

/** Never updates or deletes: any difference from the catalog aborts before the first write. */
async function findMissingDisciplines(client: Client) {
  const result = await client.execute("SELECT id, nome, bloco, itens_prova, ordem FROM disciplinas");
  const byId = new Map(result.rows.map((row) => [Number(row.id), row]));
  const idByName = new Map(result.rows.map((row) => [String(row.nome), Number(row.id)]));
  const conflicts: string[] = [];
  const missing = DISCIPLINES_2026.filter((discipline) => {
    const row = byId.get(discipline.id);
    if (!row) {
      const owner = idByName.get(discipline.databaseName);
      if (owner !== undefined) conflicts.push(`"${discipline.databaseName}" already belongs to ID ${owner}, expected ${discipline.id}`);
      return true;
    }
    const matches = String(row.nome) === discipline.databaseName
      && String(row.bloco) === discipline.block
      && Number(row.itens_prova) === discipline.examItems
      && Number(row.ordem) === discipline.displayOrder;
    if (!matches) conflicts.push(`ID ${discipline.id} is taken by "${String(row.nome)}" or differs from the catalog`);
    return false;
  });
  if (conflicts.length > 0) throw new Error(`Nothing was written. ${conflicts.join("; ")}.`);
  return missing;
}

async function reportRecords(client: Client): Promise<Pick<SeedReport, "misplaced" | "withoutTopic">> {
  const start = EDITAIS["pos-edital"].from;
  const oldIds = EDITAIS["pre-edital"].disciplineIds.join(", ");
  const [sessions, topics, untitled] = await client.batch([
    { sql: `SELECT count(*) AS total FROM registros WHERE data >= ? AND disciplina_id IN (${oldIds})`, args: [start] },
    { sql: `SELECT count(*) AS total FROM materias WHERE data >= ? AND disciplina_id IN (${oldIds})`, args: [start] },
    { sql: "SELECT count(*) AS total, coalesce(sum(feitas), 0) AS questions FROM registros WHERE data < ? AND (materia IS NULL OR trim(materia) = '')", args: [start] },
  ], "read");
  return {
    misplaced: { questionSessions: Number(sessions?.rows[0]?.total), studiedTopics: Number(topics?.rows[0]?.total) },
    withoutTopic: { questionSessions: Number(untitled?.rows[0]?.total), questions: Number(untitled?.rows[0]?.questions) },
  };
}

export async function seedEdital2026(client: Client, options: { apply: boolean }): Promise<SeedReport> {
  await assertLegacySchema(client);
  const countsBefore = await countTables(client);
  const missing = await findMissingDisciplines(client);
  const records = await reportRecords(client);
  if (options.apply && missing.length > 0) {
    await client.batch(missing.map((discipline) => ({
      sql: "INSERT INTO disciplinas (id, nome, bloco, itens_prova, ordem) VALUES (?, ?, ?, ?, ?)",
      args: [discipline.id, discipline.databaseName, discipline.block, discipline.examItems, discipline.displayOrder],
    })), "write");
  }
  return {
    applied: options.apply,
    missing: missing.map(({ id, databaseName }) => ({ id, name: databaseName })),
    countsBefore,
    countsAfter: await countTables(client),
    ...records,
  };
}
