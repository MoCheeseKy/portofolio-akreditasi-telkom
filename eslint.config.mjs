import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Prisma Client hasil `prisma generate`.
    "src/generated/**",
    // Laporan HTML `npm run test:coverage`.
    "coverage/**",
  ]),
  {
    files: ["src/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "next/*", "@aws-sdk/*"],
              message: "src/lib harus tetap isomorfik dan aman dipakai di klien; taruh kode server di src/server/.",
            },
          ],
          paths: [
            {
              name: "server-only",
              message: "src/lib harus tetap aman dipakai di klien; taruh modul server-only di src/server/.",
            },
            {
              name: "@prisma/adapter-neon",
              message: "Koneksi basis data berada di src/server/infra/db.ts.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
