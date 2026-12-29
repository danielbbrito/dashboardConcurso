"use client";

import dynamic from "next/dynamic";
import { ChartSkeleton } from "@/components/query-states";
import type { DailySeriesPoint, MovingAverage } from "@/lib/domain";
import type { TopicAggregateRow } from "@/lib/db/repository";

const DisciplineCharts = dynamic(() => import("./discipline-charts").then((module) => module.DisciplineCharts), { ssr: false, loading: () => <ChartSkeleton /> });

export function DisciplineChartsLoader({ average, evolution, topics }: { average: MovingAverage; evolution: DailySeriesPoint[]; topics: TopicAggregateRow[] }) { return <DisciplineCharts average={average} evolution={evolution} topics={topics} />; }
