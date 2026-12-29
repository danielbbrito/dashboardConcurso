import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";

import { migratePortugueseQuestions } from "../lib/db/migrate-portuguese-questions";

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
    const { before, after, kept, sessions } = await migratePortugueseQuestions(client, { apply });
    console.log(`Portuguese question sessions ${apply ? "moved" : "to move"} to the Pós-edital: ${sessions}`);
    console.table({
      "Pré-edital, before": before.old,
      "Pós-edital, before": before.new,
      ...(apply ? { "Pré-edital, after": after.old, "Pós-edital, after": after.new } : {}),
    });
    console.table({ "All disciplines, before": before.all, ...(apply ? { "All disciplines, after": after.all } : {}) });
    console.log(`Kept in the Pré-edital: ${kept.studiedTopics} studied topics, ${kept.notes} notes, ${kept.manualLevels} levels set by hand`);
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
