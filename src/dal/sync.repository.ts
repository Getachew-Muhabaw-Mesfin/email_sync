import { prisma } from "@/config";
import { JobStatus, EMAIL_PROVIDER } from "@prisma/client";

export class SyncRepository {
  async findByIdempotencyKey(key: string) {
    return prisma.syncJob.findUnique({ where: { idempotencyKey: key } });
  }

  async createJob(data: {
    userId: string;
    idempotencyKey: string;
    provider: EMAIL_PROVIDER;
    payload?: any;
  }) {
    return prisma.syncJob.create({ data });
  }

  // ATOMIC LOCK: Find a job and mark it as PROCESSING in one transaction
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

      return tx.syncJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.PROCESSING,
          attempts: { increment: 1 },
        },
      });
    });
  }

  async updateJobStatus(id: string, data: any) {
    return prisma.syncJob.update({ where: { id }, data });
  }
}
