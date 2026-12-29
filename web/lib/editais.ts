import { toDateOnly, type DateOnly, type DisciplineId } from "@/lib/domain";

export const EDITAL_SLUGS = ["pre-edital", "pos-edital"] as const;
export type EditalSlug = (typeof EDITAL_SLUGS)[number];

export type Edital = {
  slug: EditalSlug;
  title: string;
  exam: string;
  /** What the exam counts: 2024 had right-or-wrong items, 2026 has multiple-choice questions. */
  examUnit: "itens" | "questões";
  /** Inclusive limits. `null` means the period is open on that side. */
  from: DateOnly | null;
  to: DateOnly | null;
  disciplineIds: readonly DisciplineId[];
};

export const DEFAULT_EDITAL_SLUG: EditalSlug = "pos-edital";

/** Read-only page that shows both periods together. It is not an edital: nothing is recorded there. */
export const INTEGRATED_PATH = "/integrado";

function disciplineRange(first: number, last: number): readonly DisciplineId[] {
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) as DisciplineId);
}

// The IDs live here, not in lib/catalog.ts, because client components need this module and the
// catalog is server-only. lib/editais.test.ts keeps both in step.
export const EDITAIS: Readonly<Record<EditalSlug, Edital>> = {
  "pre-edital": {
    slug: "pre-edital",
    title: "Pré-edital",
    exam: "BCB 2024 · Analista, TI",
    examUnit: "itens",
    from: null,
    to: toDateOnly("2026-12-27"),
    disciplineIds: disciplineRange(1, 10),
  },
  "pos-edital": {
    slug: "pos-edital",
    title: "Pós-edital",
    exam: "BCB 2026 · Auditor, Perfil 3",
    examUnit: "questões",
    from: toDateOnly("2026-12-28"),
    to: null,
    disciplineIds: disciplineRange(11, 22),
  },
};

export function isEditalSlug(value: unknown): value is EditalSlug {
  return typeof value === "string" && (EDITAL_SLUGS as readonly string[]).includes(value);
}

export function isDateInEdital(edital: Edital, date: DateOnly): boolean {
  return (edital.from === null || date >= edital.from) && (edital.to === null || date <= edital.to);
}

/** Closest date inside the period. For today's date, it is the day the period's shortcuts count from. */
export function clampToEdital(edital: Edital, date: DateOnly): DateOnly {
  if (edital.from !== null && date < edital.from) return edital.from;
  if (edital.to !== null && date > edital.to) return edital.to;
  return date;
}

type DateLimits = { from: DateOnly | null; to: DateOnly | null };

/** Study hours have no discipline, so only their date tells the edital. */
export function limitToEdital({ from, to }: DateLimits, edital: Edital): DateLimits {
  return { from: from ? clampToEdital(edital, from) : edital.from, to: to ? clampToEdital(edital, to) : edital.to };
}

/**
 * Questions follow the discipline, not the date: the Portuguese questions solved before the cutoff
 * belong to the Pós-edital. Only the last day of a closed edital limits their dates.
 */
export function clampQuestionDate(edital: Edital, date: DateOnly): DateOnly {
  return edital.to !== null && date > edital.to ? edital.to : date;
}

/** Disciplines of a question query. Without a selection, all of the edital: never all of the database. */
export function questionDisciplines(edital: Edital, selected: readonly DisciplineId[] = []): DisciplineId[] {
  const valid = selected.filter((id) => edital.disciplineIds.includes(id));
  return valid.length > 0 ? valid : [...edital.disciplineIds];
}

export function editalPath(edital: Edital, path = ""): string {
  return `/${edital.slug}${path}`;
}

export function editalForDate(date: DateOnly): Edital {
  return isDateInEdital(EDITAIS["pre-edital"], date) ? EDITAIS["pre-edital"] : EDITAIS["pos-edital"];
}

export function editalForDiscipline(disciplineId: number): Edital | null {
  return Object.values(EDITAIS).find(({ disciplineIds }) => (disciplineIds as readonly number[]).includes(disciplineId)) ?? null;
}
