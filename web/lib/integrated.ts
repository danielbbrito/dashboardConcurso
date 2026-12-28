import "server-only";

import { DISCIPLINES_2026 } from "@/lib/catalog";
import { areaFor } from "@/lib/catalog-mapping";
import { aggregateQuestionsByDate, aggregateQuestionsByDisciplineAndTopic, aggregateStudyHoursByDate } from "@/lib/db/repository";
import { comparePhases, comparePhasesByArea, weeklyPhaseSeries, type DateOnly, type UserId } from "@/lib/domain";
import { EDITAIS } from "@/lib/editais";

/** First day of the Pós-edital. It is a Monday, as weeklyPhaseSeries requires. */
export const PHASE_CUTOFF = EDITAIS["pos-edital"].from as DateOnly;

const OUTSIDE_LABEL = "Fora do edital 2026";

export async function getIntegratedData(userId: UserId) {
  const [pre, post] = [EDITAIS["pre-edital"], EDITAIS["pos-edital"]].map(({ from, to }) => ({ from, to }));
  const [preRows, postRows, dailyRows, preHours, postHours] = await Promise.all([
    aggregateQuestionsByDisciplineAndTopic(userId, pre),
    aggregateQuestionsByDisciplineAndTopic(userId, post),
    aggregateQuestionsByDate(userId),
    aggregateStudyHoursByDate(userId, pre),
    aggregateStudyHoursByDate(userId, post),
  ]);
  const sumHours = (rows: Array<{ hours: number }>) => rows.reduce((sum, row) => sum + Number(row.hours), 0);
  const hours = { pre: sumHours(preHours), post: sumHours(postHours) };
  return {
    kpis: comparePhases(preRows, postRows),
    hours: { ...hours, total: hours.pre + hours.post },
    weekly: weeklyPhaseSeries(dailyRows, PHASE_CUTOFF),
    areas: comparePhasesByArea(preRows, postRows, DISCIPLINES_2026.map(({ id }) => id), areaFor).map((row) => ({
      ...row,
      name: DISCIPLINES_2026.find(({ id }) => id === row.area)?.name ?? OUTSIDE_LABEL,
    })),
  };
}
