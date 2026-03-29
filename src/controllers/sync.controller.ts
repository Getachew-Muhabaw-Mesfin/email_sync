import { Request, Response } from "express";
import { SyncService } from "@/service/sync.service";
const syncService = new SyncService();

export const triggerSync = async (req: Request, res: Response) => {
  try {
    const { userId, provider, options } = req.body;
    const idempotencyKey = req.headers["x-idempotency-key"] as string;

    const job = await syncService.initiateSync(
      userId,
      idempotencyKey,
      provider,
      options,
    );
    return res.status(202).json(job);
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
