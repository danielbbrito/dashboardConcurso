import assert from "node:assert/strict";
import test from "node:test";

import { DISCIPLINES, DISCIPLINES_2026, SIMULATED_TOPIC, topicsForDiscipline } from "./catalog";
import { areaFor, mappedTopicNames } from "./catalog-mapping";

test("every 2024 topic has an area or is marked as outside the 2026 edital", () => {
  let mapped = 0;
  let outside = 0;
  for (const { id } of DISCIPLINES) {
    const catalog = topicsForDiscipline(id).map(([topic]) => topic);
    const names = mappedTopicNames(id);
    if (names) assert.deepEqual([...names].sort(), [...catalog].sort(), `disciplina ${id}`);
    for (const topic of catalog) {
      if (areaFor(id, topic) === null) outside += 1;
      else mapped += 1;
    }
  }
  assert.deepEqual({ mapped, outside }, { mapped: 52, outside: 23 });
});

test("sessions without a usable topic follow the majority of the discipline", () => {
  const expected = { 1: 11, 2: 13, 3: 14, 4: null, 5: 20, 6: 21, 7: null, 8: null, 9: 15, 10: null };
  for (const topic of [null, "", SIMULATED_TOPIC, "Nome que não está no catálogo", "constructor"]) {
    assert.deepEqual(Object.fromEntries(DISCIPLINES.map(({ id }) => [id, areaFor(id, topic)])), expected);
  }
});

test("2026 disciplines are their own area and unknown ones are outside", () => {
  for (const { id } of DISCIPLINES_2026) {
    assert.equal(areaFor(id, null), id);
    assert.equal(areaFor(id, topicsForDiscipline(id)[0]?.[0] ?? null), id);
  }
  assert.equal(areaFor(99, "Git"), null);
});

test("topics of one discipline can go to different areas", () => {
  assert.equal(areaFor(2, "Noções de estatística"), 18);
  assert.equal(areaFor(5, "Big data"), 17);
  assert.equal(areaFor(3, "Ato administrativo"), null);
});
