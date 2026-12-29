import test from "node:test";
import assert from "node:assert/strict";

import { CATALOG_VERSION, DISCIPLINES, DISCIPLINES_2026, isCatalogTopic, TOPIC_CATALOG, topicsForDiscipline } from "./catalog";
import { MAX_TEXT_LENGTH } from "@/lib/domain";

test("matches the current ten-discipline catalog", () => {
  assert.equal(CATALOG_VERSION, "bcb-ti-2024-edital-v1");
  assert.equal(DISCIPLINES.length, 10);
  assert.deepEqual(DISCIPLINES.map(({ name }) => name), [
    "Língua Portuguesa",
    "Noções de Lógica e Estatística",
    "Direito Administrativo",
    "Fundamentos de Macro e Microeconomia",
    "Ciência de Dados",
    "Segurança da Informação",
    "Engenharia de Software",
    "Infraestrutura em TI",
    "Bancos de Dados",
    "Gestão em TI",
  ]);
});

test("matches edital topic and subtopic counts", () => {
  const expected = [
    [6, 14],
    [3, 12],
    [11, 16],
    [2, 14],
    [10, 0],
    [10, 0],
    [14, 0],
    [11, 0],
    [4, 0],
    [4, 0],
  ];
  const actual = DISCIPLINES.map(({ id }) => {
    const topics = topicsForDiscipline(id);
    return [topics.length, topics.reduce((sum, [, subtopics]) => sum + subtopics.length, 0)];
  });
  assert.deepEqual(actual, expected);
  assert.equal(Object.keys(TOPIC_CATALOG).length, DISCIPLINES.length + DISCIPLINES_2026.length);
});

test("matches the 2026 exam: 30 general and 60 specific questions", () => {
  const sum = (block: string) => DISCIPLINES_2026.filter((item) => item.block === block).reduce((total, { examItems }) => total + examItems, 0);
  assert.deepEqual(DISCIPLINES_2026.map(({ id }) => id), [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
  assert.equal(sum("basico"), 30);
  assert.equal(sum("especifico"), 60);
  assert.deepEqual(DISCIPLINES_2026.map(({ id }) => topicsForDiscipline(id).length), [6, 1, 14, 5, 8, 5, 5, 9, 5, 14, 10, 7]);
  assert.deepEqual(topicsForDiscipline(11), topicsForDiscipline(1));
});

test("keeps database names unique across both editais", () => {
  const names = [...DISCIPLINES.map(({ name }) => name), ...DISCIPLINES_2026.map(({ databaseName }) => databaseName)];
  assert.equal(new Set(names).size, 22);
});

// Topics of the catalog are accepted at any length; subtopics are not.
test("keeps 2026 names free of duplicates and subtopics within the text limit", () => {
  for (const { id } of DISCIPLINES_2026) {
    const topics = topicsForDiscipline(id);
    assert.equal(new Set(topics.map(([topic]) => topic)).size, topics.length);
    for (const [topic, subtopics] of topics) {
      assert.equal(new Set(subtopics).size, subtopics.length, topic);
      for (const name of [topic, ...subtopics]) assert.ok(name.length > 0 && name === name.trim(), name);
      for (const subtopic of subtopics) assert.ok(subtopic.length <= MAX_TEXT_LENGTH, subtopic);
    }
  }
});

test("recognizes catalog topics only within their own discipline", () => {
  assert.equal(isCatalogTopic(20, "Geração aumentada por recuperação"), true);
  assert.equal(isCatalogTopic(19, "Geração aumentada por recuperação"), false);
  assert.equal(isCatalogTopic(99, "Geração aumentada por recuperação"), false);
});
