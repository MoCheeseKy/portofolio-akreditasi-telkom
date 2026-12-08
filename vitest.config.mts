import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` melempar galat di luar React Server Components; di tes diganti modul kosong.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "prisma/**/*.test.ts"],
    // KNF-16: cakupan uji unit modul aturan bisnis perhitungan minimal 90%. Dijalankan dengan `npm run test:cakupan`.
    coverage: {
      provider: "v8",
      include: ["src/lib/calculations/**/*.ts"],
      exclude: ["src/lib/calculations/**/*.test.ts"],
      reporter: ["text", "html"],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
});
