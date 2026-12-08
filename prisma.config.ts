import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma CLI (migrate, studio, db) memakai koneksi langsung Neon, bukan pooler.
// Runtime aplikasi memakai DATABASE_URL (pooler) melalui PrismaNeon di src/lib/db.ts.
// process.env dipakai alih-alih env() agar `prisma generate` tetap berjalan tanpa .env.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DIRECT_URL"],
  },
});
