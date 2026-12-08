import "server-only";
import { hash, verify } from "@node-rs/argon2";

import { OPSI_ARGON2 } from "./argon2-options";

/** Hash kata sandi Argon2id untuk Better Auth (SDD 7.16). */
export function hashKataSandi(kataSandi: string): Promise<string> {
  return hash(kataSandi, OPSI_ARGON2);
}

export async function verifikasiKataSandi({ hash: hashTersimpan, password }: { hash: string; password: string }) {
  try {
    return await verify(hashTersimpan, password);
  } catch {
    // Hash rusak atau bukan format Argon2: perlakukan sebagai kata sandi salah.
    return false;
  }
}
