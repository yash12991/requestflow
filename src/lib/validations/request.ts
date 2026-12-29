import { z } from "zod";
import { RequestCategory, RequestStatus } from "@/generated/prisma/enums";

export const createRequestSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  category: z.enum(RequestCategory).optional(),
});
export const updateStatusSchema = z.strictObject({
  status: z.enum(RequestStatus),
});
export const listQuerySchema = z.strictObject({
  status: z.enum(RequestStatus).optional(),
  category: z.enum(RequestCategory).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type ListQuery = z.infer<typeof listQuerySchema>;
