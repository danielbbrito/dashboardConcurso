import { apiError, apiServerError, apiSuccess } from "@/lib/api";
import { resolveAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { listQuestionMetricRows } from "@/lib/db/repository";
import { compareAccumulated, isDateOnly, type DisciplineId } from "@/lib/domain";
import { clampQuestionDate, EDITAIS, isEditalSlug, questionDisciplines } from "@/lib/editais";

export async function GET(request: Request) {
  try {
    const authorization = await resolveAuthorizedUser();
    if (authorization.status === "unauthenticated") return apiError("UNAUTHENTICATED", "É necessário entrar para continuar.", 401);
    if (authorization.status === "unauthorized") return apiError("UNAUTHORIZED", "Esta conta não está autorizada.", 403);
    const url = new URL(request.url);
    const slug = url.searchParams.get("edital");
    if (!isEditalSlug(slug)) return apiError("VALIDATION_ERROR", "Informe o edital.", 400, { edital: "Edital inválido." });
    const edital = EDITAIS[slug];
    const requestedFrom = url.searchParams.get("from");
    const requestedTo = url.searchParams.get("to");
    if (!isDateOnly(requestedFrom) || !isDateOnly(requestedTo)) return apiError("VALIDATION_ERROR", "Informe duas datas válidas.", 400, { from: "Data inválida.", to: "Data inválida." });
    const from = clampQuestionDate(edital, requestedFrom);
    const to = clampQuestionDate(edital, requestedTo);
    if (from >= to) return apiError("VALIDATION_ERROR", "A data A deve ser anterior à data B.", 400, { to: "Escolha uma data posterior à data A." });
    const disciplineIds = url.searchParams.get("disciplines")?.split(",").map(Number).filter((id) => Number.isInteger(id) && id > 0) as DisciplineId[] | undefined;
    const userId = await ensureApplicationUser(authorization.user);
    const rows = await listQuestionMetricRows(userId, { to, disciplineIds: questionDisciplines(edital, disciplineIds) });
    return apiSuccess(compareAccumulated(rows, from, to));
  } catch (error) {
    return apiServerError(error);
  }
}
