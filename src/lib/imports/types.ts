/*
 * Jenis impor data induk dan kolom templatnya (SRS 9.2, KF-DI-03). Dipakai bersama oleh templat,
 * pemrosesan di server, dan dialog impor di peramban. Jenis lain ditambahkan bersama pemrosesnya.
 */

export interface KolomImpor {
  nama: string;
  wajib: boolean;
  keterangan: string;
}

export interface DefinisiImpor {
  /** Nama jenis dalam huruf kecil, misalnya "mahasiswa". */
  label: string;
  kolom: readonly KolomImpor[];
  /** Kolom yang membentuk kunci alami (KF-DI-05). */
  kunci: readonly string[];
}

/** Kolom pengenal kelas pada impor kelas, dosen pengampu, dan peserta kelas (SRS 9.2). */
const KOLOM_KELAS = [
  { nama: "kode_mk", wajib: true, keterangan: "Kode mata kuliah, misalnya IF1101." },
  { nama: "tahun_ajaran", wajib: true, keterangan: "Tahun ajaran periode, misalnya 2026/2027. Periode harus sudah terdaftar dan belum ditutup." },
  { nama: "semester", wajib: true, keterangan: "GANJIL, GENAP, atau PENDEK." },
  { nama: "kode_kelas", wajib: true, keterangan: "Kode kelas, misalnya IF-48-01." },
] as const satisfies readonly KolomImpor[];

/** Keputusan pemilik produk (5 Desember 2026): kode MK dapat sama antarkurikulum. */
const KOLOM_KODE_KURIKULUM = {
  nama: "kode_kurikulum",
  wajib: false,
  keterangan: "Kode kurikulum mata kuliah, misalnya IF-2024. Wajib diisi hanya bila kode_mk dipakai pada lebih dari satu kurikulum aktif.",
} as const satisfies KolomImpor;

export const JENIS_IMPOR = {
  mahasiswa: {
    label: "mahasiswa",
    kunci: ["nim"],
    kolom: [
      { nama: "nim", wajib: true, keterangan: "NIM, paling banyak 20 karakter. Kunci pencocokan: NIM yang sudah ada diperbarui." },
      { nama: "nama", wajib: true, keterangan: "Nama lengkap mahasiswa." },
      { nama: "kode_prodi", wajib: true, keterangan: "Kode program studi, misalnya S1-IF. Harus sama dengan program studi kurikulumnya." },
      { nama: "kode_kurikulum", wajib: true, keterangan: "Kode kurikulum, misalnya IF-2024. Mahasiswa baru hanya dapat masuk ke kurikulum aktif." },
      { nama: "angkatan", wajib: true, keterangan: "Tahun angkatan, misalnya 2024." },
    ],
  },
  "mata-kuliah": {
    label: "mata kuliah",
    kunci: ["kode_kurikulum", "kode_mk"],
    kolom: [
      { nama: "kode_kurikulum", wajib: true, keterangan: "Kode kurikulum, misalnya IF-2024. Mata kuliah baru hanya dapat masuk ke kurikulum aktif." },
      { nama: "kode_mk", wajib: true, keterangan: "Kode mata kuliah. Kunci pencocokan bersama kode_kurikulum." },
      { nama: "nama_mk", wajib: true, keterangan: "Nama mata kuliah." },
      { nama: "sks", wajib: true, keterangan: "Bilangan bulat 1–24." },
      { nama: "semester", wajib: true, keterangan: "Semester ke-, bilangan bulat 1–14." },
      {
        nama: "sifat",
        wajib: false,
        keterangan: "WAJIB atau PILIHAN. Bila kosong: WAJIB untuk mata kuliah baru, tidak berubah untuk yang sudah ada.",
      },
    ],
  },
  kelas: {
    label: "kelas",
    kunci: ["kode_mk", "tahun_ajaran", "semester", "kode_kelas"],
    kolom: [...KOLOM_KELAS, KOLOM_KODE_KURIKULUM],
  },
  "dosen-pengampu": {
    label: "dosen pengampu",
    kunci: ["kode_mk", "tahun_ajaran", "semester", "kode_kelas", "kode_dosen"],
    kolom: [
      ...KOLOM_KELAS,
      {
        nama: "kode_dosen",
        wajib: true,
        keterangan: "Kode dosen yang sudah terdaftar pada tab Dosen, misalnya JTI. Dosen nonaktif tidak dapat ditambahkan.",
      },
      { nama: "peran", wajib: true, keterangan: "UTAMA atau ANGGOTA. Peran dosen yang sudah menjadi pengampu kelas itu diperbarui." },
      KOLOM_KODE_KURIKULUM,
    ],
  },
  "peserta-kelas": {
    label: "peserta kelas",
    kunci: ["kode_mk", "tahun_ajaran", "semester", "kode_kelas", "nim"],
    kolom: [
      ...KOLOM_KELAS,
      {
        nama: "nim",
        wajib: true,
        keterangan: "NIM mahasiswa yang sudah terdaftar pada tab Mahasiswa. Peserta yang sudah ada tidak diubah, termasuk yang berstatus mundur.",
      },
      KOLOM_KODE_KURIKULUM,
    ],
  },
} as const satisfies Record<string, DefinisiImpor>;

export type JenisImpor = keyof typeof JENIS_IMPOR;

export function apakahJenisImpor(nilai: string): nilai is JenisImpor {
  return Object.hasOwn(JENIS_IMPOR, nilai);
}

export const kolomWajib = (jenis: JenisImpor) => JENIS_IMPOR[jenis].kolom.filter((k) => k.wajib).map((k) => k.nama);

/** Batas satu berkas impor agar pemrosesan sinkron selesai dalam batas waktu (SDD 2). */
export const BATAS_UKURAN_BERKAS = 5 * 1024 * 1024;
export const BATAS_JUMLAH_BARIS = 2000;

export interface BarisGagal {
  baris: number;
  /** Nilai kunci alami baris itu, misalnya NIM, agar mudah dicari. */
  kunci: string;
  alasan: string[];
}

/** Laporan per baris yang dikembalikan `POST /api/imports/[type]` (KF-DI-04). */
export interface LaporanImpor {
  jumlahBaris: number;
  ditambah: number;
  diperbarui: number;
  tidakBerubah: number;
  gagal: BarisGagal[];
}
