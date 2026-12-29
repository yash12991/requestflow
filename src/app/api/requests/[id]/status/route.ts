import { errorResponse, successResponse } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/guard";
import { requireSameOrigin } from "@/lib/auth/csrf";
import { parseJsonBody } from "@/lib/request";
import { updateStatusSchema } from "@/lib/validations/request";
import { transitionRequest } from "@/services/request.service";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireSameOrigin(request);
    const user = await requireAuth();
    const { status } = updateStatusSchema.parse(await parseJsonBody(request));
    return successResponse(
      await transitionRequest(user, (await params).id, status),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
