import { apiError, apiServerError, apiSuccess } from "@/lib/api";
import { resolveAuthorizedUser } from "@/lib/authorization";
import { ensureApplicationUser } from "@/lib/application-user";
import { invalidateUserTag, CACHE_TAGS } from "@/lib/cache-tags";
import { completeQueuePosition, getStudyQueue, saveQueueHours, saveQueueOrder } from "@/lib/queue-service";

export async function PUT(request: Request) {
  try {
    const authorization = await resolveAuthorizedUser();
    if (authorization.status === "unauthenticated") return apiError("UNAUTHENTICATED", "É necessário entrar para continuar.", 401);
    if (authorization.status === "unauthorized") return apiError("UNAUTHORIZED", "Esta conta não está autorizada.", 403);
    const body = await request.json() as { order?: unknown; hours?: unknown; completed?: unknown };
    const userId = await ensureApplicationUser(authorization.user);
    if (body.completed !== undefined) {
      if (!await completeQueuePosition(userId, body.completed)) return apiError("CONFLICT", "A fila já avançou em outra aba. Recarregue a página.", 409);
    } else if (body.order !== undefined) {
      if (!await saveQueueOrder(userId, body.order)) return apiError("VALIDATION_ERROR", "A ordem precisa ter todas as posições da fila, sem repetir.", 422);
    } else if (!await saveQueueHours(userId, body.hours)) {
      return apiError("VALIDATION_ERROR", "Informe horas maiores que 0 e de no máximo 60, com até duas casas decimais.", 422);
    }
    invalidateUserTag(CACHE_TAGS.cycle, userId);
    return apiSuccess(await getStudyQueue(userId));
  } catch (error) { return apiServerError(error); }
}
