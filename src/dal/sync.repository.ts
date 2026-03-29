import { prisma } from "@/config";
import { JobStatus, EMAIL_PROVIDER } from "@prisma/client";

/**
 * SYNC REPOSITORY (DATA ACCESS LAYER):
 * Upon receiving a request to initiate a sync, the service calls the repository to create a new sync job in the database.
 * The repository checks if a job with the same idempotency key already exists for the user.
 * If it does, it returns the existing job instead of creating a new one.
 * This ensures that multiple requests with the same idempotency key do not result in duplicate jobs.
 */
export class SyncRepository {
  async createJobIfNotExists(data: {
    userId: string;
    idempotencyKey: string;
    provider: EMAIL_PROVIDER;
    payload?: any;
  }) {
    return prisma.syncJob.upsert({
      where: { idempotencyKey: data.idempotencyKey },
      update: {},
      create: {
        userId: data.userId,
        idempotencyKey: data.idempotencyKey,
        provider: data.provider,
        payload: data.payload || {},
        status: JobStatus.PENDING,
        attempts: 0,
        maxAttempts: 3,
        nextRunAt: new Date(),
      },
    });
  }

  async claimAvailableJob() {
    return prisma.$transaction(async (tx) => {
      const job = await tx.syncJob.findFirst({
        where: {
          status: JobStatus.PENDING,
          nextRunAt: { lte: new Date() },
        },
        orderBy: { createdAt: "asc" },
      });

      if (!job) return null;

      const updated = await tx.syncJob.updateMany({
        where: {
          id: job.id,
          status: JobStatus.PENDING,
          nextRunAt: { lte: new Date() },
        },
        data: {
          status: JobStatus.PROCESSING,
          attempts: { increment: 1 },
        },
      });

      if (updated.count === 0) return null;

      return tx.syncJob.findUnique({ where: { id: job.id } });
    });
  }

  async updateJobStatus(id: string, data: any) {
    return prisma.syncJob.update({ where: { id }, data });
  }
  
  /**
   * EDGE CASE HANDLING: "Zombie" Jobs
   * If the worker crashes mid-processing, jobs get stuck in PROCESSING state.
   * This method would be called by a cron job (e.g., once an hour) to sweep
   * and reset jobs that have been processing for suspiciously long (>15 mins).
   */
  async resetStalledJobs(timeoutMinutes: number = 15) {
    const timeoutDate = new Date(Date.now() - timeoutMinutes * 60 * 1000);
    return prisma.syncJob.updateMany({
      where: {
        status: JobStatus.PROCESSING,
        updatedAt: { lte: timeoutDate },
      },
      data: {
        status: JobStatus.PENDING,
      },
    });
  }
}
