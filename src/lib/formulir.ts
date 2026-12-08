/** Pembantu formulir yang dipakai bersama di Server Action (SDD 10.1). */
import Decimal from "decimal.js";
import { z } from "zod";

/** Galat Zod per field, untuk `rincian` pada hasil gagal. */
export function rincianZod(galat: z.ZodError): Record<string, string[]> {
  return z.flattenError(galat).fieldErrors as Record<string, string[]>;
}

/**
 * Galat Zod per jalur lengkap (misalnya `cpmk.0.kode`), untuk formulir berisi daftar baris.
 * Galat tingkat akar memakai kunci `_`.
 */
export function rincianZodBersarang(galat: z.ZodError): Record<string, string[]> {
  const rincian: Record<string, string[]> = {};
  for (const isu of galat.issues) {
    const kunci = isu.path.length ? isu.path.map(String).join(".") : "_";
    (rincian[kunci] ??= []).push(isu.message);
  }
  return rincian;
}

/** Isi FormData sebagai objek; field yang sama dipakai berulang diambil nilai terakhirnya. */
export function objekFormulir(formData: FormData): Record<string, FormDataEntryValue> {
  return Object.fromEntries(formData.entries());
}

export const PESAN_VALIDASI = "Periksa kembali isian yang ditandai.";

/** Teks wajib yang dipangkas, dengan pesan berbahasa Indonesia. */
export const teksWajib = (label: string, maks: number) =>
  z
    .string(`${label} wajib diisi.`)
    .trim()
    .min(1, `${label} wajib diisi.`)
    .max(maks, `${label} paling banyak ${maks} karakter.`);

/** Teks opsional: string kosong menjadi `null`. */
export const teksOpsional = (label: string, maks: number) =>
  z
    .string()
    .trim()
    .max(maks, `${label} paling banyak ${maks} karakter.`)
    .optional()
    .transform((nilai) => (nilai ? nilai : null));

/** Kode (fakultas, program studi, mata kuliah): dipangkas, huruf kapital, angka, dan tanda hubung. */
export const kodeWajib = (label: string, maks = 20) =>
  teksWajib(label, maks)
    .transform((nilai) => nilai.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9-]+$/, `${label} hanya boleh berisi huruf, angka, dan tanda hubung.`));

/** Bilangan bulat dari `<input type="number">` dengan rentang tertutup [min, maks]. */
export const bilanganBulat = (label: string, min: number, maks: number) =>
  z
    .string(`${label} wajib diisi.`)
    .trim()
    .min(1, `${label} wajib diisi.`)
    // Isian kosong cukup dilaporkan oleh `min(1)`; Zod tetap menjalankan pemeriksaan berikutnya.
    .regex(/^(-?\d+)?$/, `${label} harus berupa bilangan bulat.`)
    .transform(Number)
    .pipe(z.number().min(min, `${label} paling kecil ${min}.`).max(maks, `${label} paling besar ${maks}.`));

/** ID bilangan bulat positif dari formulir (misalnya isian tersembunyi atau pilihan). */
export const idWajib = (label: string) =>
  z.coerce.number(`${label} wajib dipilih.`).int().positive(`${label} wajib dipilih.`);

/** ID rekaman untuk mode ubah; kosong berarti tambah baru. */
export const idOpsional = z
  .union([z.literal(""), z.coerce.number().int().positive()])
  .optional()
  .transform((nilai) => (typeof nilai === "number" ? nilai : null));

/** Tanggal kalender `YYYY-MM-DD` dari `<input type="date">`, disimpan sebagai pukul 00.00 UTC. */
export const tanggalWajib = (label: string) =>
  z
    .string(`${label} wajib diisi.`)
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} wajib diisi dengan tanggal yang valid.`)
    // `new Date` menggeser tanggal mustahil (31 Februari menjadi 3 Maret), jadi dicocokkan balik.
    .refine((nilai) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return true; // galat format sudah dilaporkan
      const tanggal = new Date(`${nilai}T00:00:00Z`);
      return !Number.isNaN(tanggal.getTime()) && tanggal.toISOString().slice(0, 10) === nilai;
    }, `${label} bukan tanggal yang valid.`)
    .transform((nilai) => new Date(`${nilai}T00:00:00Z`));

export const tanggalOpsional = (label: string) =>
  z
    .union([z.literal(""), tanggalWajib(label)])
    .optional()
    .transform((nilai) => (nilai instanceof Date ? nilai : null));

/**
 * Angka desimal dari isian teks dengan rentang tertutup [min, maks] dan paling banyak `digit` angka
 * di belakang koma; koma atau titik diterima sebagai pemisah desimal. Hasilnya teks desimal
 * ternormalkan (misalnya `"75.5"`) agar presisinya utuh sampai ke kolom `numeric`.
 */
export const desimalWajib = (label: string, min: number, maks: number, digit = 2) =>
  z
    .string(`${label} wajib diisi.`)
    .trim()
    .min(1, `${label} wajib diisi.`)
    .transform((teks, ctx) => {
      // Isian kosong cukup dilaporkan oleh `min(1)`.
      if (teks === "") return z.NEVER;
      const angka = teks.replace(",", ".");
      if (!new RegExp(String.raw`^\d+(\.\d{1,${digit}})?$`).test(angka)) {
        ctx.addIssue({ code: "custom", message: `${label} harus berupa angka dengan paling banyak ${digit} angka di belakang koma.` });
        return z.NEVER;
      }
      const nilai = new Decimal(angka);
      if (nilai.lt(min) || nilai.gt(maks)) {
        ctx.addIssue({ code: "custom", message: `${label} harus di antara ${min} dan ${maks}.` });
        return z.NEVER;
      }
      return nilai.toString();
    });
