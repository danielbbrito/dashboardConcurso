import { IntegratedWeeklyChartsLoader } from "@/components/integrated-weekly-charts-loader";
import { EmptyState } from "@/components/query-states";
import { ResponsiveDataTable, type DataTableColumn } from "@/components/responsive-data-table";
import { ensureApplicationUser } from "@/lib/application-user";
import { requireAuthorizedUser } from "@/lib/authorization";
import type { Kpis } from "@/lib/domain";
import { formatDate, formatDecimalHours, formatNumber, formatPercent } from "@/lib/format";
import { getIntegratedData, PHASE_CUTOFF } from "@/lib/integrated";

// Without params or search params, Next.js would render this page once, during the build.
export const dynamic = "force-dynamic";

type AreaRow = Awaited<ReturnType<typeof getIntegratedData>>["areas"][number] & { id: string };

function rate(value: number | null): string {
  return value === null ? "–" : formatPercent(value);
}

function difference(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${formatNumber(rounded, 1)} p.p.`;
}

function RateChange({ after, before, delta }: { after: number | null; before: number | null; delta: number | null }) {
  if (before === null && after === null) return "–";
  return <span>{rate(before)} → {rate(after)}{delta === null ? null : <span className="d-block small text-secondary">{difference(delta)}</span>}</span>;
}

const areaColumns: DataTableColumn<AreaRow>[] = [
  { key: "name", label: "Área", render: (row) => row.area === null ? <em>{row.name}</em> : row.name },
  { key: "attempted", label: "Questões", render: (row) => `${formatNumber(row.pre.attempted)} → ${formatNumber(row.post.attempted)}` },
  { key: "accuracy", label: "Taxa de acerto", render: (row) => <RateChange after={row.post.accuracy} before={row.pre.accuracy} delta={row.accuracyDelta} /> },
  { key: "safeAccuracy", label: "Taxa sem chute", render: (row) => <RateChange after={row.post.safeAccuracy} before={row.pre.safeAccuracy} delta={row.safeAccuracyDelta} /> },
];

function PhaseCard({ hours, kpis, title }: { hours: number; kpis: Kpis; title: string }) {
  const lines = [
    ["Acertos", formatNumber(kpis.correct)],
    ["Taxa de acerto", rate(kpis.accuracy)],
    ["Taxa sem chute", rate(kpis.safeAccuracy)],
    ["Horas de estudo", formatDecimalHours(hours)],
  ];
  return (
    <div className="col-12 col-md-4">
      <article className="card border-0 shadow-sm h-100">
        <div className="card-body">
          <h2 className="h6 text-secondary mb-2">{title}</h2>
          <p className="mb-3"><span className="display-6 fw-semibold">{formatNumber(kpis.attempted)}</span> questões</p>
          <dl className="mb-0">
            {lines.map(([label, value]) => <div className="d-flex justify-content-between gap-3 border-top py-2" key={label}><dt className="fw-normal text-secondary">{label}</dt><dd className="fw-semibold mb-0">{value}</dd></div>)}
          </dl>
        </div>
      </article>
    </div>
  );
}

export default async function IntegratedPage() {
  const user = await requireAuthorizedUser();
  const { areas, hours, kpis, weekly } = await getIntegratedData(await ensureApplicationUser(user));
  const weeksWithQuestions = weekly.filter((week) => week.attempted > 0).reverse();

  return (
    <section aria-labelledby="page-title">
      <div className="mb-4">
        <p className="mb-2 text-uppercase small fw-semibold text-primary">Pré e Pós-edital juntos</p>
        <h1 className="h2 mb-2" id="page-title">Visão integrada</h1>
        <p className="mb-0 text-secondary">Compare o antes e o depois de {formatDate(PHASE_CUTOFF)}. Para registrar ou editar, abra um dos dois ambientes.</p>
      </div>

      <div className="row g-3 mb-4">
        <PhaseCard hours={hours.pre} kpis={kpis.pre} title="Pré-edital" />
        <PhaseCard hours={hours.post} kpis={kpis.post} title="Pós-edital" />
        <PhaseCard hours={hours.total} kpis={kpis.total} title="Total" />
      </div>

      {kpis.total.attempted === 0 ? (
        <EmptyState description="Os gráficos aparecem depois da primeira sessão de questões, em qualquer um dos ambientes." title="Nenhuma questão registrada" />
      ) : (
        <>
          <section aria-labelledby="weekly-title" className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <h2 className="h5" id="weekly-title">Evolução semanal</h2>
              <IntegratedWeeklyChartsLoader cutoff={PHASE_CUTOFF} weeks={weekly} />
              <details className="mt-3">
                <summary className="fw-semibold">Ver dados por semana</summary>
                <div className="table-responsive mt-2">
                  <table className="table table-sm mb-0">
                    <thead><tr><th scope="col">Semana de</th><th scope="col">Fase</th><th scope="col">Questões</th><th scope="col">Taxa de acerto</th><th scope="col">Taxa sem chute</th></tr></thead>
                    <tbody>{weeksWithQuestions.map((week) => <tr key={week.weekStart}><td>{formatDate(week.weekStart)}</td><td>{week.phase === "pre" ? "Pré" : "Pós"}</td><td>{formatNumber(week.attempted)}</td><td>{rate(week.accuracy)}</td><td>{rate(week.safeAccuracy)}</td></tr>)}</tbody>
                  </table>
                </div>
              </details>
            </div>
          </section>

          <section aria-labelledby="areas-title" className="card border-0 shadow-sm">
            <div className="card-body">
              <h2 className="h5 mb-1" id="areas-title">Pré × Pós por área</h2>
              <p className="small text-secondary">Cada coluna mostra Pré → Pós, com o histórico de 2024 redistribuído nas áreas de 2026. Prefira comparar a taxa sem chute: em certo ou errado o chute acerta cerca de 50%; com 5 alternativas, cerca de 20%.</p>
              <ResponsiveDataTable ariaLabel="Desempenho antes e depois do edital, por área de 2026" columns={areaColumns} rows={areas.map((row) => ({ ...row, id: String(row.area ?? "fora") }))} />
            </div>
          </section>
        </>
      )}
    </section>
  );
}
