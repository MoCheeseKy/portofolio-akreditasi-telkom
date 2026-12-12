/**
 * Jenis peran aktif (SDD 9.1). Peran tidak disimpan sebagai kolom pengguna, melainkan diturunkan
 * dari tabel penugasan; ADMIN dan ADMIN_FAKULTAS sama-sama menjadi peran Admin dengan lingkup
 * berbeda. Berkas ini hanya berisi tipe, label, dan fungsi murni sehingga aman dipakai di klien.
 */
export const JENIS_PERAN = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"] as const;

export type JenisPeran = (typeof JENIS_PERAN)[number];

export const LABEL_PERAN: Record<JenisPeran, string> = {
  ADMIN: "Admin",
  PENJAMIN_MUTU: "Penjamin Mutu",
  KAPRODI: "Kaprodi",
  KOORDINATOR: "Koordinator Mata Kuliah",
  DOSEN: "Dosen Pengampu",
};

/** Nama cookie peran aktif (SDD 3.2). Nilainya selalu divalidasi ulang di server. */
export const COOKIE_PERAN_AKTIF = "peran_aktif";

/**
 * Lingkup satu peran (SDD 9.1). `fakultasId` kosong berarti seluruh data. Dosen pengampu
 * berlingkup satu periode; kelas yang boleh diakses adalah kelas yang tercantum di `kelas_dosen`.
 */
export type LingkupPeran =
  | { jenis: "ADMIN"; fakultasId: number | null }
  | { jenis: "PENJAMIN_MUTU"; fakultasId: number | null }
  | { jenis: "KAPRODI"; prodiId: number }
  | { jenis: "KOORDINATOR"; mataKuliahId: number; periodeId: number }
  | { jenis: "DOSEN"; periodeId: number };

/** Satu pilihan pada pengalih peran (KF-AUT-04). Aman dikirim ke klien. */
export interface PilihanPeran {
  /** Nilai cookie `peran_aktif`, misalnya `KOORDINATOR:mk=42;periode=7`. */
  kunci: string;
  jenis: JenisPeran;
  /** Nama peran, misalnya "Koordinator Mata Kuliah". */
  label: string;
  /** Lingkup yang dapat dibaca, misalnya "Struktur Data (2026/2027 Ganjil)". */
  keterangan: string;
}

/** Kunci peran untuk cookie `peran_aktif` (format SDD 9.2). */
export function kunciPeran(lingkup: LingkupPeran): string {
  switch (lingkup.jenis) {
    case "ADMIN":
    case "PENJAMIN_MUTU":
      return lingkup.fakultasId === null ? lingkup.jenis : `${lingkup.jenis}:fakultas=${lingkup.fakultasId}`;
    case "KAPRODI":
      return `KAPRODI:prodi=${lingkup.prodiId}`;
    case "KOORDINATOR":
      return `KOORDINATOR:mk=${lingkup.mataKuliahId};periode=${lingkup.periodeId}`;
    case "DOSEN":
      return `DOSEN:periode=${lingkup.periodeId}`;
  }
}
