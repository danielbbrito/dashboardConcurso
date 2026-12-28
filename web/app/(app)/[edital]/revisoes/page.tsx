import { StudiedTopicForm } from "@/components/studied-topic-form";
import { StudiedTopicHistory } from "@/components/studied-topic-history";
import { ReviewWeekNav } from "@/components/review-week-nav";
import { EmptyState } from "@/components/query-states";
import { requireAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { listDisciplines, listStudiedTopics } from "@/lib/db/repository";
import { todayDateOnly, isDateOnly } from "@/lib/domain";
import { getServerEnv } from "@/lib/env";
import { catalogForDisciplines } from "@/lib/catalog";
import { clampToEdital } from "@/lib/editais";
import { requireEdital, type EditalParams } from "@/lib/edital-route";
import { getReviewAgenda } from "@/lib/review-analytics";
import { startOfReviewWeek } from "@/lib/reviews";

export default function ReviewsPage({ params, searchParams }: { params: EditalParams; searchParams: Promise<Record<string, string | string[] | undefined>> }) { return <ReviewsContent params={params} searchParams={searchParams} />; }

async function ReviewsContent({ params, searchParams }: { params: EditalParams; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const edital = await requireEdital(params);
  const user = await requireAuthorizedUser(); const userId = await ensureApplicationUser(user); const env = getServerEnv(); const today = todayDateOnly(env.timezone); const maxDate = clampToEdital(edital, today); const query = await searchParams; const rawWeek = typeof query.week === "string" && isDateOnly(query.week) ? query.week : today; const week = startOfReviewWeek(clampToEdital(edital, rawWeek)); const catalog = catalogForDisciplines(edital.disciplineIds);
  const [disciplines, history, agenda] = await Promise.all([listDisciplines(edital.disciplineIds), listStudiedTopics(userId, { from: edital.from, to: edital.to }), getReviewAgenda(userId, week, edital)]);
  const historyKey = `${history.pageInfo.total}:${history.items.map((item) => item.id).join(",")}`;
  return <section aria-labelledby="page-title" className="keep-recording-form-visible"><div className="mb-4"><p className="mb-2 text-uppercase small fw-semibold text-primary">Agenda de revisão</p><h1 className="h2 mb-2" id="page-title">Revisões</h1><p className="mb-0 text-secondary">Uma matéria estudada entre domingo e sábado aparece na revisão do sábado.</p></div><div className="card border-0 shadow-sm mb-4"><div className="card-body"><StudiedTopicForm catalog={catalog} disciplines={disciplines} historyKey={historyKey} maxDate={maxDate} minDate={edital.from} /></div></div><section aria-labelledby="agenda-title" className="card border-0 shadow-sm mb-4"><div className="card-body"><h2 className="h5" id="agenda-title">Agenda semanal</h2><ReviewWeekNav edital={edital} week={agenda.week} />{agenda.items.length === 0 ? <EmptyState description="Registre uma matéria para preencher o sábado desta semana." title="Nenhuma revisão agendada" /> : <div className="list-group">{agenda.items.map((item) => <div className="list-group-item" key={item.id}><strong>{item.topic}</strong><span className="d-block small text-secondary">{item.disciplineName ?? "Disciplina"} · estudada em {item.studyDate}</span>{item.comment ? <span className="study-comment d-block small mt-1">{item.comment}</span> : null}</div>)}</div>}</div></section><StudiedTopicHistory catalog={catalog} disciplines={disciplines} edital={edital} maxDate={maxDate} result={history} /></section>;
}
