import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";

import { migrateEditalNames } from "../lib/db/migrate-edital-names";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== "--apply");
  if (unknown.length > 0) throw new Error(`Unknown argument: ${unknown.join(", ")}. The only option is --apply.`);
  const apply = args.includes("--apply");

  loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development");
  const url = process.env.DATABASE_URL ?? process.env.ESTUDOS_DB_URL ?? "file:./.local/concurso.sqlite3";
  const authToken = process.env.DATABASE_AUTH_TOKEN ?? process.env.ESTUDOS_DB_TOKEN;
  console.log(`Database target: ${url.startsWith("file:") ? url : new URL(url).hostname}`);
  console.log(apply ? "Mode: apply" : "Mode: simulation, nothing will be written (use --apply to write)");

  const client = createClient({ url, ...(authToken ? { authToken } : {}) });
  try {
    const { rows } = await migrateEditalNames(client, { apply });
    console.log("Rows with a name from the previous 2026 catalog:");
    console.table(Object.fromEntries(rows.map(({ target, before, after }) => [target, apply ? { before, after } : { before }])));
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
