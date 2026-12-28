import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// The web app intentionally uses the Streamlit schema as its single-user store.
export const disciplines = sqliteTable("disciplinas", {
  id: integer("id").primaryKey(),
  name: text("nome").notNull(),
  block: text("bloco").notNull(),
  examItems: integer("itens_prova").notNull(),
  displayOrder: integer("ordem").notNull(),
});

export const questionSessions = sqliteTable("registros", {
  id: integer("id").primaryKey(),
  studyDate: text("data").notNull(),
  disciplineId: integer("disciplina_id").notNull(),
  questionsAttempted: integer("feitas").notNull(),
  correctAnswers: integer("acertos").notNull(),
  guesses: integer("chutes").notNull(),
  correctGuesses: integer("chutes_certos").notNull(),
  difficulty: text("dificuldade"),
  topic: text("materia"),
  subtopic: text("submateria"),
  comment: text("comentario"),
  createdAt: text("criado_em"),
});

export const disciplineNotes = sqliteTable("anotacoes", {
  disciplineId: integer("disciplina_id").primaryKey(),
  body: text("texto").notNull(),
  updatedAt: text("atualizado_em"),
});

export const studyHours = sqliteTable("horas_estudo", {
  id: integer("id").primaryKey(),
  studyDate: text("data").notNull(),
  hours: real("horas").notNull(),
  createdAt: text("criado_em"),
});

export const studiedTopics = sqliteTable("materias", {
  id: integer("id").primaryKey(),
  studyDate: text("data").notNull(),
  disciplineId: integer("disciplina_id").notNull(),
  topic: text("materia").notNull(),
  subtopic: text("submateria"),
  comment: text("comentario"),
  createdAt: text("criado_em"),
});

export const topicLevels = sqliteTable("niveis_materias", {
  disciplineId: integer("disciplina_id").notNull(),
  topic: text("materia").notNull(),
  level: text("nivel").notNull(),
  updatedAt: text("atualizado_em"),
}, (table) => [primaryKey({ columns: [table.disciplineId, table.topic] })]);

/** Queue of the Pós-edital. Rows with the same position are studied together; no discipline means the essay exam. */
export const studyQueueRows = sqliteTable("fila_estudos", {
  id: integer("id").primaryKey(),
  position: integer("posicao").notNull(),
  disciplineId: integer("disciplina_id"),
  hours: real("horas").notNull(),
  current: integer("atual", { mode: "boolean" }).notNull(),
});

export const studyCycleEntries = sqliteTable("ciclo_estudos", {
  id: integer("id").primaryKey(),
  disciplineId: integer("disciplina_id").notNull(),
  position: integer("posicao").notNull(),
  hours: real("horas").notNull(),
});
