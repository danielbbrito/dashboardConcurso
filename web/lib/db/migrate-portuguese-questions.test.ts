import test from "node:test";
import assert from "node:assert/strict";
import { createClient, type Client } from "@libsql/client";

import { topicsForDiscipline } from "@/lib/catalog";

import { migratePortugueseQuestions } from "./migrate-portuguese-questions";

async function database(newName = "Língua Portuguesa (2026)"): Promise<Client> {
  const client = createClient({ url: "file::memory:" });
  await client.batch([
    "CREATE TABLE disciplinas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE)",
    "CREATE TABLE registros (id INTEGER PRIMARY KEY, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, feitas INTEGER NOT NULL, acertos INTEGER NOT NULL, chutes INTEGER NOT NULL DEFAULT 0, materia TEXT, comentario TEXT)",
    "CREATE TABLE materias (id INTEGER PRIMARY KEY, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL)",
    "CREATE TABLE anotacoes (disciplina_id INTEGER PRIMARY KEY, texto TEXT NOT NULL)",
    "CREATE TABLE niveis_materias (disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL, nivel TEXT NOT NULL)",
    { sql: "INSERT INTO disciplinas VALUES (1, 'Língua Portuguesa'), (2, 'Raciocínio Lógico'), (11, ?)", args: [newName] },
    "INSERT INTO registros VALUES (1, '2026-08-17', 1, 20, 15, 2, NULL, 'x'), (2, '2026-12-27', 1, 10, 7, 0, 'Simulado', NULL), (3, '2026-12-20', 2, 8, 6, 1, 'Raciocínio lógico', NULL), (4, '2026-12-28', 11, 5, 4, 0, NULL, NULL)",
    "INSERT INTO materias VALUES (1, '2026-10-11', 1, 'Adjetivos')",
    "INSERT INTO anotacoes VALUES (1, 'nota')",
  ], "write");
  return client;
}

async function rowsOf(client: Client, table: string): Promise<Record<string, unknown>[]> {
  return (await client.execute(`SELECT * FROM ${table} ORDER BY 1`)).rows.map((row) => ({ ...row }));
}

test("both Portuguese disciplines have the same topics", () => {
  assert.deepEqual(topicsForDiscipline(1), topicsForDiscipline(11));
});

test("simulates without writing", async () => {
  const client = await database();
  const before = await rowsOf(client, "registros");
  const report = await migratePortugueseQuestions(client, { apply: false });
  assert.equal(report.sessions, 2);
  assert.deepEqual(report.after, report.before);
  assert.deepEqual(report.kept, { studiedTopics: 1, notes: 1, manualLevels: 0 });
  assert.deepEqual(await rowsOf(client, "registros"), before);
  client.close();
});

test("moves only the discipline of the Portuguese questions, once", async () => {
  const client = await database();
  const before = await rowsOf(client, "registros");
  const others = await Promise.all(["disciplinas", "materias", "anotacoes"].map((table) => rowsOf(client, table)));
  const report = await migratePortugueseQuestions(client, { apply: true });
  assert.equal(report.sessions, 2);
  assert.deepEqual(report.after.old, { sessions: 0, questions: 0, correct: 0, guesses: 0, first: null, last: null });
  assert.deepEqual(report.after.new, { sessions: 3, questions: 35, correct: 26, guesses: 2, first: "2026-08-17", last: "2026-12-28" });
  assert.deepEqual(report.after.all, report.before.all);
  const after = await rowsOf(client, "registros");
  assert.deepEqual(after, before.map((row) => row.disciplina_id === 1 ? { ...row, disciplina_id: 11 } : row));
  assert.deepEqual(await Promise.all(["disciplinas", "materias", "anotacoes"].map((table) => rowsOf(client, table))), others);

  assert.equal((await migratePortugueseQuestions(client, { apply: true })).sessions, 0);
  assert.deepEqual(await rowsOf(client, "registros"), after);
  await client.execute("UPDATE registros SET disciplina_id = 1 WHERE disciplina_id = 11 AND data < '2026-12-28'");
  assert.deepEqual(await rowsOf(client, "registros"), before, "the documented command undoes it");
  client.close();
});

test("refuses a database where ID 11 is not Portuguese", async () => {
  const client = await database("Outra");
  await assert.rejects(migratePortugueseQuestions(client, { apply: true }), /Nothing was written/);
  assert.equal((await rowsOf(client, "registros")).filter((row) => row.disciplina_id === 1).length, 2);
  client.close();
});
