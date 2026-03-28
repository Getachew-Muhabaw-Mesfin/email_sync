import { Request, Response } from "express";
import { SyncService } from "@/service/sync.service";
const syncService = new SyncService();

export const triggerSync = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    const idempotencyKey = req.headers["x-idempotency-key"] as string;

    if (!idempotencyKey) {
      return res.status(400).json({ error: "Idempotency key required" });
    }

    const job = await syncService.initiateSync(userId, idempotencyKey);
    return res.status(202).json(job);
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
