import { addDays, computeKpis, weeklySeries, type Kpis, type MetricQuestion, type QuestionTotals } from "./metrics";
import type { DateOnly, DisciplineId } from "./types";

export type TopicQuestionTotals = QuestionTotals & { disciplineId: DisciplineId; topic: string | null };

export type PhaseComparison = {
  pre: Kpis;
  post: Kpis;
  total: Kpis;
  /** Post minus pre, in percentage points. `null` when one of the phases has no questions. */
  accuracyDelta: number | null;
  safeAccuracyDelta: number | null;
};

/** `area: null` gathers everything outside the current edital. */
export type AreaComparison = PhaseComparison & { area: number | null };

export type PhaseWeek = {
  weekStart: DateOnly;
  phase: "pre" | "post";
  attempted: number;
  accuracy: number | null;
  safeAccuracy: number | null;
};

function deltaPercentagePoints(before: number | null, after: number | null): number | null {
  return before === null || after === null ? null : (after - before) * 100;
}

export function comparePhases(pre: readonly QuestionTotals[], post: readonly QuestionTotals[]): PhaseComparison {
  const before = computeKpis(pre);
  const after = computeKpis(post);
  return {
    pre: before,
    post: after,
    total: computeKpis([...pre, ...post]),
    accuracyDelta: deltaPercentagePoints(before.accuracy, after.accuracy),
    safeAccuracyDelta: deltaPercentagePoints(before.safeAccuracy, after.safeAccuracy),
  };
}

/**
 * One row per area, in the given order, and then the row for what is outside. An area returned by
 * `areaOf` that is not in `areas` also counts as outside, so the rows always add up to the total.
 */
export function comparePhasesByArea(
  pre: readonly TopicQuestionTotals[],
  post: readonly TopicQuestionTotals[],
  areas: readonly number[],
  areaOf: (disciplineId: number, topic: string | null) => number | null,
): AreaComparison[] {
  const rowArea = (row: TopicQuestionTotals) => {
    const area = areaOf(row.disciplineId, row.topic);
    return area !== null && areas.includes(area) ? area : null;
  };
  return [...areas, null].map((area) => ({
    area,
    ...comparePhases(pre.filter((row) => rowArea(row) === area), post.filter((row) => rowArea(row) === area)),
  }));
}

/**
 * Every week from the first to the last one with questions, always including the week of the
 * cutoff. Weeks without questions have no rate. The cutoff must be a Monday, the first day of a
 * week, so that no week mixes the phases.
 */
export function weeklyPhaseSeries(rows: MetricQuestion[], cutoff: DateOnly): PhaseWeek[] {
  const withData = new Map(weeklySeries(rows).map((week) => [week.weekStart, week]));
  if (withData.size === 0) return [];
  const starts = [...withData.keys(), cutoff].sort();
  const last = starts[starts.length - 1];
  const weeks: PhaseWeek[] = [];
  for (let weekStart = starts[0]; weekStart <= last; weekStart = addDays(weekStart, 7)) {
    const week = withData.get(weekStart);
    const values = computeKpis(week ? [week] : []);
    weeks.push({ weekStart, phase: weekStart < cutoff ? "pre" : "post", attempted: values.attempted, accuracy: values.accuracy, safeAccuracy: values.safeAccuracy });
  }
  return weeks;
}
