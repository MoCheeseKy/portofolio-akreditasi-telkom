import "server-only";
import { z } from "zod";

import { kodeWajib } from "@/lib/validation/form";
import type { BarisGagal, LaporanImpor } from "@/lib/imports/types";
import type { BarisImpor } from "@/lib/imports/table";
import { apakahDuplikat, GalatLayanan } from "@/server/shared/errors";

/*
 * Kerangka impor per baris (KF-DI-04): validasi Zod, penolakan kunci ganda di dalam satu berkas,
 * penyimpanan per baris, dan penyusunan laporan. Setiap pemroses menyimpan satu baris dalam
 * transaksinya sendiri bersama log audit, sehingga baris valid tetap tersimpan walaupun baris lain gagal.
 */

/** Galat per baris; pesannya menjadi alasan pada laporan impor. */
export class GalatBaris extends Error {}

export type HasilBaris = "ditambah" | "diperbarui" | "tidakBerubah";

export const kodeImpor = (label: string) => kodeWajib(label);

/** Kolom opsional berisi kode: kosong menjadi `null`, selain itu dinormalkan seperti kode wajib. */
export const kodeOpsionalImpor = (label: string) =>
  z
    .string()
    .optional()
    .transform((nilai) => nilai?.trim() || null)
    .pipe(kodeWajib(label).nullable());

export const galatLingkup = (label: string) =>
  new GalatBaris(`${label} berada di luar fakultas lingkup peran aktif Anda sehingga tidak dapat diimpor.`);

export async function prosesBaris<T>(
  baris: readonly BarisImpor[],
  skema: z.ZodType<T>,
  kunci: (isi: Record<string, string>) => string,
  simpan: (data: T) => Promise<HasilBaris>,
): Promise<LaporanImpor> {
  const laporan: LaporanImpor = { jumlahBaris: baris.length, ditambah: 0, diperbarui: 0, tidakBerubah: 0, gagal: [] };
  const barisKunci = new Map<string, number>();
  const gagal = (b: BarisImpor, alasan: string[]): BarisGagal => ({ baris: b.nomor, kunci: kunci(b.isi), alasan });

  for (const b of baris) {
    const data = skema.safeParse(b.isi);
    if (!data.success) {
      laporan.gagal.push(gagal(b, data.error.issues.map((isu) => isu.message)));
      continue;
    }
    // Kunci alami dibandingkan tanpa membedakan huruf besar dan kecil, seperti normalisasi kode.
    const k = kunci(b.isi).toUpperCase();
    const sebelumnya = barisKunci.get(k);
    if (sebelumnya !== undefined) {
      laporan.gagal.push(gagal(b, [`Data dengan kunci yang sama sudah ada di baris ${sebelumnya}. Hapus salah satunya.`]));
      continue;
    }
    barisKunci.set(k, b.nomor);

    try {
      laporan[await simpan(data.data)]++;
    } catch (galat) {
      if (galat instanceof GalatBaris || galat instanceof GalatLayanan) {
        laporan.gagal.push(gagal(b, [galat.message]));
      } else if (apakahDuplikat(galat)) {
        laporan.gagal.push(gagal(b, ["Data bentrok dengan data lain yang baru saja disimpan. Impor ulang baris ini."]));
      } else {
        console.error(`Impor baris ${b.nomor} gagal`, galat);
        laporan.gagal.push(gagal(b, ["Terjadi kesalahan sistem saat menyimpan baris ini. Coba impor ulang; hubungi pengelola Sistem bila berulang."]));
      }
    }
  }
  return laporan;
}
