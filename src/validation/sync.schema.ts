import { z } from "zod";
import { EMAIL_PROVIDER } from "@prisma/client";

export const TriggerSyncSchema = z.object({
  body: z.object({
    userId: z.string({ message: "Invalid User ID format" }),
    provider: z.enum(EMAIL_PROVIDER),
    options: z
      .object({
        fullSync: z.boolean().optional().default(false),
        daysToLookBack: z.number().min(1).max(90).optional().default(7),
      })
      .optional(),
  }),
  headers: z.object({
    "x-idempotency-key": z.string().min(1, "Idempotency key is required"),
  }),
});
