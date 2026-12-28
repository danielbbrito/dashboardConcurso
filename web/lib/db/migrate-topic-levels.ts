import type { Client } from "@libsql/client";

/** Creates the table of study levels in the legacy schema. Safe to repeat: existing levels are kept. */
export async function ensureTopicLevelsTable(client: Client): Promise<"created" | "already there"> {
  const { rows } = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('disciplinas', 'niveis_materias')");
  const tables = rows.map((row) => String(row.name));
  if (!tables.includes("disciplinas")) throw new Error("Table disciplinas not found: this is not the database used by the app.");
  if (tables.includes("niveis_materias")) return "already there";
  await client.execute(`CREATE TABLE IF NOT EXISTS niveis_materias (
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    materia       TEXT NOT NULL,
    nivel         TEXT NOT NULL,
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (disciplina_id, materia)
  )`);
  return "created";
}
