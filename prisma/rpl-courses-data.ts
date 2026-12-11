/**
 * Daftar mata kuliah S1 Rekayasa Perangkat Lunak (Kurikulum 2024) untuk seed.
 *
 * Catatan pemetaan ke skema `mata_kuliah` (SDD 5.10):
 * - `sks` menyimpan total SKS (teori + praktikum).
 * - Rentang mata kuliah Agama (`UAKXACB2 - UAKXGCB2`) disimpan dengan kode `UAKXACB2-UAKXGCB2`.
 * - Slot placeholder "MK MBKM I–V / Pilihan I–V" pada Semester 7–8 tidak dimasukkan sebagai baris
 *   mata kuliah; 22 mata kuliah Pilihan/MBKM aktual (`CCK4EBB3`–`CCK4ZBB3`) dimasukkan dengan
 *   `sifat: PILIHAN` dan `semesterKe: 7` (semester paling awal pengambilannya).
 */
import { SifatMk } from "../src/generated/prisma/enums";

export const KODE_PRODI_RPL = "S1-RPL";

export const KURIKULUM_RPL = {
  kode: "RPL-2024",
  nama: "Kurikulum 2024",
  tahunPenerapan: 2024,
} as const;

/**
 * Pemetaan semester ganjil aktif (`2026/2027 Ganjil`) ke nomor angkatan Telkom University
 * (Semester 1 = angkatan 50 → `SE-50-01`..`SE-50-04`, dst.).
 */
export const ANGKATAN_GANJIL_RPL: Readonly<Record<number, number>> = {
  1: 50,
  3: 49,
  5: 48,
  7: 47,
};

/** Daftar kode kelas untuk satu MK S1-RPL pada semester ganjil aktif; kosong untuk MK semester genap. */
export function kodeKelasGanjilRpl(semesterKe: number, sifat: SifatMk): string[] {
  const angkatan = ANGKATAN_GANJIL_RPL[semesterKe];
  if (angkatan === undefined) return [];
  // MK Wajib dibuka untuk seluruh 4 kelas paralel; MK Pilihan/MBKM dibuka 1 kelas paralel awal.
  const jumlahKelas = sifat === SifatMk.WAJIB ? 4 : 1;
  return Array.from({ length: jumlahKelas }, (_, i) => `SE-${angkatan}-${String(i + 1).padStart(2, "0")}`);
}

export interface DataMataKuliahRpl {
  kode: string;
  nama: string;
  sks: number;
  semesterKe: number;
  sifat: SifatMk;
}

export const MATA_KULIAH_RPL: readonly DataMataKuliahRpl[] = [
  // Semester 1 (7 MK Wajib, 19 SKS)
  { kode: "UAKXACB2-UAKXGCB2", nama: "Agama", sks: 2, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1ADB2", nama: "Pembentukan Karakter", sks: 2, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1BAB3", nama: "Kalkulus", sks: 3, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1CAB3", nama: "Logika Matematika", sks: 3, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1DAB4", nama: "Algoritma Pemrograman", sks: 4, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1EAB3", nama: "Manajemen Proses Bisnis", sks: 3, semesterKe: 1, sifat: SifatMk.WAJIB },
  { kode: "CCK1FAB2", nama: "Pengantar Rekayasa Perangkat Lunak", sks: 2, semesterKe: 1, sifat: SifatMk.WAJIB },

  // Semester 2 (7 MK Wajib, 19 SKS)
  { kode: "UCKXADB2", nama: "Bahasa Inggris", sks: 2, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1GAB2", nama: "Statistika", sks: 2, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1HAB3", nama: "Matematika Diskrit", sks: 3, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1IAB3", nama: "Dasar Pemrograman Berorientasi Objek", sks: 3, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1JAB3", nama: "Organisasi dan Arsitektur Komputer", sks: 3, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1KAB3", nama: "Rekayasa Kebutuhan Perangkat Lunak", sks: 3, semesterKe: 2, sifat: SifatMk.WAJIB },
  { kode: "CCK1LAB3", nama: "Design Thinking", sks: 3, semesterKe: 2, sifat: SifatMk.WAJIB },

  // Semester 3 (7 MK Wajib, 20 SKS)
  { kode: "CCK2AAB4", nama: "Struktur Data", sks: 4, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "CCK2BAB2", nama: "Analisis Kompleksitas Algoritma", sks: 2, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "CCK2CAB3", nama: "Pemodelan Perangkat Lunak", sks: 3, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "CCK2DAB3", nama: "Proses Perangkat Lunak", sks: 3, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "CCK2EAB2", nama: "Keprofesian Rekayasa Perangkat Lunak", sks: 2, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "CCK2FAB4", nama: "Arsitektur dan Desain Perangkat Lunak", sks: 4, semesterKe: 3, sifat: SifatMk.WAJIB },
  { kode: "UBKXBCB2", nama: "Pancasila", sks: 2, semesterKe: 3, sifat: SifatMk.WAJIB },

  // Semester 4 (6 MK Wajib, 19 SKS)
  { kode: "CCK2GAB3", nama: "Interaksi Manusia Komputer", sks: 3, semesterKe: 4, sifat: SifatMk.WAJIB },
  { kode: "CCK2HAB4", nama: "Basis Data", sks: 4, semesterKe: 4, sifat: SifatMk.WAJIB },
  { kode: "CCK2IAB3", nama: "Dasar Jaringan Komputer", sks: 3, semesterKe: 4, sifat: SifatMk.WAJIB },
  { kode: "CCK2JAC2", nama: "Proyek Tingkat II", sks: 2, semesterKe: 4, sifat: SifatMk.WAJIB },
  { kode: "CCK2KAB4", nama: "Konstruksi Perangkat Lunak", sks: 4, semesterKe: 4, sifat: SifatMk.WAJIB },
  { kode: "CCK2LAB3", nama: "Kecerdasan Buatan", sks: 3, semesterKe: 4, sifat: SifatMk.WAJIB },

  // Semester 5 (7 MK Wajib, 19 SKS)
  { kode: "UCKXBDB2", nama: "Kewirausahaan", sks: 2, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3AAB3", nama: "Pemrograman Perangkat Bergerak", sks: 3, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3BAB3", nama: "Manajemen Proyek", sks: 3, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3CAB3", nama: "Pengalaman Pengguna (UX)", sks: 3, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3DAB3", nama: "Perancangan dan Pemrograman Web", sks: 3, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3EAB2", nama: "Wawasan Global TIK", sks: 2, semesterKe: 5, sifat: SifatMk.WAJIB },
  { kode: "CCK3FAB3", nama: "Penjaminan Mutu Perangkat Lunak", sks: 3, semesterKe: 5, sifat: SifatMk.WAJIB },

  // Semester 6 (8 MK Wajib, 20 SKS)
  { kode: "UBKXCCB2", nama: "Bahasa Indonesia", sks: 2, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3GAB4", nama: "Pengujian Perangkat Lunak", sks: 4, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3HAB2", nama: "Metode Formal", sks: 2, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3IAB2", nama: "Tata Tulis Ilmiah", sks: 2, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3JAB2", nama: "Bahasa Inggris: Writing and Speaking", sks: 2, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3KAB3", nama: "Manajemen Konfigurasi dan Evolusi Perangkat Lunak", sks: 3, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3LAB3", nama: "Sistem Operasi", sks: 3, semesterKe: 6, sifat: SifatMk.WAJIB },
  { kode: "CCK3MAC2", nama: "Proyek Tingkat III", sks: 2, semesterKe: 6, sifat: SifatMk.WAJIB },

  // Semester 7 (4 MK Wajib, 9 SKS + 2 slot MK MBKM/Pilihan)
  { kode: "CCK4AAB2", nama: "Teknologi Perangkat Lunak Untuk Masyarakat", sks: 2, semesterKe: 7, sifat: SifatMk.WAJIB },
  { kode: "CCK4BAB3", nama: "Kerja Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.WAJIB },
  { kode: "CCK4CAB2", nama: "Penulisan Proposal", sks: 2, semesterKe: 7, sifat: SifatMk.WAJIB },
  { kode: "UBKXACB2", nama: "Kewarganegaraan", sks: 2, semesterKe: 7, sifat: SifatMk.WAJIB },

  // Semester 8 (1 MK Wajib, 4 SKS + 3 slot MK MBKM/Pilihan)
  { kode: "CCK4DAA4", nama: "Tugas Akhir", sks: 4, semesterKe: 8, sifat: SifatMk.WAJIB },

  // Mata Kuliah Pilihan / MBKM (22 MK Pilihan, masing-masing 3 SKS)
  { kode: "CCK4EBB3", nama: "Rekayasa Perangkat Lunak untuk Pengembangan Game", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4FBB3", nama: "Rekayasa Perangkat Lunak untuk Sistem Cerdas", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4GBB3", nama: "Pengembangan dan Tinjauan Kasus Penjaminan", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4HBB3", nama: "Pengembangan Perangkat Lunak untuk Startup", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4IBB3", nama: "DevOps", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4JBB3", nama: "Model Digital Bisnis", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4KBB3", nama: "UI/UX untuk Kompetisi", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4LBB3", nama: "Kapita Selekta", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4MBB3", nama: "Pengujian dalam Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4NBB3", nama: "Magang Pengujian Perangkat Lunak", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4OBB3", nama: "Pengembangan Back-End dalam Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4PBB3", nama: "Magang Pengembangan Back-End", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4QBB3", nama: "Pengembangan Front-End dalam Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4RBB3", nama: "Magang Pengembangan Front-End", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4SBB3", nama: "Pengembangan UI/UX dalam Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4TBB3", nama: "Magang Pengembangan UI/UX", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4UBB3", nama: "Analisis Sistem dalam Praktik", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4VBB3", nama: "Magang Analisis Sistem", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4WBB3", nama: "Identifikasi Masalah pada Perangkat Lunak", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4XBB3", nama: "Perancangan Solusi pada Perangkat Lunak", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4YBB3", nama: "Animasi dan Pemodelan 3D", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
  { kode: "CCK4ZBB3", nama: "Realitas Virtual dan Augmentasi", sks: 3, semesterKe: 7, sifat: SifatMk.PILIHAN },
];

/** Memastikan data mata kuliah S1-RPL tidak memiliki kode ganda dan memenuhi constraint tabel `mata_kuliah`. */
export function periksaDataMataKuliahRpl() {
  const terlihat = new Set<string>();
  for (const mk of MATA_KULIAH_RPL) {
    if (!/^[A-Z0-9-]{1,20}$/.test(mk.kode)) {
      throw new Error(`Kode mata kuliah RPL tidak valid: ${mk.kode}`);
    }
    if (terlihat.has(mk.kode)) {
      throw new Error(`Kode mata kuliah RPL ganda: ${mk.kode}`);
    }
    if (mk.sks < 1 || mk.sks > 24 || mk.semesterKe < 1 || mk.semesterKe > 14) {
      throw new Error(`SKS/semester mata kuliah RPL di luar rentang: ${mk.kode}`);
    }
    terlihat.add(mk.kode);
  }
}
