import "server-only";

import { notFound } from "next/navigation";

import { EDITAIS, isEditalSlug, type Edital } from "@/lib/editais";

export type EditalParams = Promise<{ edital: string }>;

export async function requireEdital(params: EditalParams): Promise<Edital> {
  const { edital } = await params;
  if (!isEditalSlug(edital)) notFound();
  return EDITAIS[edital];
}
