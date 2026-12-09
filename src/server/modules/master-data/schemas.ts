import "server-only";
import { z } from "zod";

import { Jenjang, LevelDokumen, PeranPengampu, Semester, SifatMk, StatusMahasiswa, StatusPeserta } from "@/generated/prisma/enums";
import { bilanganBulat, idOpsional, idWajib, kodeWajib, tanggalOpsional, tanggalWajib, teksOpsional, teksWajib } from "@/lib/validation/form";
import { POLA_KODE_DOSEN } from "@/lib/validation/login-identity";
import { skemaKataSandiBaru } from "@/lib/validation/password";

/*
 * Skema validasi masukan data induk dan data referensi (SDD 5 & 6, KF-DI-01, 07).
 * Dipusatkan di sini agar dapat diuji langsung tanpa bergantung pada klien basis data.
 */

// --- Organisasi (SDD 5.1–5.3) -----------------------------------------------------------------

export const skemaPerguruanTinggi = z.object({
  id: idOpsional,
  nama: teksWajib("Nama perguruan tinggi", 150),
  alamat: teksOpsional("Alamat", 1000),
});

export const skemaFakultas = z.object({
  id: idOpsional,
  perguruanTinggiId: idWajib("Perguruan tinggi"),
  kode: kodeWajib("Kode fakultas"),
  nama: teksWajib("Nama fakultas", 150),
});

export const skemaProdi = z.object({
  id: idOpsional,
  fakultasId: idWajib("Fakultas"),
  kode: kodeWajib("Kode program studi"),
  nama: teksWajib("Nama program studi", 150),
  jenjang: z.enum(Jenjang, "Jenjang wajib dipilih."),
});

export type MasukanPerguruanTinggi = z.output<typeof skemaPerguruanTinggi>;
export type MasukanFakultas = z.output<typeof skemaFakultas>;
export type MasukanProdi = z.output<typeof skemaProdi>;

// --- Periode akademik (SDD 5.4) ---------------------------------------------------------------

export const skemaPeriode = z
  .object({
    id: idOpsional,
    tahunAjaran: z
      .string("Tahun ajaran wajib diisi.")
      .trim()
      .regex(/^\d{4}\/\d{4}$/, "Tahun ajaran ditulis dengan format 2026/2027.")
      .refine((nilai) => {
        if (!/^\d{4}\/\d{4}$/.test(nilai)) return true; // galat format sudah dilaporkan
        const [awal, akhir] = nilai.split("/").map(Number);
        return akhir === awal! + 1;
      }, "Tahun kedua harus satu tahun setelah tahun pertama, misalnya 2026/2027."),
    semester: z.enum(Semester, "Semester wajib dipilih."),
    tanggalMulai: tanggalWajib("Tanggal mulai"),
    tanggalSelesai: tanggalWajib("Tanggal selesai"),
    tenggatNilai: tanggalOpsional("Tenggat nilai"),
  })
  .refine(
    // Zod tetap menjalankan pemeriksaan ini walau tanggal sudah gagal; saat itu nilainya belum berupa Date.
    (p) => !(p.tanggalMulai instanceof Date && p.tanggalSelesai instanceof Date) || p.tanggalSelesai >= p.tanggalMulai,
    {
      path: ["tanggalSelesai"],
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    },
  );

export type MasukanPeriode = z.output<typeof skemaPeriode>;

// --- Akademik (SDD 5.10, 6.1, 6.2) ------------------------------------------------------------

export const skemaKurikulum = z.object({
  id: idOpsional,
  prodiId: idWajib("Program studi"),
  kode: kodeWajib("Kode kurikulum"),
  nama: teksWajib("Nama kurikulum", 100),
  tahunPenerapan: bilanganBulat("Tahun penerapan", 2000, 2100),
});

export const skemaMataKuliah = z.object({
  id: idOpsional,
  kurikulumId: idWajib("Kurikulum"),
  kode: kodeWajib("Kode mata kuliah"),
  nama: teksWajib("Nama mata kuliah", 150),
  // Rentang mengikuti CHECK pada tabel mata_kuliah (SDD 5.10).
  sks: bilanganBulat("SKS", 1, 24),
  semesterKe: bilanganBulat("Semester", 1, 14),
  sifat: z.enum(SifatMk, "Sifat mata kuliah wajib dipilih."),
});

export type MasukanKurikulum = z.output<typeof skemaKurikulum>;
export type MasukanMataKuliah = z.output<typeof skemaMataKuliah>;

// --- Sivitas (SDD 5.5, 5.7, 5.8) --------------------------------------------------------------

const kataSandiOpsional = z
  .string()
  .optional()
  .transform((nilai) => (nilai ? nilai : null));

export const skemaDosen = z
  .object({
    id: idOpsional,
    nama: teksWajib("Nama", 150),
    kode: z
      .string("Kode dosen wajib diisi.")
      .trim()
      .min(1, "Kode dosen wajib diisi.")
      .toUpperCase()
      .pipe(z.string().regex(POLA_KODE_DOSEN, "Kode dosen berisi 2–10 huruf atau angka, misalnya JTI.")),
    nip: teksOpsional("NIP", 30),
    nidn: teksOpsional("NIDN", 20),
    prodiId: idOpsional,
    /** Kata sandi awal; wajib saat menambah dosen, diabaikan saat mengubah. */
    kataSandi: kataSandiOpsional,
  })
  .superRefine((data, ctx) => {
    if (data.id !== null) return;
    if (data.kataSandi === null) {
      ctx.addIssue({ code: "custom", path: ["kataSandi"], message: "Kata sandi awal wajib diisi." });
      return;
    }
    const hasil = skemaKataSandiBaru.safeParse(data.kataSandi);
    for (const isu of hasil.error?.issues ?? []) ctx.addIssue({ code: "custom", path: ["kataSandi"], message: isu.message });
  });

export const skemaKataSandiDosen = z.object({
  id: idWajib("Dosen"),
  kataSandi: z.string("Kata sandi baru wajib diisi.").min(1, "Kata sandi baru wajib diisi.").pipe(skemaKataSandiBaru),
});

export const skemaMahasiswa = z.object({
  id: idOpsional,
  nim: teksWajib("NIM", 20),
  nama: teksWajib("Nama", 150),
  kurikulumId: idWajib("Kurikulum"),
  angkatan: bilanganBulat("Angkatan", 2000, 2100),
  status: z.enum(StatusMahasiswa, "Status wajib dipilih."),
});

export type MasukanDosen = z.output<typeof skemaDosen>;
export type MasukanMahasiswa = z.output<typeof skemaMahasiswa>;

// --- Kelas dan peserta (SDD 5.11–5.13) --------------------------------------------------------

export const skemaKelas = z.object({
  id: idOpsional,
  mataKuliahId: idWajib("Mata kuliah"),
  periodeAkademikId: idWajib("Periode akademik"),
  kodeKelas: kodeWajib("Kode kelas"),
});

export const skemaPengampu = z.object({
  kelasId: idWajib("Kelas"),
  dosenId: idWajib("Dosen"),
  peran: z.enum(PeranPengampu, "Peran pengampu wajib dipilih."),
});

/** NIM dipisahkan baris baru, spasi, koma, atau titik koma; duplikat diabaikan. */
export const skemaPeserta = z.object({
  kelasId: idWajib("Kelas"),
  daftarNim: z
    .string("Isi paling sedikit satu NIM.")
    .transform((teks) => [...new Set(teks.split(/[\s,;]+/).filter(Boolean))])
    .pipe(z.array(z.string().max(20, "NIM paling banyak 20 karakter.")).min(1, "Isi paling sedikit satu NIM.").max(500, "Paling banyak 500 NIM sekali tambah.")),
});

export const skemaStatusPeserta = z.enum(StatusPeserta);

export type MasukanKelas = z.output<typeof skemaKelas>;
export type MasukanPengampu = z.output<typeof skemaPengampu>;

// --- Data referensi (SDD 6.8, 6.10, 7.11) -----------------------------------------------------

export const skemaReferensi = z.object({
  id: idOpsional,
  nama: teksWajib("Nama", 100),
});

export const skemaJenisDokumen = z.object({
  id: idOpsional,
  kode: teksWajib("Kode", 30)
    .transform((nilai) => nilai.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9_]+$/, "Kode hanya boleh berisi huruf, angka, dan garis bawah, misalnya MK_RPS.")),
  nama: teksWajib("Nama", 150),
  level: z.enum(LevelDokumen, "Tingkat dokumen wajib dipilih."),
  wajib: z.enum(["WAJIB", "OPSIONAL"], "Status wajib dipilih.").transform((nilai) => nilai === "WAJIB"),
});

export type MasukanReferensi = z.output<typeof skemaReferensi>;
export type MasukanJenisDokumen = z.output<typeof skemaJenisDokumen>;
