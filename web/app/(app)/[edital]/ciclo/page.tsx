import { StudyCycleEditor } from "@/components/study-cycle-editor";
import { requireAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { getInitializedCycle } from "@/lib/cycle-service";
import { requireEdital, type EditalParams } from "@/lib/edital-route";

export default function StudyCyclePage({ params }: { params: EditalParams }) { return <StudyCycleContent params={params} />; }

async function StudyCycleContent({ params }: { params: EditalParams }) {
  const edital = await requireEdital(params);
  const user = await requireAuthorizedUser(); const cycle = await getInitializedCycle(await ensureApplicationUser(user), edital);
  return <section aria-labelledby="page-title"><div className="mb-4"><p className="mb-2 text-uppercase small fw-semibold text-primary">Planejamento</p><h1 className="h2 mb-2" id="page-title">Ciclo de estudos</h1><p className="mb-0 text-secondary">Organize a ordem e as horas de cada disciplina.</p></div><div className="card border-0 shadow-sm"><div className="card-body"><StudyCycleEditor edital={edital} initialItems={cycle.items} /></div></div></section>;
}
