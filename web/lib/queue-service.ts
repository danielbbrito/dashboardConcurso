import "server-only";

import { completeQueuePosition, createStudyQueue, listDisciplines, listStudyQueue, saveQueueHours, saveQueueOrder } from "@/lib/db/repository";
import { groupQueueRows, type DisciplineId, type StudyQueuePosition, type StudyQueueRow, type UserId } from "@/lib/domain";
import { EDITAIS } from "@/lib/editais";

/** `null` is the essay exam: only an item of the queue, not a discipline. */
const ESSAY = null;

/** Order used when the queue is created. From then on, the database holds it. */
export const INITIAL_QUEUE = [[11], [18], [16], [15], [18], [17], [12, 13], [14], [18], [19], [20], [21], [18], [22], [ESSAY]] as (DisciplineId | null)[][];

export type QueueRowView = StudyQueueRow & { name: string; detail: string };
export type QueuePositionView = StudyQueuePosition<QueueRowView>;

export async function getStudyQueue(userId: UserId): Promise<QueuePositionView[]> {
  const edital = EDITAIS["pos-edital"];
  const disciplines = new Map((await listDisciplines(edital.disciplineIds)).map((discipline) => [discipline.id, discipline]));
  let rows = await listStudyQueue(userId);
  if (rows.length === 0 && disciplines.size === edital.disciplineIds.length) {
    await createStudyQueue(userId, INITIAL_QUEUE);
    rows = await listStudyQueue(userId);
  }
  function describe(row: StudyQueueRow): QueueRowView {
    const discipline = row.disciplineId === null ? undefined : disciplines.get(row.disciplineId);
    if (!discipline) return { ...row, name: "Discursiva", detail: "2 questões escritas, de até 30 linhas" };
    return { ...row, name: discipline.name, detail: `${discipline.block} · ${discipline.examItems} ${edital.examUnit} na prova` };
  }
  return groupQueueRows(rows).map((position) => ({ ...position, rows: position.rows.map(describe) }));
}

export { completeQueuePosition, saveQueueHours, saveQueueOrder };
