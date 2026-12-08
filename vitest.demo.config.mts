import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

/*
 * Konfigurasi khusus skenario demo (`npm run demo:skenario`). Memakai alias yang sama dengan tes biasa, tetapi
 * hanya menjalankan `prisma/skenario-demo.ts` dan memuat `.env` agar layanan dapat mengakses basis data dan
 * penyimpanan. Skenario ini MENGUBAH data pengembangan secara permanen; jangan jalankan terhadap produksi.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["prisma/skenario-demo.ts"],
    env: loadEnv("", process.cwd(), ""),
    testTimeout: 600_000,
    hookTimeout: 600_000,
  },
});
