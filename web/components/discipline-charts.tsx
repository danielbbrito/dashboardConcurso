"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AccuracyByNameChart } from "@/components/accuracy-by-name-chart";
import { MovingAverageChart } from "@/components/moving-average-chart";
import { formatDate } from "@/lib/format";
import type { DailySeriesPoint, MovingAverage } from "@/lib/domain";
import type { TopicAggregateRow } from "@/lib/db/repository";

export function DisciplineCharts({ average, evolution, topics }: { average: MovingAverage; evolution: DailySeriesPoint[]; topics: TopicAggregateRow[] }) {
  const evolutionData = evolution.map((row) => ({ ...row, label: formatDate(row.data) }));
  const topicData = topics.map((row) => ({ label: row.subtopic ? `${row.topic} / ${row.subtopic}` : row.topic, accuracy: row.attempted > 0 ? row.correct / row.attempted : 0 }));
  return <div className="row g-3"><div className="col-12"><MovingAverageChart average={average} /></div><div className="col-12"><div className="card border-0 shadow-sm"><div className="card-body"><h2 className="h5">Evolução da disciplina</h2><p className="small text-secondary">Taxa acumulada e volume de questões por data.</p><ResponsiveContainer height={260} width="100%"><LineChart data={evolutionData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Line dataKey="attemptedAccumulated" name="Questões acumuladas" stroke="#195da8" /><Line dataKey="accumulatedAccuracy" name="Taxa acumulada" stroke="#10283f" yAxisId="right" /><YAxis domain={[0, 1]} orientation="right" yAxisId="right" /></LineChart></ResponsiveContainer></div></div></div><div className="col-12"><div className="card border-0 shadow-sm"><div className="card-body"><h2 className="h5">Desempenho por matéria</h2><AccuracyByNameChart rows={topicData} /></div></div></div></div>;
}
