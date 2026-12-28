"use client";

import dynamic from "next/dynamic";

import { ChartSkeleton } from "@/components/query-states";
import type { DateOnly, PhaseWeek } from "@/lib/domain";

const IntegratedWeeklyCharts = dynamic(() => import("./integrated-weekly-charts"), {
  ssr: false,
  loading: () => <ChartSkeleton />,
});

export function IntegratedWeeklyChartsLoader({ cutoff, weeks }: { cutoff: DateOnly; weeks: PhaseWeek[] }) {
  return <IntegratedWeeklyCharts cutoff={cutoff} weeks={weeks} />;
}
