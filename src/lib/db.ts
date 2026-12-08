import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

// Node.js 22+ menyediakan WebSocket bawaan, sehingga driver Neon tidak memerlukan paket `ws`.
function buatPrismaClient(): PrismaClient {
  const adapter = new PrismaNeon({ connectionString: env().DATABASE_URL });
  return new PrismaClient({ adapter });
}

// Disimpan di globalThis agar hot reload saat pengembangan tidak membuka koneksi baru berulang kali.
const globalPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalPrisma.prisma ?? buatPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalPrisma.prisma = prisma;
}
