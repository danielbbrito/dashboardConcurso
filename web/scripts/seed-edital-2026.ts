import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";

import { seedEdital2026 } from "../lib/db/seed-edital-2026";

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
    const report = await seedEdital2026(client, { apply });
    if (report.missing.length === 0) console.log("Disciplines: all 12 are already in place, nothing to do.");
    else {
      console.log(`Disciplines ${apply ? "inserted" : "to insert"}: ${report.missing.length}`);
      for (const { id, name } of report.missing) console.log(`  ${id}  ${name}`);
    }
    console.table(Object.fromEntries(Object.entries(report.countsBefore).map(([table, before]) => [
      table,
      { before, after: report.countsAfter[table as keyof typeof report.countsAfter] },
    ])));
    console.log(`Records since 2026-12-28 in 2024 disciplines: ${report.misplaced.questionSessions} question sessions, ${report.misplaced.studiedTopics} studied topics`);
    console.log(`Records before 2026-12-28 without a topic: ${report.withoutTopic.questionSessions} sessions, ${report.withoutTopic.questions} questions`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
