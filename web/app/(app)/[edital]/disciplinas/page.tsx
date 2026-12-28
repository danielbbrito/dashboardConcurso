import Link from "next/link";

import { requireAuthorizedUser } from "@/lib/authorization";
import { listDisciplines } from "@/lib/db/repository";
import { editalPath } from "@/lib/editais";
import { requireEdital, type EditalParams } from "@/lib/edital-route";

export default async function DisciplinesPage({ params }: { params: EditalParams }) {
  const edital = await requireEdital(params);
  await requireAuthorizedUser();
  const disciplines = await listDisciplines(edital.disciplineIds);
  return <section aria-labelledby="page-title"><div className="mb-4"><p className="mb-2 text-uppercase small fw-semibold text-primary">Catálogo de disciplinas</p><h1 className="h2 mb-2" id="page-title">Disciplinas</h1><p className="mb-0 text-secondary">Abra uma disciplina para ver as matérias do edital, indicar seu nível de estudo em cada uma e acompanhar o desempenho.</p></div><div className="row g-3">{disciplines.map((discipline) => <div className="col-12 col-md-6 col-xl-4" key={discipline.id}><Link className="card border-0 shadow-sm h-100 text-decoration-none" href={editalPath(edital, `/disciplinas/${discipline.id}`)}><div className="card-body"><div className="d-flex justify-content-between gap-2"><h2 className="h5 text-dark">{discipline.name}</h2><span className="badge text-bg-light">{discipline.block}</span></div><p className="text-secondary mb-0">{discipline.examItems} {edital.examUnit} na prova.</p></div></Link></div>)}</div></section>;
}
