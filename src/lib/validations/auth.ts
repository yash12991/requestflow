import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email()),

  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (password) =>
        new TextEncoder().encode(password).length <= 72,
      "Password exceeds the maximum allowed length"
    ),
}).strict();

export type LoginInput = z.infer<typeof loginSchema>;