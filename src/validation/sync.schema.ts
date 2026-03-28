import { z } from "zod";

export const TriggerSyncSchema = z.object({
  body: z.object({
    userId: z.uuid({ message: "Invalid User ID format" }),
    provider: z.enum(["GMAIL", "OUTLOOK"]),
    options: z
      .object({
        fullSync: z.boolean().optional().default(false),
        daysToLookBack: z.number().min(1).max(90).optional().default(7),
      })
      .optional(),
  }),
  headers: z
    .object({
      "x-idempotency-key": z.string().min(1, "Idempotency key is required"),
    })
    
});

export type TriggerSyncInput = z.infer<typeof TriggerSyncSchema>["body"];
export type TriggerSyncHeaders = z.infer<typeof TriggerSyncSchema>["headers"];