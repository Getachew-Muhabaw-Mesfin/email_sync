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
    return this.repo.createJobIfNotExists({
      userId,
      idempotencyKey,
      provider,
      payload,
    });
  }
}
