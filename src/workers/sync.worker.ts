import { SyncRepository } from "@/dal/sync.repository";
import { logMessage } from "@/lib/logger";
// import emailService from "@/service/email.service";
import { JobStatus } from "@prisma/client";

const repo = new SyncRepository();
let pollingInterval: NodeJS.Timeout | null = null;

/*

EXPONENTIAL BACKOFF STRATEGY
- On first failure, retry after 2 seconds
- On second failure, retry after 4 seconds
- On third failure, retry after 8 seconds
- On fourth failure, retry after 16 seconds
- After max attempts, mark job as failed and stop retrying

*/
function getNextRetryDelaySeconds(attempts: number): number {
  return Math.pow(2, attempts); // 2, 4, 8, 16 seconds
}

async function processJob(job: any) {
  logMessage("info", "Processing job", {
    jobId: job.id,
    userId: job.userId,
    attempts: job.attempts,
  });

  /**
   * MOCK FAILURE SCENARIO:
   * Randomly throw an error to simulate transient issues like network failures or API rate limits.
   */
  if (Math.random() > 0.7) throw new Error("Connection Timeout");

  await new Promise((resolve) => setTimeout(resolve, 1000));

  /**
   *
   * REAL IMPLEMENTATION USING GMAIL API :
   * Call the email service to sync emails for the user. The payload can contain additional parameters like folder to sync, date range, etc.
   * The email service should return an object with details about the sync operation, such as total emails synced, any errors encountered, etc.
   *
   */

  // const result = await emailService.syncEmailsForUser(
  //   job.userId,
  //   job.payload || {},
  // );

  // logMessage("info", "Job processed successfully", {
  //   jobId: job.id,
  //   userId: job.userId,
  //   result,
  // });
  // return result;
}

export const startWorker = () => {
  if (pollingInterval) return;

  /**
   * WORKER LOGIC:
   * Every 5 seconds, the worker will:
   * 1. Claim an available job from the database (marking it as "in_progress").
   * 2. If a job is claimed, process it using the `processJob` function.
   *
   */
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

  logMessage("info", "---------Worker started ------------");
};

/**
 * STOP WORKER:
 * Clears the polling interval to stop the worker from claiming new jobs. Any job currently being processed will continue until completion, but no new jobs will be claimed after this function is called.
 */
export const stopWorker = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
    console.log("Worker stopped");
  }
};
