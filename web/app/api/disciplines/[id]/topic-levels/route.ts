import { apiError, apiServerError, apiSuccess } from "@/lib/api";
import { resolveAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { invalidateUserTag, CACHE_TAGS } from "@/lib/cache-tags";
import { getDiscipline } from "@/lib/db/repository";
import { type DisciplineId } from "@/lib/domain";
import { saveTopicLevel } from "@/lib/recording-services";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authorization = await resolveAuthorizedUser();
    if (authorization.status === "unauthenticated") return apiError("UNAUTHENTICATED", "É necessário entrar para continuar.", 401);
    if (authorization.status === "unauthorized") return apiError("UNAUTHORIZED", "Esta conta não está autorizada.", 403);
    const id = Number((await params).id);
    if (!Number.isInteger(id) || !await getDiscipline(id as DisciplineId)) return apiError("NOT_FOUND", "Disciplina não encontrada.", 404);
    const result = await saveTopicLevel(authorization.user, id as DisciplineId, await request.json() as unknown);
    if (!result.success) return apiError(result.error.error.code, result.error.error.message, 422, result.error.error.fields);
    invalidateUserTag(CACHE_TAGS.disciplineAnalytics, await ensureApplicationUser(authorization.user));
    return apiSuccess(result.data);
  } catch (error) {
    return apiServerError(error);
  }
}
