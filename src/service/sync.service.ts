import { SyncRepository } from "@/dal/sync.repository";
import { EMAIL_PROVIDER } from "@prisma/client";

/**
 * SYNC SERVICE:
 * This service acts as an intermediary between the API layer and the data access layer (repository).
 */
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
