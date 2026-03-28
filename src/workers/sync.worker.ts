import { SyncRepository } from "@/dal/sync.repository";
import { JobStatus } from "@prisma/client";

const repo = new SyncRepository();

export const startWorker = () => {
  // Poll every 5 seconds
  setInterval(async () => {
    const job = await repo.claimAvailableJob();
    if (!job) return;

    try {
      console.log(`Processing job ${job.id} for user ${job.userId}`);

      // MOCK SYNC LOGIC
      if (Math.random() > 0.7) throw new Error("Connection Timeout");

      await repo.updateJobStatus(job.id, { status: JobStatus.COMPLETED });
    } catch (error: any) {
      const isRetryable = job.attempts < job.maxAttempts;

      // Exponential Backoff: (attempts^2) * 1 minute
      const backoffMin = Math.pow(job.attempts, 2);
      const nextRun = new Date(Date.now() + backoffMin * 60000);

      await repo.updateJobStatus(job.id, {
        status: isRetryable ? JobStatus.PENDING : JobStatus.FAILED,
        nextRunAt: nextRun,
        lastError: error.message,
      });
    }
  }, 5000);
};
