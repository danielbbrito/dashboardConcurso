import type { DisciplineId } from "./types";

/** A row of the queue. Without a discipline, it is the essay exam, which has no records of its own. */
export type StudyQueueRow = {
  id: number;
  position: number;
  disciplineId: DisciplineId | null;
  hours: number;
  current: boolean;
};

/** One position of the queue, with one or more rows. `id` is its first row's and survives a new order. */
export type StudyQueuePosition<Row = StudyQueueRow> = {
  id: number;
  position: number;
  current: boolean;
  rows: Row[];
};

/** Expects rows sorted by position and id. Exactly one position comes out as the current one. */
export function groupQueueRows(rows: readonly StudyQueueRow[]): StudyQueuePosition[] {
  const positions: StudyQueuePosition[] = [];
  for (const row of rows) {
    const last = positions.at(-1);
    if (last?.position === row.position) last.rows.push(row);
    else positions.push({ id: row.id, position: row.position, current: false, rows: [row] });
  }
  const current = positions.find((position) => position.rows.some((row) => row.current)) ?? positions[0];
  if (current) current.current = true;
  return positions;
}

/** A new order must list every position once. */
export function isQueueOrder(value: unknown, positions: readonly StudyQueuePosition[]): value is number[] {
  return Array.isArray(value) && value.length === positions.length && positions.every(({ id }) => value.includes(id));
}
