import "server-only";

import {
  aggregateQuestionKpis,
  aggregateQuestionsByDate,
  aggregateQuestionsByDiscipline,
} from "@/lib/db/repository";
import {
  dailySeries,
  movingAverage,
  movingAverageStart,
  OVERVIEW_WINDOW_DAYS,
  rankDisciplines,
  weeklySeries,
  type FilterState,
  type UserId,
} from "@/lib/domain";
import { questionDisciplines, type Edital } from "@/lib/editais";

export async function getOverviewData(userId: UserId, filters: FilterState, edital: Edital) {
  const repositoryFilters = {
    from: filters.from,
    to: filters.to,
    disciplineIds: questionDisciplines(edital, filters.disciplineIds),
  };
  const { from } = filters;
  // The moving average also needs the days before the period.
  const averageFrom = from && movingAverageStart(from, OVERVIEW_WINDOW_DAYS);
  const [kpis, averageRows, disciplineRows] = await Promise.all([
    aggregateQuestionKpis(userId, repositoryFilters),
    aggregateQuestionsByDate(userId, { ...repositoryFilters, from: averageFrom }),
    aggregateQuestionsByDiscipline(userId, repositoryFilters),
  ]);
  const dailyRows = averageRows.filter((row) => !from || row.data >= from);
  return {
    kpis,
    average: movingAverage(averageRows, OVERVIEW_WINDOW_DAYS, from),
    daily: dailySeries(dailyRows),
    weekly: weeklySeries(dailyRows),
    disciplinePerformance: rankDisciplines(disciplineRows, 0),
    ranking: rankDisciplines(disciplineRows, filters.minQuestions, filters.metric),
  };
}
