import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { DISCIPLINES_2026 } from "@/lib/catalog";
import { ensureStudyTables } from "@/lib/db/migrate-study-tables";
import type { UserId } from "@/lib/domain";

const NAMES = [
  "Língua Portuguesa",
  "Probabilidade, estatística, econometria e inferência",
  "Programação e engenharia de software aplicada a dados",
  "Fundamentos, arquitetura, modelagem e bancos de dados",
  "Probabilidade, estatística, econometria e inferência",
  "Engenharia, integração e processamento de dados",
  "Língua Inglesa + Raciocínio Lógico Matemático",
  "Legislação e Ética",
  "Probabilidade, estatística, econometria e inferência",
  "Análise, inteligência de negócios e visualização de dados",
  "Aprendizado de máquina, ciência de dados e inteligência artificial",
  "Qualidade, governança, privacidade, segurança, ética e IA responsável",
  "Probabilidade, estatística, econometria e inferência",
  "Inteligência de decisão, setor público e contexto institucional",
  "Discursiva",
];

test("the queue goes through its 15 positions and returns to the first", async () => {
  const url = `file:${join(tmpdir(), `concurso-queue-${randomUUID()}.sqlite3`)}`;
  process.env.DATABASE_URL = url;
  const client = createClient({ url });
  await client.batch([
    "CREATE TABLE disciplinas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, bloco TEXT NOT NULL, itens_prova INTEGER NOT NULL, ordem INTEGER NOT NULL)",
    "CREATE TABLE ciclo_estudos (id INTEGER PRIMARY KEY, posicao INTEGER NOT NULL UNIQUE, disciplina_id INTEGER NOT NULL UNIQUE, horas REAL NOT NULL)",
    ...DISCIPLINES_2026.map((item) => ({ sql: "INSERT INTO disciplinas VALUES (?, ?, ?, ?, ?)", args: [item.id, item.databaseName, item.block, item.examItems, item.displayOrder] })),
    "INSERT INTO ciclo_estudos (posicao, disciplina_id, horas) VALUES (1, 11, 4), (2, 18, 2.5), (3, 13, 1.5)",
  ], "write");
  await ensureStudyTables(client);
  const { completeQueuePosition, getStudyQueue, saveQueueHours, saveQueueOrder } = await import("./queue-service");
  const user = "user" as UserId;
  const load = async () => (await getStudyQueue(user)).map((item) => ({ ...item, name: item.rows.map(({ name }) => name).join(" + ") }));
  const current = async () => (await load()).filter((item) => item.current).map(({ position }) => position);

  const queue = await load();
  assert.deepEqual(queue.map(({ name }) => name), NAMES);
  assert.deepEqual(queue.map(({ rows }) => rows.map(({ hours }) => hours)), [[4], [2.5], [1], [1], [2.5], [1], [1, 1.5], [1], [2.5], [1], [1], [1], [2.5], [1], [1]]);

  const visited: number[] = [];
  for (const { id } of queue) {
    visited.push(...await current());
    assert.equal(await completeQueuePosition(user, id), true);
    assert.equal(await completeQueuePosition(user, id), false, "completing twice moves only once");
  }
  assert.deepEqual(visited, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(await current(), [1]);

  // The current position stays current wherever a new order puts it.
  const ids = queue.map(({ id }) => id);
  assert.equal(await saveQueueOrder(user, [ids[1], ids[0], ...ids.slice(2)]), true);
  assert.deepEqual(await current(), [2]);
  assert.equal(await saveQueueOrder(user, ids), true);
  assert.deepEqual((await load()).map(({ name }) => name), NAMES);
  for (const order of [ids.slice(1), [ids[0], ...ids.slice(0, 14)], null]) assert.equal(await saveQueueOrder(user, order), false);

  const [first, second] = [queue[1].rows[0].id, queue[4].rows[0].id];
  assert.equal(await saveQueueHours(user, { [first]: 3 }), true);
  assert.equal(await saveQueueHours(user, { [first]: 0 }), false);
  assert.equal(await saveQueueHours(user, { [first]: 5, 999: 1 }), false);
  const rows = (await load()).flatMap((item) => item.rows);
  assert.deepEqual([first, second].map((id) => rows.find((row) => row.id === id)?.hours), [3, 2.5]);

  assert.deepEqual((await client.execute("SELECT disciplina_id, horas FROM ciclo_estudos ORDER BY posicao")).rows.map((row) => [row.disciplina_id, row.horas]), [[11, 4], [18, 2.5], [13, 1.5]]);
  client.close();
});
