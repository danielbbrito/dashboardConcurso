import type { ReactNode } from "react";

import { requireEdital, type EditalParams } from "@/lib/edital-route";

// Checked here, outside the loading boundary, so that an unknown address answers with a real 404.
export default async function EditalLayout({ children, params }: Readonly<{ children: ReactNode; params: EditalParams }>) {
  await requireEdital(params);
  return children;
}
