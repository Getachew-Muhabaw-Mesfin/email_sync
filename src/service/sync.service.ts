import { SyncRepository } from "@/dal/sync.repository";

export class SyncService {
  private repo = new SyncRepository();

  async initiateSync(userId: string, idempotencyKey: string) {
    // 1. Check Idempotency
    const existing = await this.repo.findByIdempotencyKey(idempotencyKey);
    if (existing) return existing;

    // 2. Create Job
    return this.repo.createJob({ userId, idempotencyKey });
  }
}
