import "server-only";

import { isCatalogTopic, subtopicsForTopic } from "@/lib/catalog";
import { type AuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { editalForDate, editalForDiscipline } from "@/lib/editais";
import {
  getDiscipline,
  recordQuestionSession,
  recordStudyHours,
  recordStudiedTopic,
  setTopicLevel,
  updateQuestionSession,
  updateStudiedTopic,
} from "@/lib/db/repository";
import {
  computeKpis,
  type DateOnly,
  type Discipline,
  type DisciplineId,
  type QuestionSessionInput,
  type StudyHoursInput,
  validateQuestionSession,
  validateStudyHours,
  validateStudiedTopic,
  validateTopicLevel,
} from "@/lib/domain";

/** New records follow the date, so a discipline of one edital cannot be recorded in the period of the other. */
function editalMismatch(disciplineId: DisciplineId, studyDate: DateOnly) {
  const expected = editalForDate(studyDate);
  if (editalForDiscipline(disciplineId)?.slug === expected.slug) return null;
  const message = `Nesta data, escolha uma disciplina do ${expected.title}.`;
  return { success: false as const, error: { error: { code: "VALIDATION_ERROR" as const, message, fields: { disciplineId: message } } } };
}

type ValidatedQuestionSession = { input: QuestionSessionInput; discipline: Discipline };

async function validateQuestionRecord(value: unknown, today: DateOnly, editing = false) {
  const validation = validateQuestionSession(value, { today, isCatalogTopic });
  if (!validation.success) return validation;
  const discipline = await getDiscipline(validation.data.disciplineId);
  if (!discipline) {
    return { success: false as const, error: { error: { code: "VALIDATION_ERROR" as const, message: "Revise os campos destacados.", fields: { disciplineId: "A disciplina selecionada não existe." } } } };
  }
  // The Portuguese questions moved to the Pós-edital kept their dates, and must remain editable.
  const mayKeepOldDate = editing && editalForDiscipline(discipline.id)?.slug === "pos-edital";
  const mismatch = mayKeepOldDate ? null : editalMismatch(validation.data.disciplineId, validation.data.studyDate);
  if (mismatch) return mismatch;
  if (validation.data.subtopic && validation.data.topic && subtopicsForTopic(discipline.id, validation.data.topic).length > 0 && !subtopicsForTopic(discipline.id, validation.data.topic).includes(validation.data.subtopic)) {
    return { success: false as const, error: { error: { code: "VALIDATION_ERROR" as const, message: "Revise os campos destacados.", fields: { subtopic: "O subtópico não pertence à matéria selecionada." } } } };
  }
  return { success: true as const, data: { input: validation.data, discipline } satisfies ValidatedQuestionSession };
}

export async function saveQuestionSession(user: AuthorizedUser, value: unknown, today: DateOnly) {
  const validation = await validateQuestionRecord(value, today);
  if (!validation.success) return validation;
  const userId = await ensureApplicationUser(user);
  const session = await recordQuestionSession(userId, validation.data.input);
  const kpis = computeKpis([{
    attempted: session.questionsAttempted,
    correct: session.correctAnswers,
    guesses: session.guesses,
    correctGuesses: session.correctGuesses,
  }]);
  return { success: true as const, data: { session, summary: { accuracy: kpis.accuracy } } };
}

export async function editQuestionSession(user: AuthorizedUser, id: string, value: unknown, today: DateOnly) {
  const validation = await validateQuestionRecord(value, today, true);
  if (!validation.success) return validation;
  const userId = await ensureApplicationUser(user);
  return { success: true as const, data: await updateQuestionSession(id, userId, validation.data.input) };
}

export async function saveStudyHours(user: AuthorizedUser, value: unknown, today: DateOnly) {
  const validation = validateStudyHours(value, { today });
  if (!validation.success) return validation;
  const userId = await ensureApplicationUser(user);
  return { success: true as const, data: await recordStudyHours(userId, validation.data) };
}

async function validateStudiedTopicRecord(value: unknown, today: DateOnly) {
  const validation = validateStudiedTopic(value, { today, isCatalogTopic });
  if (!validation.success) return validation;
  if (!await getDiscipline(validation.data.disciplineId)) {
    return { success: false as const, error: { error: { code: "VALIDATION_ERROR" as const, message: "Revise os campos destacados.", fields: { disciplineId: "A disciplina selecionada não existe." } } } };
  }
  const mismatch = editalMismatch(validation.data.disciplineId, validation.data.studyDate);
  if (mismatch) return mismatch;
  return validation;
}

export async function saveStudiedTopic(user: AuthorizedUser, value: unknown, today: DateOnly) {
  const validation = await validateStudiedTopicRecord(value, today);
  if (!validation.success) return validation;
  const userId = await ensureApplicationUser(user);
  return { success: true as const, data: await recordStudiedTopic(userId, validation.data) };
}

export async function editStudiedTopic(user: AuthorizedUser, id: string, value: unknown, today: DateOnly) {
  const validation = await validateStudiedTopicRecord(value, today);
  if (!validation.success) return validation;
  const userId = await ensureApplicationUser(user);
  return { success: true as const, data: await updateStudiedTopic(id, userId, validation.data) };
}

export async function saveTopicLevel(user: AuthorizedUser, disciplineId: DisciplineId, value: unknown) {
  const validation = validateTopicLevel(value, disciplineId, isCatalogTopic);
  if (!validation.success) return validation;
  await setTopicLevel(await ensureApplicationUser(user), validation.data);
  return validation;
}
