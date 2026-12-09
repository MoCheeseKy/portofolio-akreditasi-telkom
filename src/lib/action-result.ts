/** Bentuk hasil setiap Server Action (SDD 10.1). */
export type HasilAksi<T = null> =
  | { ok: true; data: T }
  | { ok: false; kode: string; pesan: string; rincian?: Record<string, string[]> };

export const berhasil = <T>(data: T): HasilAksi<T> => ({ ok: true, data });

export const gagal = (kode: string, pesan: string, rincian?: Record<string, string[]>): HasilAksi<never> => ({
  ok: false,
  kode,
  pesan,
  rincian,
});
