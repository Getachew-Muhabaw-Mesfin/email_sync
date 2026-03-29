import { SyncRepository } from "@/dal/sync.repository";
import { JobStatus } from "@prisma/client";

const repo = new SyncRepository();
let pollingInterval: NodeJS.Timeout | null = null;

// Exponential backoff: baseDelaySeconds ^ 2
function getNextRetryDelaySeconds(attempts: number): number {
  return Math.pow(2, attempts); // 2, 4, 8, 16 seconds
}

async function processJob(job: any) {
  console.log(`Processing job ${job.id} for user ${job.userId}`);

  // MOCK SYNC LOGIC – replace with real email sync
  if (Math.random() > 0.7) throw new Error("Connection Timeout");

  // Simulate async work
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

export const startWorker = () => {
  if (pollingInterval) return;

  pollingInterval = setInterval(async () => {
    try {
      const job = await repo.claimAvailableJob();
      if (!job) return;

      try {
        await processJob(job);
        await repo.updateJobStatus(job.id, { status: JobStatus.COMPLETED });
      } catch (error: any) {
        const isRetryable = job.attempts < job.maxAttempts;
        const nextDelaySeconds = getNextRetryDelaySeconds(job.attempts);
        const nextRun = new Date(Date.now() + nextDelaySeconds * 1000);

        await repo.updateJobStatus(job.id, {
          status: isRetryable ? JobStatus.PENDING : JobStatus.FAILED,
          nextRunAt: nextRun,
          lastError: error.message,
        });
      }
    } catch (err) {
      console.error("Worker error:", err);
    }
  }, 5000); 

  console.log("Worker started (polling every 5s)");
};

export const stopWorker = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
    console.log("Worker stopped");
  }
};
