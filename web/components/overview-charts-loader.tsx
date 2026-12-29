"use client";

import dynamic from "next/dynamic";
import { ChartSkeleton } from "@/components/query-states";
import type { DailySeriesPoint, MovingAverage, RankingRow, WeeklySeriesPoint } from "@/lib/domain";

const OverviewCharts = dynamic(() => import("./overview-charts"), {
  ssr: false,
  loading: () => <ChartSkeleton />,
});

export function OverviewChartsLoader({ average, daily, disciplinePerformance, weekly }: { average: MovingAverage; daily: DailySeriesPoint[]; disciplinePerformance: RankingRow[]; weekly: WeeklySeriesPoint[] }) {
  return <OverviewCharts average={average} daily={daily} disciplinePerformance={disciplinePerformance} weekly={weekly} />;
}
