import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();
export enum ENVIRONMENT {
  DEVELOPMENT = "development",
  PRODUCTION = "production",
  TEST = "test",
}
const NODE_ENV_VALUES = Object.values(ENVIRONMENT) as [
  ENVIRONMENT,
  ...ENVIRONMENT[],
];
const envSchema = z.object({
  PORT: z
    .string()
    .default("5000")
    .transform((val) => parseInt(val, 10)),

  NODE_ENV: z.enum(NODE_ENV_VALUES).default(ENVIRONMENT.DEVELOPMENT),
  DATABASE_URL: z.string().min(1, "Database url is required"),
  // SHADOW_DATABASE_URL: z.string().min(1, "Shadow database url is required"),
  FRONTED_URL: z.string().optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment variables:");
  process.exit(1);
}

export const env = {
  port: parsedEnv.data.PORT,
  nodeEnv: parsedEnv.data.NODE_ENV,
  databaseUrl: parsedEnv.data.DATABASE_URL,
  // shadowDatabaseUrl: parsedEnv.data.SHADOW_DATABASE_URL,
  frontEndLink: parsedEnv.data.FRONTED_URL,
};
