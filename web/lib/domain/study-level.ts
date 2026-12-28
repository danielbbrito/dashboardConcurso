import type { ManualStudyLevel, StudyLevel } from "./constants";

/**
 * A topic reaches the highest level whose two minimums it meets. The limits were set from the results of
 * the Pré-edital, about 30 questions a day at 80% correct, and may be reviewed as the Pós-edital grows.
 */
export const STUDY_LEVEL_RULES = [
  { level: "intermediario", questions: 10, accuracy: 0.6 },
  { level: "avancado", questions: 20, accuracy: 0.75 },
  { level: "dominada", questions: 40, accuracy: 0.8 },
] as const satisfies readonly { level: ManualStudyLevel; questions: number; accuracy: number }[];

export type TopicProgress = {
  attempted: number;
  correctWithoutGuess: number;
  /** Recorded as studied, even without questions. */
  studied: boolean;
};

export type AutomaticLevel = {
  level: StudyLevel;
  attempted: number;
  accuracy: number | null;
  /** What is missing for the next level. `accuracy` is null when it is already high enough. */
  next: { level: StudyLevel; missingQuestions: number; accuracy: number | null } | null;
};

export function automaticStudyLevel({ attempted, correctWithoutGuess, studied }: TopicProgress): AutomaticLevel {
  const accuracy = attempted > 0 ? correctWithoutGuess / attempted : null;
  if (accuracy === null && !studied) return { level: "nao_estudada", attempted, accuracy, next: null };
  const reached = STUDY_LEVEL_RULES.filter((rule) => attempted >= rule.questions && (accuracy ?? 0) >= rule.accuracy).length;
  const rule = STUDY_LEVEL_RULES.at(reached);
  return {
    level: STUDY_LEVEL_RULES[reached - 1]?.level ?? "basico",
    attempted,
    accuracy,
    next: rule ? {
      level: rule.level,
      missingQuestions: Math.max(0, rule.questions - attempted),
      accuracy: accuracy === null || accuracy < rule.accuracy ? rule.accuracy : null,
    } : null,
  };
}
