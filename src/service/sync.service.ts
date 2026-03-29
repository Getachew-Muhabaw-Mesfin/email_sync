import { SyncRepository } from "@/dal/sync.repository";
import { EMAIL_PROVIDER } from "@prisma/client";

export class SyncService {
  private repo = new SyncRepository();

  async initiateSync(
    userId: string,
    idempotencyKey: string,
    provider: EMAIL_PROVIDER,
    payload: any,
  ) {
    const existing = await this.repo.findByIdempotencyKey(idempotencyKey);
    if (existing) return existing;

    return this.repo.createJob({ userId, idempotencyKey, provider, payload });
  }
}