import Link from "next/link";

import type { DateOnly } from "@/lib/domain";
import { editalPath, type Edital } from "@/lib/editais";
import { formatDate } from "@/lib/format";
import { addDays } from "@/lib/reviews";

function WeekLink({ available, edital, label, week }: { available: boolean; edital: Edital; label: string; week: DateOnly }) {
  if (!available) return <span aria-disabled="true" className="btn btn-outline-secondary disabled">{label}</span>;
  return <Link className="btn btn-outline-secondary" href={editalPath(edital, `/revisoes?week=${week}`)}>{label}</Link>;
}

export function ReviewWeekNav({ edital, week }: { edital: Edital; week: DateOnly }) {
  const next = addDays(week, 7);
  const hasPrevious = edital.from === null || addDays(week, -1) >= edital.from;
  const hasNext = edital.to === null || next <= edital.to;
  return <nav aria-label="Navegação de semanas" className="d-flex align-items-center justify-content-between gap-3 mb-4"><WeekLink available={hasPrevious} edital={edital} label="Semana anterior" week={addDays(week, -7)} /><strong>{formatDate(week)} a {formatDate(addDays(week, 6))}</strong><WeekLink available={hasNext} edital={edital} label="Próxima semana" week={next} /></nav>;
}
