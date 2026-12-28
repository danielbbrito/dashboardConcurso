import { StudyCycleEditor } from "@/components/study-cycle-editor";
import { StudyQueueEditor } from "@/components/study-queue-editor";
import { requireAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { getInitializedCycle } from "@/lib/cycle-service";
import { requireEdital, type EditalParams } from "@/lib/edital-route";
import { getStudyQueue } from "@/lib/queue-service";

export default function StudyCyclePage({ params }: { params: EditalParams }) { return <StudyCycleContent params={params} />; }

async function StudyCycleContent({ params }: { params: EditalParams }) {
  const edital = await requireEdital(params);
  const userId = await ensureApplicationUser(await requireAuthorizedUser());
  const editor = edital.slug === "pos-edital"
    ? <StudyQueueEditor initialPositions={await getStudyQueue(userId)} />
    : <StudyCycleEditor edital={edital} initialItems={(await getInitializedCycle(userId, edital)).items} />;
  return <section aria-labelledby="page-title"><div className="mb-4"><p className="mb-2 text-uppercase small fw-semibold text-primary">Planejamento</p><h1 className="h2 mb-2" id="page-title">Ciclo de estudos</h1><p className="mb-0 text-secondary">Organize a ordem e as horas de cada disciplina.</p></div><div className="card border-0 shadow-sm"><div className="card-body">{editor}</div></div></section>;
}
