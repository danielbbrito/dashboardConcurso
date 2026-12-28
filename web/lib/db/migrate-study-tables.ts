import type { Client } from "@libsql/client";

// Same definitions as _SCHEMA in src/db.py, which creates new local databases.
const TABLES = {
  niveis_materias: `(
    disciplina_id INTEGER NOT NULL REFERENCES disciplinas(id),
    materia       TEXT NOT NULL,
    nivel         TEXT NOT NULL,
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (disciplina_id, materia)
  )`,
  fila_estudos: `(
    id            INTEGER PRIMARY KEY,
    posicao       INTEGER NOT NULL CHECK (posicao >= 1),
    disciplina_id INTEGER REFERENCES disciplinas(id),
    horas         REAL NOT NULL DEFAULT 1.0 CHECK (horas > 0),
    atual         INTEGER NOT NULL DEFAULT 0 CHECK (atual IN (0, 1))
  )`,
} as const;

type StudyTable = keyof typeof TABLES;

/** Creates the tables that are missing from the legacy schema. Safe to repeat: no existing table is touched. */
export async function ensureStudyTables(client: Client): Promise<Record<StudyTable, "created" | "already there">> {
  const { rows } = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table'");
  const existing = new Set(rows.map((row) => String(row.name)));
  if (!existing.has("disciplinas")) throw new Error("Table disciplinas not found: this is not the database used by the app.");
  const report = { niveis_materias: "already there", fila_estudos: "already there" } as Record<StudyTable, "created" | "already there">;
  for (const table of Object.keys(TABLES) as StudyTable[]) {
    if (existing.has(table)) continue;
    await client.execute(`CREATE TABLE IF NOT EXISTS ${table} ${TABLES[table]}`);
    report[table] = "created";
  }
  return report;
}
