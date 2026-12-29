"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type DotItemDotProps } from "recharts";

import { MIN_WINDOW_QUESTIONS, type MovingAverage, type MovingAveragePoint } from "@/lib/domain";
import { formatDate, formatNumber, formatPercent } from "@/lib/format";

const COLOR = "#195da8";
const GRID = "#e6e6e6";
const AXIS_TEXT = { fill: "#5c6670", fontSize: 12 };

function PointTooltip({ active, payload }: { active?: boolean; payload?: ReadonlyArray<{ payload?: MovingAveragePoint }> }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="bg-white border rounded shadow-sm p-2 small">
      <strong className="d-block">{point.accuracy === null ? "Poucas questões" : `Média móvel: ${formatPercent(point.accuracy)}`}</strong>
      <span className="d-block">{formatDate(point.windowStart)} a {formatDate(point.data)}: {formatNumber(point.attempted)} questões</span>
      <span className="d-block text-secondary">{point.dayAttempted > 0 ? `Só no dia: ${formatNumber(point.dayAttempted)} questões, ${formatPercent(point.dayAccuracy)}` : "Sem questões neste dia"}</span>
    </div>
  );
}

function summaryOf({ latest, previous, windowDays }: MovingAverage): string {
  if (!latest || latest.accuracy === null) return `A média aparece a partir de ${MIN_WINDOW_QUESTIONS} questões em ${windowDays} dias.`;
  const current = `${formatPercent(latest.accuracy)} de acerto nos ${windowDays} dias até ${formatDate(latest.data)}`;
  if (!previous || previous.accuracy === null) return `${current}.`;
  const points = Math.round((latest.accuracy - previous.accuracy) * 1000) / 10;
  if (points === 0) return `${current}, igual aos ${windowDays} dias anteriores.`;
  return `${current}: ${formatNumber(Math.abs(points), 1)} p.p. ${points > 0 ? "acima" : "abaixo"} dos ${windowDays} dias anteriores.`;
}

export function MovingAverageChart({ average }: { average: MovingAverage }) {
  const { points, windowDays } = average;
  const values = points.flatMap(({ accuracy }) => accuracy === null ? [] : [accuracy]);
  // The changes that matter are of a few points, so the scale fits the data instead of starting at zero.
  const lowest = Math.max(0, Math.floor(Math.min(...values) * 10 - 0.5) * 10);
  const highest = Math.min(100, Math.ceil(Math.max(...values) * 10 + 0.5) * 10);
  const step = highest - lowest > 40 ? 20 : highest - lowest > 20 ? 10 : 5;
  const ticks: number[] = [];
  for (let tick = highest; tick >= lowest; tick -= step) ticks.unshift(tick / 100);

  // A line needs two neighboring points: a single one would not show without a dot.
  function IsolatedDot({ cx, cy, index }: DotItemDotProps) {
    const isolated = points[index]?.accuracy != null && points[index - 1]?.accuracy == null && points[index + 1]?.accuracy == null;
    return isolated ? <circle cx={cx} cy={cy} fill={COLOR} key={index} r={5} stroke="#ffffff" strokeWidth={2} /> : <g key={index} />;
  }

  return (
    <article className="card border-0 shadow-sm">
      <div className="card-body">
        <h2 className="h5">Média móvel de acertos ({windowDays} dias)</h2>
        <p className="small text-secondary">{summaryOf(average)}</p>
        {values.length > 0 ? (
          <>
            <ResponsiveContainer height={260} width="100%">
              <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="data" minTickGap={32} stroke={GRID} tick={AXIS_TEXT} tickFormatter={(value) => formatDate(String(value))} tickLine={false} />
                <YAxis axisLine={false} domain={[lowest / 100, highest / 100]} tick={AXIS_TEXT} tickFormatter={(value) => `${Math.round(value * 100)}%`} tickLine={false} ticks={ticks} width={48} />
                <Tooltip content={<PointTooltip />} />
                <Line activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }} dataKey="accuracy" dot={IsolatedDot} isAnimationActive={false} name="Média móvel" stroke={COLOR} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
            <p className="small text-secondary mt-2 mb-2">Cada ponto junta todas as questões dos {windowDays} dias até aquela data, e os dias com mais questões pesam mais.</p>
            <details className="small">
              <summary>Ver dados do gráfico</summary>
              <div className="table-responsive mt-2" style={{ maxHeight: "18rem" }}>
                <table className="table table-sm mb-0">
                  <thead><tr><th scope="col">Data</th><th scope="col">Média móvel</th><th scope="col">Questões na janela</th></tr></thead>
                  <tbody>{points.toReversed().map((point) => <tr key={point.data}><td>{formatDate(point.data)}</td><td>{point.accuracy === null ? "Poucas questões" : formatPercent(point.accuracy)}</td><td>{formatNumber(point.attempted)}</td></tr>)}</tbody>
                </table>
              </div>
            </details>
          </>
        ) : null}
      </div>
    </article>
  );
}
