import "server-only";

import {
  aggregateQuestionKpis,
  aggregateQuestionsByDate,
  aggregateTopics,
  getDiscipline,
  listQuestionSessions,
  listStudiedTopicNames,
  listTopicLevels,
} from "@/lib/db/repository";
import { topicsForDiscipline } from "@/lib/catalog";
import { automaticStudyLevel, dailySeries, DISCIPLINE_WINDOW_DAYS, movingAverage, movingAverageStart, type DisciplineId, type FilterState, type UserId } from "@/lib/domain";

export async function getDisciplineAnalytics(userId: UserId, disciplineId: DisciplineId, filters: FilterState) {
  const discipline = await getDiscipline(disciplineId);
  if (!discipline) return null;
  const scoped = { from: filters.from, to: filters.to, disciplineIds: [disciplineId] };
  const { from } = filters;
  // The moving average also needs the days before the period. A discipline only has records of its own edital.
  const averageFrom = from && movingAverageStart(from, DISCIPLINE_WINDOW_DAYS);
  const [kpis, averageRows, topics, history] = await Promise.all([
    aggregateQuestionKpis(userId, scoped),
    aggregateQuestionsByDate(userId, { ...scoped, from: averageFrom }),
    aggregateTopics(userId, scoped, filters.includeSubtopics),
    listQuestionSessions(userId, scoped, 1, 25),
  ]);
  const dailyRows = averageRows.filter((row) => !from || row.data >= from);
  return { discipline, kpis, average: movingAverage(averageRows, DISCIPLINE_WINDOW_DAYS, from), evolution: dailySeries(dailyRows), topics, history };
}

/** Level of every edital topic, from all records of the discipline: the period filter of the page does not apply. */
export async function getTopicLevels(userId: UserId, disciplineId: DisciplineId) {
  const scope = { disciplineIds: [disciplineId] };
  const [totals, studied, manual] = await Promise.all([
    aggregateTopics(userId, scope),
    listStudiedTopicNames(userId, scope),
    listTopicLevels(userId, disciplineId),
  ]);
  const automatic = Object.fromEntries(topicsForDiscipline(disciplineId).map(([topic]) => {
    const total = totals.find((row) => row.topic === topic);
    return [topic, automaticStudyLevel({
      attempted: total?.attempted ?? 0,
      correctWithoutGuess: total ? total.correct - total.correctGuesses : 0,
      studied: studied.includes(topic),
    })];
  }));
  return { automatic, manual };
}
