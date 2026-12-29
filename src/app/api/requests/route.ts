import { connection } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/guard";
import { requireSameOrigin } from "@/lib/auth/csrf";
import { parseJsonBody } from "@/lib/request";
import {
  createRequestSchema,
  listQuerySchema,
} from "@/lib/validations/request";
import { createRequest, listRequests } from "@/services/request.service";
export async function GET(request: Request) {
  await connection();
  try {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const query = listQuerySchema.parse(Object.fromEntries(params));
    return successResponse(await listRequests(user, query));
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireAuth();
    const input = createRequestSchema.parse(await parseJsonBody(request));
    return successResponse(await createRequest(user, input), 201);
  } catch (error) {
    return errorResponse(error);
  }
}
