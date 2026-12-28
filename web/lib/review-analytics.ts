import "server-only";

import { listStudiedTopics } from "@/lib/db/repository";
import { type DateOnly, type UserId } from "@/lib/domain";
import { clampToEdital, type Edital } from "@/lib/editais";
import { addDays, scheduleReviews, startOfReviewWeek } from "@/lib/reviews";

/** The week of the cutoff belongs to both editais: each one lists only what was studied in its own dates. */
export async function getReviewAgenda(userId: UserId, week: DateOnly, edital: Edital | null = null) {
  const start = startOfReviewWeek(week);
  const end = addDays(start, 6);
  const range = edital ? { from: clampToEdital(edital, start), to: clampToEdital(edital, end) } : { from: start, to: end };
  const topics = await listStudiedTopics(userId, range, 1, 100);
  return { week: start, saturday: end, items: scheduleReviews(topics.items, start) };
}
