"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Text, Tooltip, XAxis, YAxis, type YAxisTickContentProps } from "recharts";

import { formatPercent } from "@/lib/format";

const LABEL_LINES = 3;
const ROW = 58;
const X_AXIS = 30;
// Recharts measures the label with this style, and ignores a size without a unit.
const LABEL_STYLE = { fontSize: "12px" };

function NameTick({ payload, textAnchor, verticalAnchor, width, x, y }: YAxisTickContentProps) {
  return <Text fill="#5c6670" lineHeight="1.2em" maxLines={LABEL_LINES} style={LABEL_STYLE} textAnchor={textAnchor} verticalAnchor={verticalAnchor} width={Number(width) - 12} x={x} y={y}>{payload.value}</Text>;
}

/** The names come from the edital and can be long: each row has room for three lines, and the tooltip shows the whole name. */
export function AccuracyByNameChart({ rows }: { rows: { label: string; accuracy: number | null }[] }) {
  return (
    <ResponsiveContainer height={Math.max(240, rows.length * ROW + X_AXIS)} width="100%">
      <BarChart data={rows} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis domain={[0, 1]} height={X_AXIS} tickFormatter={(value) => `${Math.round(value * 100)}%`} type="number" />
        <YAxis dataKey="label" interval={0} tick={NameTick} type="category" width={190} />
        <Tooltip contentStyle={{ maxWidth: "18rem", whiteSpace: "normal" }} formatter={(value) => formatPercent(Number(value))} />
        <Bar dataKey="accuracy" fill="#195da8" maxBarSize={28} name="Acurácia" />
      </BarChart>
    </ResponsiveContainer>
  );
}
