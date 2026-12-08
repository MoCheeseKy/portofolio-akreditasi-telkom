/**
 * Parameter Argon2id (KNF-05) mengikuti rekomendasi OWASP: memori 19 MiB, 2 iterasi,
 * paralelisme 1. Dipisah dari `hash.ts` (server-only) agar seed memakai parameter yang sama.
 */
// `Algorithm` adalah const enum yang tidak bisa diimpor dengan isolatedModules; 2 = Algorithm.Argon2id.
const ARGON2ID = 2;

export const OPSI_ARGON2 = {
  algorithm: ARGON2ID,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;
