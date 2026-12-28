"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type DotItemDotProps } from "recharts";

import type { DateOnly, PhaseWeek } from "@/lib/domain";
import { EDITAIS } from "@/lib/editais";
import { formatDate, formatNumber, formatPercent } from "@/lib/format";

const PHASES = [
  { key: "pre", label: EDITAIS["pre-edital"].title, color: "#c47a1a" },
  { key: "post", label: EDITAIS["pos-edital"].title, color: "#195da8" },
] as const;

const GRID = "#e6e6e6";
const AXIS_TEXT = { fill: "#5c6670", fontSize: 12 };

type Point = { weekStart: DateOnly; week: PhaseWeek; preAccuracy: number | null; postAccuracy: number | null; preAttempted: number | null; postAttempted: number | null };

function WeekTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: Point }> }) {
  const week = payload?.[0]?.payload?.week;
  if (!active || !week) return null;
  return (
    <div className="bg-white border rounded shadow-sm p-2 small">
      <strong className="d-block">Semana de {formatDate(week.weekStart)}</strong>
      <span className="d-block">{PHASES.find(({ key }) => key === week.phase)?.label}</span>
      <span className="d-block">Questões: {formatNumber(week.attempted)}</span>
      {week.attempted > 0 ? <><span className="d-block">Taxa de acerto: {formatPercent(week.accuracy)}</span><span className="d-block">Taxa sem chute: {formatPercent(week.safeAccuracy)}</span></> : null}
    </div>
  );
}

export default function IntegratedWeeklyCharts({ cutoff, weeks }: { cutoff: DateOnly; weeks: PhaseWeek[] }) {
  const data: Point[] = weeks.map((week) => ({
    weekStart: week.weekStart,
    week,
    preAccuracy: week.phase === "pre" ? week.accuracy : null,
    postAccuracy: week.phase === "post" ? week.accuracy : null,
    preAttempted: week.phase === "pre" ? week.attempted : null,
    postAttempted: week.phase === "post" ? week.attempted : null,
  }));

  // A line needs two neighboring weeks. A week between two empty ones would not show without a dot.
  function dotFor(key: "preAccuracy" | "postAccuracy", color: string) {
    return function IsolatedDot({ cx, cy, index }: DotItemDotProps) {
      const isolated = data[index]?.[key] != null && data[index - 1]?.[key] == null && data[index + 1]?.[key] == null;
      return isolated ? <circle cx={cx} cy={cy} fill={color} key={index} r={5} stroke="#ffffff" strokeWidth={2} /> : <g key={index} />;
    };
  }

  const shared = { data, margin: { top: 24, right: 8, bottom: 0, left: 0 }, syncId: "integrated-weeks" };
  const xAxis = <XAxis dataKey="weekStart" minTickGap={24} scale="band" stroke={GRID} tick={AXIS_TEXT} tickFormatter={(value) => formatDate(String(value))} tickLine={false} />;
  const grid = <CartesianGrid stroke={GRID} vertical={false} />;

  return (
    <>
      <div className="d-flex flex-wrap gap-3 small mb-3">
        {PHASES.map(({ color, key, label }) => <span className="d-inline-flex align-items-center gap-2" key={key}><span className="app-phase-key" style={{ background: color }} />{label}</span>)}
      </div>
      <h3 className="h6 mb-0">Taxa de acerto</h3>
      <ResponsiveContainer height={240} width="100%">
        <ComposedChart {...shared}>
          {grid}{xAxis}
          <YAxis axisLine={false} domain={[0, 1]} tick={AXIS_TEXT} tickFormatter={(value) => `${Math.round(value * 100)}%`} tickLine={false} width={48} />
          <Tooltip content={<WeekTooltip />} />
          <ReferenceLine label={{ value: `Edital de 2026, ${formatDate(cutoff)}`, position: "insideTopRight", fill: AXIS_TEXT.fill, fontSize: 12, dy: -24 }} position="start" stroke={AXIS_TEXT.fill} strokeDasharray="6 4" strokeWidth={1.5} x={cutoff} />
          {PHASES.map(({ color, key, label }) => <Line activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }} dataKey={`${key}Accuracy`} dot={dotFor(`${key}Accuracy`, color)} isAnimationActive={false} key={key} name={label} stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />)}
        </ComposedChart>
      </ResponsiveContainer>
      <h3 className="h6 mb-0 mt-3">Questões</h3>
      <ResponsiveContainer height={200} width="100%">
        <ComposedChart {...shared}>
          {grid}{xAxis}
          <YAxis allowDecimals={false} axisLine={false} tick={AXIS_TEXT} tickFormatter={(value) => formatNumber(value)} tickLine={false} width={48} />
          <Tooltip content={<WeekTooltip />} />
          <ReferenceLine position="start" stroke={AXIS_TEXT.fill} strokeDasharray="6 4" strokeWidth={1.5} x={cutoff} />
          {PHASES.map(({ color, key, label }) => <Bar dataKey={`${key}Attempted`} fill={color} isAnimationActive={false} key={key} maxBarSize={24} name={label} radius={[4, 4, 0, 0]} stackId="questions" />)}
        </ComposedChart>
      </ResponsiveContainer>
    </>
  );
}
