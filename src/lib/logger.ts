import fs from "fs";
import path from "path";
import pino, { Logger, Level } from "pino";
import pretty from "pino-pretty";

export type LogContext = Record<string, unknown>;

const DEFAULT_LEVEL = "info" as Level;

function ensureLogsDir(dir = "logs") {
  const full = path.join(process.cwd(), dir);
  if (!fs.existsSync(full)) {
    fs.mkdirSync(full, { recursive: true });
  }
  return full;
}

// Build log file path
function buildLogFilePath() {
  const logsDir = ensureLogsDir("logs");
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return path.join(logsDir, `log-${yyyy}-${mm}-${dd}.log`);
}

const filePath = buildLogFilePath();

const streams = [
  {
    level: DEFAULT_LEVEL,
    stream: pretty({
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
      messageFormat: "{msg}",
      levelFirst: true,
    }),
  },
  {
    level: DEFAULT_LEVEL,
    stream: pino.destination({
      dest: filePath,
      sync: true,
    }),
  },
];

// Create Pino logger
export const logger: Logger = pino(
  {
    level: DEFAULT_LEVEL,
    formatters: {
      level: (label) => {
        return { level: label };
      },
    },
  },
  pino.multistream(streams),
);

/**
 * Log a message with context and level
 */
export function logMessage(level: Level, msg: string, context?: LogContext) {
  if (context && Object.keys(context).length > 0) {
    logger[level]({ ...context, msg });
  } else {
    logger[level]({ msg });
  }
}

/**
 * Log an error with optional context
 */
export function logError(err: Error, context?: LogContext) {
  logger.error({ ...context, err, stack: err.stack });
}

/**
 * Flexible logging for any input
 */
export function logAny(
  input: unknown,
  level: Level = "info",
  context?: LogContext,
) {
  if (input instanceof Error) {
    logError(input, context);
  } else {
    const msg =
      typeof input === "object" ? JSON.stringify(input) : String(input);
    if (context && Object.keys(context).length > 0) {
      logger[level]({ ...context, msg });
    } else {
      logger[level]({ msg });
    }
  }
}
