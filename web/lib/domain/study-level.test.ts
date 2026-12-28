import test from "node:test";
import assert from "node:assert/strict";

import { automaticStudyLevel } from "./index";

const level = (attempted: number, correctWithoutGuess: number, studied = false) => automaticStudyLevel({ attempted, correctWithoutGuess, studied });

test("requires both the questions and the accuracy of each level", () => {
  const cases = [
    [0, 0, "nao_estudada"],
    [1, 1, "basico"], [9, 9, "basico"], [10, 5, "basico"], [400, 239, "basico"],
    [10, 6, "intermediario"], [19, 19, "intermediario"], [401, 295, "intermediario"],
    [20, 15, "avancado"], [30, 26, "avancado"], [39, 39, "avancado"], [40, 31, "avancado"],
    [40, 32, "dominada"], [500, 400, "dominada"],
  ] as const;
  for (const [attempted, correct, expected] of cases) assert.equal(level(attempted, correct).level, expected, `${correct}/${attempted}`);
});

test("a topic studied without questions is basic", () => {
  assert.deepEqual(level(0, 0, true), { level: "basico", attempted: 0, accuracy: null, next: { level: "intermediario", missingQuestions: 10, accuracy: 0.6 } });
});

test("tells what is missing for the next level", () => {
  assert.deepEqual(level(30, 26).next, { level: "dominada", missingQuestions: 10, accuracy: null });
  assert.deepEqual(level(401, 295).next, { level: "avancado", missingQuestions: 0, accuracy: 0.75 });
  assert.deepEqual(level(15, 10).next, { level: "avancado", missingQuestions: 5, accuracy: 0.75 });
  assert.equal(level(40, 32).next, null);
  assert.equal(level(0, 0).next, null);
});
