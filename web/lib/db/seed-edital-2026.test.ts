import test from "node:test";
import assert from "node:assert/strict";
import { createClient, type Client } from "@libsql/client";

import { DISCIPLINES, DISCIPLINES_2026 } from "@/lib/catalog";

import { seedEdital2026 } from "./seed-edital-2026";

async function legacyDatabase(): Promise<Client> {
  const client = createClient({ url: "file::memory:" });
  await client.batch([
    "CREATE TABLE disciplinas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, bloco TEXT NOT NULL CHECK (bloco IN ('basico', 'especifico')), itens_prova INTEGER NOT NULL CHECK (itens_prova > 0), ordem INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE registros (id INTEGER PRIMARY KEY, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, feitas INTEGER NOT NULL, materia TEXT)",
    "CREATE TABLE materias (id INTEGER PRIMARY KEY, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL)",
    "CREATE TABLE horas_estudo (id INTEGER PRIMARY KEY, data TEXT NOT NULL, horas REAL NOT NULL)",
    "CREATE TABLE anotacoes (disciplina_id INTEGER PRIMARY KEY, texto TEXT NOT NULL)",
    "CREATE TABLE ciclo_estudos (id INTEGER PRIMARY KEY, posicao INTEGER NOT NULL UNIQUE, disciplina_id INTEGER NOT NULL UNIQUE)",
    ...DISCIPLINES.map((item) => ({ sql: "INSERT INTO disciplinas VALUES (?, ?, ?, ?, ?)", args: [item.id, item.name, item.block, item.examItems, item.displayOrder] })),
    "INSERT INTO registros (data, disciplina_id, feitas, materia) VALUES ('2026-12-27', 1, 10, NULL), ('2026-12-27', 2, 5, ' '), ('2026-12-20', 9, 7, 'SQL'), ('2026-12-28', 9, 20, NULL)",
    "INSERT INTO materias (data, disciplina_id, materia) VALUES ('2026-12-27', 1, 'A'), ('2026-12-29', 1, 'B')",
    "INSERT INTO horas_estudo (data, horas) VALUES ('2026-12-28', 2)",
  ], "write");
  return client;
}

async function snapshot(client: Client): Promise<unknown> {
  const rows = [];
  for (const table of ["disciplinas", "registros", "materias", "horas_estudo", "anotacoes", "ciclo_estudos"]) {
    rows.push((await client.execute(`SELECT * FROM ${table} ORDER BY 1`)).rows.map((row) => ({ ...row })));
  }
  return JSON.parse(JSON.stringify(rows));
}

test("simulates by default and reports what needs attention", async () => {
  const client = await legacyDatabase();
  const before = await snapshot(client);
  const report = await seedEdital2026(client, { apply: false });
  assert.deepEqual(report.missing.map(({ id }) => id), DISCIPLINES_2026.map(({ id }) => id));
  assert.deepEqual(report.countsAfter, report.countsBefore);
  assert.deepEqual(report.misplaced, { questionSessions: 1, studiedTopics: 1 });
  assert.deepEqual(report.withoutTopic, { questionSessions: 2, questions: 15 });
  assert.deepEqual(await snapshot(client), before);
  await client.close();
});

test("inserts only the 12 disciplines and changes nothing when repeated", async () => {
  const client = await legacyDatabase();
  const [oldDisciplines, ...otherTables] = await snapshot(client) as unknown[][];
  const first = await seedEdital2026(client, { apply: true });
  assert.equal(first.missing.length, 12);
  assert.deepEqual(first.countsAfter, { ...first.countsBefore, disciplinas: 22 });
  const afterFirst = await snapshot(client) as unknown[][];
  assert.deepEqual(afterFirst[0]?.slice(0, 10), oldDisciplines);
  assert.deepEqual(afterFirst.slice(1), otherTables);

  const second = await seedEdital2026(client, { apply: true });
  assert.equal(second.missing.length, 0);
  assert.deepEqual(await snapshot(client), afterFirst);
  await client.close();
});

test("completes a partial insert", async () => {
  const client = await legacyDatabase();
  await seedEdital2026(client, { apply: true });
  await client.execute("DELETE FROM disciplinas WHERE id = 15");
  assert.deepEqual((await seedEdital2026(client, { apply: true })).missing.map(({ id }) => id), [15]);
  await client.close();
});

test("aborts without writing when an ID or a name is taken", async () => {
  for (const conflict of ["INSERT INTO disciplinas VALUES (15, 'Outra', 'basico', 1, 1)", "INSERT INTO disciplinas VALUES (40, 'Engenharia de Dados', 'basico', 1, 1)"]) {
    const client = await legacyDatabase();
    await client.execute(conflict);
    const before = await snapshot(client);
    await assert.rejects(seedEdital2026(client, { apply: true }), /Nothing was written/);
    assert.deepEqual(await snapshot(client), before);
    await client.close();
  }
});

test("refuses a database without the tables the app uses", async () => {
  const client = createClient({ url: "file::memory:" });
  await assert.rejects(seedEdital2026(client, { apply: true }), /does not have the tables/);
  await client.close();
});
