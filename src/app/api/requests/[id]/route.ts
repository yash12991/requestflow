import { connection } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/guard";
import { getRequest } from "@/services/request.service";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    return successResponse(
      await getRequest(await requireAuth(), (await params).id),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
