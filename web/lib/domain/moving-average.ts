import { addDays, computeKpis, type MetricQuestion } from "./metrics";
import type { DateOnly } from "./types";

/** Chosen from the Pré-edital: about 400 questions in 14 days overall, and 130 in 30 days per discipline. */
export const OVERVIEW_WINDOW_DAYS = 14;
export const DISCIPLINE_WINDOW_DAYS = 30;

/** With fewer questions than this in the window, the average says little and is left out. */
export const MIN_WINDOW_QUESTIONS = 30;

export type MovingAveragePoint = {
  data: DateOnly;
  /** First day of the window that ends on `data`. */
  windowStart: DateOnly;
  attempted: number;
  accuracy: number | null;
  dayAttempted: number;
  dayAccuracy: number | null;
};

export type MovingAverage = {
  windowDays: number;
  points: MovingAveragePoint[];
  latest: MovingAveragePoint | null;
  /** The window right before the latest one, which shares no day with it. */
  previous: MovingAveragePoint | null;
};

/** Rows must start here for the first point of a period to have a full window and one to compare with. */
export function movingAverageStart(from: DateOnly, windowDays: number): DateOnly {
  return addDays(from, 1 - 2 * windowDays);
}

/**
 * One point per calendar day, up to the last day with questions. Each point divides all correct answers of
 * its window by all questions, so a day counts by its volume. Rows before `from` only fill the windows.
 */
export function movingAverage(rows: readonly MetricQuestion[], windowDays: number, from: DateOnly | null): MovingAverage {
  const byDate = new Map<DateOnly, MetricQuestion[]>();
  for (const row of rows) byDate.set(row.data, [...(byDate.get(row.data) ?? []), row]);
  const dates = [...byDate.keys()].sort();
  const last = dates.at(-1);

  function pointAt(data: DateOnly): MovingAveragePoint {
    const days = Array.from({ length: windowDays }, (_, index) => addDays(data, -index));
    const total = computeKpis(days.flatMap((day) => byDate.get(day) ?? []));
    const own = computeKpis(byDate.get(data) ?? []);
    return {
      data,
      windowStart: addDays(data, 1 - windowDays),
      attempted: total.attempted,
      accuracy: total.attempted >= MIN_WINDOW_QUESTIONS ? total.accuracy : null,
      dayAttempted: own.attempted,
      dayAccuracy: own.accuracy,
    };
  }

  if (!last || (from && last < from)) return { windowDays, points: [], latest: null, previous: null };
  const points: MovingAveragePoint[] = [];
  for (let data = from && from > dates[0] ? from : dates[0]; data <= last; data = addDays(data, 1)) points.push(pointAt(data));
  return { windowDays, points, latest: points.at(-1) ?? null, previous: pointAt(addDays(last, -windowDays)) };
}
