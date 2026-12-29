import { QuestionHistory } from "@/components/question-history";
import { QuestionRecordingForm } from "@/components/question-recording-form";
import { requireAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { listDisciplines, listQuestionSessions } from "@/lib/db/repository";
import { todayDateOnly } from "@/lib/domain";
import { getServerEnv } from "@/lib/env";
import { catalogForDisciplines } from "@/lib/catalog";
import { clampToEdital, questionDisciplines } from "@/lib/editais";
import { requireEdital, type EditalParams } from "@/lib/edital-route";

export default function RegisterPage({ params }: { params: EditalParams }) {
  return <RegisterContent params={params} />;
}

async function RegisterContent({ params }: { params: EditalParams }) {
  const edital = await requireEdital(params);
  const user = await requireAuthorizedUser();
  const userId = await ensureApplicationUser(user);
  const [disciplines, history] = await Promise.all([listDisciplines(edital.disciplineIds), listQuestionSessions(userId, { disciplineIds: questionDisciplines(edital) })]);
  const maxDate = clampToEdital(edital, todayDateOnly(getServerEnv().timezone));
  const catalog = catalogForDisciplines(edital.disciplineIds);
  const historyKey = `${history.pageInfo.total}:${history.items.map((item) => item.id).join(",")}`;
  return <section aria-labelledby="page-title" className="keep-recording-form-visible"><div className="mb-4"><p className="mb-2 text-uppercase small fw-semibold text-primary">Registro rápido</p><h1 className="h2 mb-2" id="page-title">Registrar questões</h1><p className="mb-0 text-secondary">Salve uma sessão sem sair da página e acompanhe o histórico abaixo.</p></div><div className="card border-0 shadow-sm mb-4"><div className="card-body"><QuestionRecordingForm catalog={catalog} disciplines={disciplines} historyKey={historyKey} maxDate={maxDate} minDate={edital.from} /></div></div><QuestionHistory catalog={catalog} disciplines={disciplines} edital={edital} maxDate={maxDate} result={history} /></section>;
}
