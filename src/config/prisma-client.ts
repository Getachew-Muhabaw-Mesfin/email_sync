import { PrismaClient } from "@prisma/client";
import { env } from "./env";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * PRISMA CLIENT :
 * Required to interact with the database. 
 * Singleton pattern to ensure that only one instance of the Prisma Client is created throughout the application lifecycle. 
 * This is important for performance and to avoid issues with too many database connections.
 */
let prismaInstance: PrismaClient | null = null;

function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    const adapter = new PrismaPg({
      connectionString: env.databaseUrl,
    });

    prismaInstance = new PrismaClient({
      adapter,
      log: ["error", "warn"],
    });
  }

  return prismaInstance;
}

export const prisma = getPrismaClient();

export async function disconnectPrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}
