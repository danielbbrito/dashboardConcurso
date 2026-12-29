import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { ensureStudyTables } from "./migrate-study-tables";
import { toDateOnly } from "@/lib/domain";
import type { DisciplineId, UserId } from "@/lib/domain";

test("repositories scope user data and keep cycle mutations atomic", async () => {
  const databasePath = join(tmpdir(), `concurso-repository-${randomUUID()}.sqlite3`);
  process.env.DATABASE_URL = `file:${databasePath}`;
  const migrationClient = createClient({ url: `file:${databasePath}` });
  await migrationClient.batch([
    "CREATE TABLE disciplinas (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, bloco TEXT NOT NULL, itens_prova INTEGER NOT NULL, ordem INTEGER NOT NULL)",
    "CREATE TABLE registros (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, feitas INTEGER NOT NULL CHECK (feitas >= 1), acertos INTEGER NOT NULL CHECK (acertos BETWEEN 0 AND feitas), chutes INTEGER NOT NULL DEFAULT 0 CHECK (chutes BETWEEN 0 AND feitas), chutes_certos INTEGER NOT NULL DEFAULT 0 CHECK (chutes_certos BETWEEN 0 AND chutes), criado_em TEXT NOT NULL DEFAULT (datetime('now')), dificuldade TEXT, materia TEXT, submateria TEXT, comentario TEXT)",
    "CREATE TABLE anotacoes (disciplina_id INTEGER PRIMARY KEY, texto TEXT NOT NULL DEFAULT '', atualizado_em TEXT NOT NULL DEFAULT (datetime('now')))",
    "CREATE TABLE horas_estudo (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, horas REAL NOT NULL CHECK (horas > 0 AND horas <= 24), criado_em TEXT NOT NULL DEFAULT (datetime('now')))",
    "CREATE TABLE materias (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, disciplina_id INTEGER NOT NULL, materia TEXT NOT NULL, submateria TEXT, criado_em TEXT NOT NULL DEFAULT (datetime('now')), comentario TEXT)",
    "CREATE TABLE ciclo_estudos (id INTEGER PRIMARY KEY AUTOINCREMENT, posicao INTEGER NOT NULL UNIQUE, disciplina_id INTEGER NOT NULL UNIQUE, horas REAL NOT NULL DEFAULT 1.0 CHECK (horas > 0))",
  ], "write");
  assert.deepEqual(await ensureStudyTables(migrationClient), { niveis_materias: "created", fila_estudos: "created" });

  const repository = await import("./repository");
  const userOne = "user-one" as UserId;
  const userTwo = "user-two" as UserId;
  const disciplineOne = 1 as DisciplineId;
  const disciplineTwo = 2 as DisciplineId;
  await repository.insertDisciplines([
    { id: disciplineOne, name: "D1", block: "basico", examItems: 25, displayOrder: 1 },
    { id: disciplineTwo, name: "D2", block: "especifico", examItems: 25, displayOrder: 2 },
  ]);

  const session = await repository.recordQuestionSession(userOne, {
    studyDate: toDateOnly("2026-08-01"),
    disciplineId: disciplineOne,
    questionsAttempted: 10,
    correctAnswers: 8,
    guesses: 2,
    correctGuesses: 1,
    difficulty: "medio",
    topic: "Topico",
    subtopic: null,
    comment: "Resumo inicial",
  });
  assert.equal((await repository.listQuestionSessions(userOne)).pageInfo.total, 1);
  assert.equal((await repository.listQuestionSessions(userOne)).items[0]?.comment, "Resumo inicial");
  const updatedSession = await repository.updateQuestionSession(session.id, userOne, {
    studyDate: toDateOnly("2026-08-02"),
    disciplineId: disciplineOne,
    questionsAttempted: 12,
    correctAnswers: 9,
    guesses: 3,
    correctGuesses: 2,
    difficulty: "dificil",
    topic: "Topico atualizado",
    subtopic: null,
    comment: "Revisei os itens 1 a 5",
  });
  assert.equal(updatedSession?.comment, "Revisei os itens 1 a 5");
  assert.equal((await repository.listQuestionSessions(userOne)).items[0]?.questionsAttempted, 12);
  assert.equal((await repository.listQuestionSessions(userTwo)).pageInfo.total, 1);
  assert.equal(await repository.deleteQuestionSession(session.id, userTwo), true);

  await repository.recordStudyHours(userOne, { studyDate: toDateOnly("2026-08-01"), hours: 2 });
  assert.equal((await repository.listStudyHours(userTwo)).pageInfo.total, 1);
  const studiedTopic = await repository.recordStudiedTopic(userOne, { studyDate: toDateOnly("2026-08-01"), disciplineId: disciplineOne, topic: "Topico", subtopic: null, comment: "Capítulo 2 e exercícios" });
  assert.equal((await repository.listStudiedTopics(userOne)).pageInfo.total, 1);
  const updatedTopic = await repository.updateStudiedTopic(studiedTopic.id, userOne, { studyDate: toDateOnly("2026-08-03"), disciplineId: disciplineTwo, topic: "Topico corrigido", subtopic: "Parte A", comment: "Foco em exercícios" });
  assert.equal(updatedTopic?.comment, "Foco em exercícios");
  assert.equal((await repository.listStudiedTopics(userOne)).items[0]?.topic, "Topico corrigido");
  await repository.upsertDisciplineNote(userOne, disciplineOne, "Nota privada");
  assert.equal((await repository.getDisciplineNote(userTwo, disciplineOne))?.body, "Nota privada");

  const scope = [disciplineOne, disciplineTwo];
  await repository.saveStudyCycleOrder(userOne, [disciplineOne, disciplineTwo], scope);
  await repository.saveStudyCycleHours(userOne, { "1": 2, "2": 3 }, scope);
  await repository.saveStudyCycleOrder(userOne, [disciplineTwo, disciplineOne], scope);
  const cycle = await repository.listStudyCycle(userOne);
  assert.deepEqual(cycle.map((entry) => [entry.disciplineId, entry.position, entry.hours]), [[disciplineTwo, 1, 3], [disciplineOne, 2, 2]]);

  const newOne = 11 as DisciplineId;
  const newTwo = 12 as DisciplineId;
  const newScope = [newOne, newTwo];
  await repository.insertDisciplines([
    { id: newOne, name: "Língua Portuguesa (2026)", block: "basico", examItems: 10, displayOrder: 11 },
    { id: newTwo, name: "Língua Inglesa", block: "basico", examItems: 8, displayOrder: 12 },
  ]);
  const cycleOf = async (ids: DisciplineId[]) => (await repository.listStudyCycle(userOne)).filter((entry) => ids.includes(entry.disciplineId)).map((entry) => [entry.disciplineId, entry.hours]);
  await repository.saveStudyCycleOrder(userOne, [newTwo, newOne], newScope);
  await repository.saveStudyCycleHours(userOne, { "11": 5 }, newScope);
  assert.deepEqual(await cycleOf(scope), [[disciplineTwo, 3], [disciplineOne, 2]]);
  await repository.saveStudyCycleOrder(userOne, [disciplineOne, disciplineTwo], scope);
  assert.deepEqual(await cycleOf(scope), [[disciplineOne, 2], [disciplineTwo, 3]]);
  assert.deepEqual(await cycleOf(newScope), [[newTwo, 1], [newOne, 5]]);
  assert.deepEqual((await repository.listStudyCycle(userOne)).map(({ position }) => position), [1, 2, 3, 4]);
  await assert.rejects(repository.saveStudyCycleOrder(userOne, [disciplineOne, newOne], scope), /ordem/);
  await assert.rejects(repository.saveStudyCycleHours(userOne, { "11": 1 }, scope), /ordem/);
  assert.equal((await repository.listStudyCycle(userOne)).length, 4);

  assert.deepEqual((await repository.listDisciplines(newScope)).map(({ id, name }) => [id, name]), [[newOne, "Língua Portuguesa"], [newTwo, "Língua Inglesa"]]);
  assert.equal((await repository.listDisciplines()).length, 4);

  const services = await import("@/lib/recording-services");
  const user = { email: "teste", providerSubject: null, isLocal: true };
  const now = toDateOnly("2026-12-29");
  const sessionOf = (studyDate: string, disciplineId: DisciplineId) => ({ studyDate, disciplineId, questionsAttempted: 10, correctAnswers: 7, guesses: 0, correctGuesses: 0, difficulty: "medio", topic: null, subtopic: null, comment: null });
  assert.equal((await services.saveQuestionSession(user, sessionOf("2026-12-28", disciplineOne), now)).success, false);
  assert.equal((await services.saveQuestionSession(user, sessionOf("2026-12-27", newOne), now)).success, false);
  assert.equal((await services.saveStudiedTopic(user, { studyDate: "2026-12-28", disciplineId: disciplineOne, topic: "Simulado" }, now)).success, false);
  assert.equal((await services.saveQuestionSession(user, sessionOf("2026-12-28", newOne), now)).success, true);
  const oldRecord = await services.saveQuestionSession(user, sessionOf("2026-12-27", disciplineOne), now);
  assert.equal(oldRecord.success, true);
  if (oldRecord.success) {
    const edited = await services.editQuestionSession(user, oldRecord.data.session.id, { ...sessionOf("2026-12-26", disciplineOne), correctAnswers: 9 }, now);
    assert.equal(edited.success && edited.data?.correctAnswers, 9);
    assert.equal((await services.editQuestionSession(user, oldRecord.data.session.id, sessionOf("2026-12-28", disciplineOne), now)).success, false);
    const moved = await services.editQuestionSession(user, oldRecord.data.session.id, { ...sessionOf("2026-12-26", newOne), correctAnswers: 8 }, now);
    assert.equal(moved.success && moved.data?.correctAnswers, 8, "a question moved to the Pós-edital keeps its date");
    await services.editQuestionSession(user, oldRecord.data.session.id, { ...sessionOf("2026-12-26", disciplineOne), correctAnswers: 9 }, now);
  }
  const names = (await repository.listQuestionSessions(userOne)).items.map(({ disciplineName }) => disciplineName);
  assert.deepEqual(names, ["Língua Portuguesa", "D1"]);

  const topicName = "Domínio da ortografia oficial";
  assert.deepEqual(await repository.listTopicLevels(userOne, newOne), {});
  assert.equal((await services.saveTopicLevel(user, newOne, { topic: topicName, level: "basico" })).success, true);
  assert.equal((await services.saveTopicLevel(user, newOne, { topic: topicName, level: "avancado" })).success, true);
  assert.equal((await services.saveTopicLevel(user, newOne, { topic: "Simulado", level: "basico" })).success, false);
  assert.deepEqual(await ensureStudyTables(migrationClient), { niveis_materias: "already there", fila_estudos: "already there" });
  assert.deepEqual(await repository.listTopicLevels(userOne, newOne), { [topicName]: "avancado" });
  assert.deepEqual(await repository.listTopicLevels(userOne, disciplineOne), {});

  const { getTopicLevels } = await import("@/lib/discipline-analytics");
  const levelsOf = async () => {
    const { automatic, manual } = await getTopicLevels(userOne, newOne);
    return { level: automatic[topicName].level, accuracy: automatic[topicName].accuracy, manual: manual[topicName] };
  };
  assert.deepEqual(await levelsOf(), { level: "nao_estudada", accuracy: null, manual: "avancado" });
  assert.equal((await services.saveTopicLevel(user, newOne, { topic: topicName, level: null })).success, true);
  const theory = await services.saveStudiedTopic(user, { studyDate: "2026-12-28", disciplineId: newOne, topic: topicName }, now);
  assert.deepEqual(await levelsOf(), { level: "basico", accuracy: null, manual: undefined });
  const practice = await services.saveQuestionSession(user, { ...sessionOf("2026-12-28", newOne), questionsAttempted: 20, correctAnswers: 16, guesses: 2, correctGuesses: 2, topic: topicName }, now);
  assert.deepEqual(await levelsOf(), { level: "intermediario", accuracy: 0.7, manual: undefined }, "lucky guesses do not count");
  assert.ok(theory.success && practice.success);
  await repository.deleteStudiedTopic(theory.data.id, userOne);
  await repository.deleteQuestionSession(practice.data.session.id, userOne);

  await repository.recordQuestionSession(userOne, { studyDate: toDateOnly("2026-12-20"), disciplineId: disciplineTwo, questionsAttempted: 8, correctAnswers: 6, guesses: 2, correctGuesses: 1, difficulty: "medio", topic: "Noções de estatística", subtopic: null, comment: null });
  await repository.recordQuestionSession(userOne, { studyDate: toDateOnly("2026-12-21"), disciplineId: disciplineTwo, questionsAttempted: 2, correctAnswers: 1, guesses: 0, correctGuesses: 0, difficulty: "facil", topic: "Noções de estatística", subtopic: null, comment: null });
  assert.deepEqual(await repository.aggregateQuestionsByDisciplineAndTopic(userOne, { to: toDateOnly("2026-12-27") }), [
    { disciplineId: disciplineOne, topic: null, attempted: 10, correct: 9, guesses: 0, correctGuesses: 0 },
    { disciplineId: disciplineTwo, topic: "Noções de estatística", attempted: 10, correct: 7, guesses: 2, correctGuesses: 1 },
  ]);
  const { getIntegratedData } = await import("@/lib/integrated");
  const integrated = await getIntegratedData(userOne);
  const direct = await repository.aggregateQuestionKpis(userOne);
  assert.equal(integrated.kpis.total.attempted, direct.attempted);
  assert.equal(integrated.areas.reduce((sum, row) => sum + row.total.correct, 0), direct.correct);
  assert.equal(integrated.weekly.reduce((sum, row) => sum + row.attempted, 0), direct.attempted);
  assert.deepEqual(integrated.areas.filter((row) => row.total.attempted > 0).map((row) => [row.name, row.pre.attempted, row.post.attempted]), [["Língua Portuguesa", 10, 10], ["Probabilidade, estatística, econometria e inferência", 10, 0]]);
  assert.deepEqual(integrated.hours, { pre: 2, post: 0, total: 2 });

  await migrationClient.close();
});
