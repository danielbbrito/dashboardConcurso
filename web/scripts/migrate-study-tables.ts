import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";

import { ensureStudyTables } from "../lib/db/migrate-study-tables";

async function main(): Promise<void> {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development");
  const url = process.env.DATABASE_URL ?? process.env.ESTUDOS_DB_URL ?? "file:./.local/concurso.sqlite3";
  const authToken = process.env.DATABASE_AUTH_TOKEN ?? process.env.ESTUDOS_DB_TOKEN;
  console.log(`Database target: ${url.startsWith("file:") ? url : new URL(url).hostname}`);
  const client = createClient({ url, ...(authToken ? { authToken } : {}) });
  try {
    for (const [table, result] of Object.entries(await ensureStudyTables(client))) console.log(`Table ${table}: ${result}`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
