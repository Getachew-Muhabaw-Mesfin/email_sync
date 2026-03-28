import { PrismaClient } from "@prisma/client";
import { env } from "./env";
import { PrismaPg } from "@prisma/adapter-pg";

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
