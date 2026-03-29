import express, { Request, Response } from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import { disconnectPrisma, env, ENVIRONMENT } from "./config";
import routes from "./api";
import { logError, logger, logMessage } from "./lib/logger";
import { startWorker, stopWorker } from "./workers/sync.worker";
import { SyncRepository } from "./dal/sync.repository";
const app = express();
const isProd = env.nodeEnv === ENVIRONMENT.PRODUCTION;

app.disable("x-powered-by");
app.use(helmet());
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use(
  cors({
    origin: isProd ? env.frontEndLink : true,
    credentials: true,
  }),
);

app.use(morgan(isProd ? "combined" : "dev"));
app.use((req, res, next) => {
  res.removeHeader("Server");
  res.removeHeader("X-Powered-By");
  res.removeHeader("Via");
  res.removeHeader("Alt-Svc");
  next();
});

/**
 * API Routes
 */
app.get("/api/v1/healthcheck", (req: Request, res: Response) => {
  res.status(200).json({
    status: 200,
    success: true,
    message: "Service running smoothly! 🎉, Have fun ....",
  });
});

app.use("/api/v1", routes);

const PORT = Number(env.port ?? 5000);

app.listen(PORT, async () => {
  logMessage("info", "Server running", { port: PORT ,nodeEnv: env.nodeEnv});

  // 1. Clean up any "zombie" jobs from a previous crash before starting the worker
  const repo = new SyncRepository();
  await repo.resetStalledJobs(15);
  logMessage("info", "-----------Stalled jobs reset complete----------");

  // 2. Start the polling worker
  startWorker();
});

let isShuttingDown = false;

async function shutdown(signal: string, reason?: unknown) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logMessage("warn", `Received ${signal} — shutting down gracefully`, {
    reason: reason instanceof Error ? reason.message : String(reason ?? ""),
  });

  try {
    stopWorker();
    await disconnectPrisma();
    logger.info({ signal }, "Shutdown complete");
    process.exit(0);
  } catch (error) {
    logError(error instanceof Error ? error : new Error(String(error)), {
      signal,
    });
    process.exit(1);
  }
}

process.on("uncaughtException", (error: Error) => {
  logError(error, {
    type: "uncaughtException",
    stack: error.stack,
  });
  void shutdown("uncaughtException", error);
});

process.on("unhandledRejection", (reason: unknown) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  logError(err, {
    type: "unhandledRejection",
    stack: err.stack,
  });
  void shutdown("unhandledRejection", err);
});

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
