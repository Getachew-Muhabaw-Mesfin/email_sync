import { prisma } from "@/config";
import { JobStatus, EMAIL_PROVIDER } from "@prisma/client";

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
}
