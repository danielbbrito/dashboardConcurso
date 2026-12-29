import test from "node:test";
import assert from "node:assert/strict";

import { DISCIPLINES, DISCIPLINES_2026 } from "./catalog";
import { clampQuestionDate, clampToEdital, DEFAULT_EDITAL_SLUG, EDITAIS, editalForDate, editalForDiscipline, editalPath, isEditalSlug, limitToEdital, questionDisciplines } from "./editais";
import { toDateOnly, type DisciplineId } from "@/lib/domain";

test("assigns every catalog discipline to exactly one edital", () => {
  assert.deepEqual([...EDITAIS["pre-edital"].disciplineIds], DISCIPLINES.map(({ id }) => id));
  assert.deepEqual([...EDITAIS["pos-edital"].disciplineIds], DISCIPLINES_2026.map(({ id }) => id));
  assert.equal(editalForDiscipline(10)?.slug, "pre-edital");
  assert.equal(editalForDiscipline(11)?.slug, "pos-edital");
  assert.equal(editalForDiscipline(23), null);
});

test("splits the calendar at 28/12/2026 without gaps or overlap", () => {
  assert.equal(editalForDate(toDateOnly("2020-01-01")).slug, "pre-edital");
  assert.equal(editalForDate(toDateOnly("2026-12-27")).slug, "pre-edital");
  assert.equal(editalForDate(toDateOnly("2026-12-28")).slug, "pos-edital");
  assert.equal(editalForDate(toDateOnly("2027-04-11")).slug, "pos-edital");
  assert.equal(EDITAIS["pre-edital"].from, null);
  assert.equal(EDITAIS["pos-edital"].to, null);
  assert.equal(new Date(`${EDITAIS["pos-edital"].from}T12:00:00Z`).getUTCDay(), 1, "the weekly charts need a Monday");
});

test("recognizes only the known environment slugs", () => {
  assert.equal(isEditalSlug("pre-edital"), true);
  assert.equal(isEditalSlug(DEFAULT_EDITAL_SLUG), true);
  assert.equal(isEditalSlug("integrado"), false);
  assert.equal(isEditalSlug("toString"), false);
  assert.equal(isEditalSlug(undefined), false);
});

test("limits dates to the period and builds addresses", () => {
  const pre = EDITAIS["pre-edital"];
  const pos = EDITAIS["pos-edital"];
  assert.equal(clampToEdital(pre, toDateOnly("2027-01-05")), "2026-12-27");
  assert.equal(clampToEdital(pre, toDateOnly("2026-08-05")), "2026-08-05");
  assert.equal(clampToEdital(pos, toDateOnly("2026-12-27")), "2026-12-28");
  assert.equal(clampToEdital(pos, toDateOnly("2027-01-05")), "2027-01-05");
  assert.equal(editalPath(pre), "/pre-edital");
  assert.equal(editalPath(pos, "/registrar"), "/pos-edital/registrar");
});

test("limits study hours by date, and questions by discipline", () => {
  const pre = EDITAIS["pre-edital"];
  const pos = EDITAIS["pos-edital"];
  const [september, january] = [toDateOnly("2026-09-01"), toDateOnly("2027-01-05")];
  assert.deepEqual(limitToEdital({ from: september, to: january }, pos), { from: "2026-12-28", to: january });
  assert.deepEqual(limitToEdital({ from: september, to: january }, pre), { from: september, to: "2026-12-27" });
  assert.deepEqual(limitToEdital({ from: null, to: null }, pos), { from: "2026-12-28", to: null });
  assert.equal(clampQuestionDate(pos, september), september);
  assert.equal(clampQuestionDate(pre, january), "2026-12-27");

  const ids = (...values: number[]) => values as DisciplineId[];
  assert.deepEqual(questionDisciplines(pre), [...pre.disciplineIds]);
  assert.deepEqual(questionDisciplines(pos, ids(1, 11)), [11]);
  assert.deepEqual(questionDisciplines(pos, ids(1)), [...pos.disciplineIds], "never falls back to the whole database");
});
