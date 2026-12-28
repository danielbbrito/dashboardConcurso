import "server-only";

import { listDisciplines, listStudyCycle, saveStudyCycleHours, saveStudyCycleOrder } from "@/lib/db/repository";
import type { DisciplineId, UserId } from "@/lib/domain";
import type { Edital } from "@/lib/editais";

export async function getInitializedCycle(userId: UserId, edital: Edital) {
  const disciplines = await listDisciplines(edital.disciplineIds);
  const byId = new Map(disciplines.map((discipline) => [discipline.id, discipline]));
  const listEntries = async () => (await listStudyCycle(userId)).filter((entry) => byId.has(entry.disciplineId));
  let entries = await listEntries();
  if (entries.length === 0 && disciplines.length > 0) {
    await saveStudyCycleOrder(userId, disciplines.map((discipline) => discipline.id), edital.disciplineIds);
    entries = await listEntries();
  }
  const items = entries
    .map((entry, index) => ({ ...entry, position: index + 1, discipline: byId.get(entry.disciplineId) }))
    .filter((entry): entry is typeof entry & { discipline: NonNullable<typeof entry.discipline> } => Boolean(entry.discipline));
  const totalHours = items.reduce((sum, entry) => sum + entry.hours, 0);
  return { items, totalHours, averageHours: items.length > 0 ? totalHours / items.length : 0 };
}

export async function updateCycleOrder(userId: UserId, edital: Edital, order: DisciplineId[]) {
  await saveStudyCycleOrder(userId, order, edital.disciplineIds);
  return getInitializedCycle(userId, edital);
}

export async function updateCycleHours(userId: UserId, edital: Edital, hours: Record<string, number>) {
  await saveStudyCycleHours(userId, hours, edital.disciplineIds);
  return getInitializedCycle(userId, edital);
}
