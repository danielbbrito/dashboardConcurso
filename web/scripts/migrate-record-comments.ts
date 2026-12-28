import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { ensureRecordCommentColumns } from "../lib/db/migrate-record-comments";

async function main(): Promise<void> {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development");
  await mkdir(path.resolve(".local"), { recursive: true });
  const url = process.env.DATABASE_URL ?? process.env.ESTUDOS_DB_URL ?? "file:./.local/concurso.sqlite3";
  const authToken = process.env.DATABASE_AUTH_TOKEN ?? process.env.ESTUDOS_DB_TOKEN;
  const client = createClient({
    url,
    ...(authToken ? { authToken } : {}),
  });
  try {
    const columns = await ensureRecordCommentColumns(client);
    const target = url.startsWith("file:") ? url : new URL(url).hostname;
    console.log(`Database target: ${target}`);
    console.log(`Comment columns ready: ${columns.join(", ")}`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
