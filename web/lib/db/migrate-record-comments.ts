import type { Client } from "@libsql/client";

const tableGroups = [
  { tables: ["registros", "materias"], column: "comentario" },
  { tables: ["question_sessions", "studied_topics"], column: "comment" },
] as const;

export async function ensureRecordCommentColumns(client: Client): Promise<string[]> {
  const tableResult = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table'");
  const availableTables = new Set(tableResult.rows.map((row) => String(row.name)));
  const matchingGroups = tableGroups.filter(({ tables }) => tables.some((table) => availableTables.has(table)));
  const readyColumns: string[] = [];

  if (matchingGroups.length === 0) {
    throw new Error("No supported question/review tables found in this database.");
  }

  for (const group of matchingGroups) {
    const missingTable = group.tables.find((table) => !availableTables.has(table));
    if (missingTable) {
      throw new Error(`Incomplete record schema: missing table ${missingTable}.`);
    }

    for (const table of group.tables) {
      const result = await client.execute(`PRAGMA table_info("${table}")`);
      if (!result.rows.some((row) => String(row.name) === group.column)) {
        await client.execute(`ALTER TABLE "${table}" ADD COLUMN "${group.column}" TEXT`);
      }
      readyColumns.push(`${table}.${group.column}`);
    }
  }
  return readyColumns;
}
