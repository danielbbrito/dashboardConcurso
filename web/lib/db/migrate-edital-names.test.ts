import test from "node:test";
import assert from "node:assert/strict";
import { createClient, type Client } from "@libsql/client";

import { subtopicsForTopic, topicsForDiscipline } from "@/lib/catalog";

import { migrateEditalNames, SUBTOPIC_RENAMES, TOPIC_RENAMES } from "./migrate-edital-names";

const RAG = "Geração aumentada por recuperação";
const LAW = "Lei nº 8.112/1990 e suas alterações";

async function database(): Promise<Client> {
  const client = createClient({ url: "file::memory:" });
  await client.batch([
    "CREATE TABLE registros (id INTEGER PRIMARY KEY, disciplina_id INTEGER NOT NULL, feitas INTEGER NOT NULL, materia TEXT, submateria TEXT)",
    "CREATE TABLE materias (id INTEGER PRIMARY KEY, disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL, submateria TEXT)",
    "CREATE TABLE niveis_materias (disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL, nivel TEXT NOT NULL, PRIMARY KEY (disciplina_id, materia))",
    `INSERT INTO registros VALUES (1, 20, 10, 'RAG', 'Avaliação de RAG e de sistemas generativos'), (2, 7, 5, 'Git', NULL), (3, 16, 8, 'Git', NULL), (4, 20, 3, NULL, NULL), (5, 14, 4, 'Legislação', '${LAW}'), (6, 20, 2, 'Simulado', NULL)`,
    `INSERT INTO materias VALUES (1, 21, 'LGPD', 'Princípios'), (2, 14, 'Legislação', '${LAW}')`,
    "INSERT INTO niveis_materias VALUES (20, 'RAG', 'basico'), (21, 'LGPD', 'basico')",
  ], "write");
  return client;
}

async function rowsOf(client: Client, table: string): Promise<unknown[][]> {
  return (await client.execute(`SELECT * FROM ${table} ORDER BY 1, 2`)).rows.map((row) => Array.from(row));
}

test("every rename ends in a catalog name and never starts from one", () => {
  assert.equal(new Set(TOPIC_RENAMES.map(({ disciplineId, to }) => `${disciplineId} ${to}`)).size, TOPIC_RENAMES.length);
  for (const { disciplineId, from } of TOPIC_RENAMES) assert.ok(!topicsForDiscipline(disciplineId).some(([topic]) => topic === from), from);
  for (const { disciplineId, from, to } of SUBTOPIC_RENAMES) {
    const names = topicsForDiscipline(disciplineId).flatMap(([topic]) => subtopicsForTopic(disciplineId, topic));
    assert.ok(names.includes(to) && !names.includes(from), from);
  }
});

test("simulates without writing", async () => {
  const client = await database();
  const before = await rowsOf(client, "registros");
  const report = await migrateEditalNames(client, { apply: false });
  assert.deepEqual(report.rows.map((row) => row.before), [2, 1, 1, 1, 2]);
  assert.deepEqual(await rowsOf(client, "registros"), before);
  client.close();
});

test("renames only the 2026 disciplines, once", async () => {
  const client = await database();
  const report = await migrateEditalNames(client, { apply: true });
  assert.deepEqual(report.rows.map((row) => row.after), [0, 0, 0, 0, 0]);
  const newLaw = SUBTOPIC_RENAMES[0]?.to;
  const sessions = await rowsOf(client, "registros");
  assert.deepEqual(sessions, [
    [1, 20, 10, RAG, "Avaliação de RAG e de sistemas generativos"],
    [2, 7, 5, "Git", null],
    [3, 16, 8, "Controle de versão com Git", null],
    [4, 20, 3, null, null],
    [5, 14, 4, "Legislação", newLaw],
    [6, 20, 2, "Simulado", null],
  ]);
  assert.deepEqual(await rowsOf(client, "materias"), [[1, 21, "Lei nº 13.709/2018, Lei Geral de Proteção de Dados Pessoais", "Princípios"], [2, 14, "Legislação", newLaw]]);
  assert.deepEqual((await migrateEditalNames(client, { apply: true })).rows.map((row) => row.before), [0, 0, 0, 0, 0]);
  assert.deepEqual(await rowsOf(client, "registros"), sessions);
  client.close();
});

test("a level already set under the new name wins", async () => {
  const client = await database();
  await client.execute({ sql: "INSERT INTO niveis_materias VALUES (20, ?, 'avancado')", args: [RAG] });
  const report = await migrateEditalNames(client, { apply: true });
  assert.equal(report.rows.at(-1)?.after, 1);
  const levels = await client.execute({ sql: "SELECT nivel FROM niveis_materias WHERE disciplina_id = 20 AND materia = ?", args: [RAG] });
  assert.deepEqual(levels.rows.map((row) => row.nivel), ["avancado"]);
  client.close();
});
