import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import { prisma } from "@/server/infra/db";
import { desimalWajib, idWajib, kodeWajib, teksWajib } from "@/lib/validation/form";
import { periksaBobotCpmk } from "@/lib/calculations";
import { catatAudit, lingkupMataKuliah, type Aktor, keJson } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { hitungUlangPortofolioTerbuka } from "@/server/modules/portfolios/grades/calculate";

/*
 * CPMK, bobot, dan metode pembelajaran satu mata kuliah (SDD 6.6, 6.9; KF-OBE-04, 05, 10; UI-07).
 * Susunan disimpan sekaligus (`simpanDaftarCpmk`, SDD 10.2) agar jumlah bobot selalu 100% (AB-01).
 * Portofolio yang sudah dikunci memakai salinan kode dan bobot CPMK (SDD 8.3), sehingga perubahan di
 * sini hanya berlaku bagi portofolio yang belum dikunci (KF-OBE-10).
 */

const skemaBarisCpmk = z.object({
  /** Kosong untuk CPMK baru. */
  id: z.number().int().positive().nullable(),
  kode: kodeWajib("Kode CPMK"),
  rumusan: teksWajib("Rumusan CPMK", 2000),
  // Kolom numeric(5,2) dengan CHECK 0 < bobot ≤ 100 (SDD 6.6).
  bobot: desimalWajib("Bobot", 0, 100).refine((b) => typeof b !== "string" || new Decimal(b).gt(0), "Bobot harus lebih dari 0."),
  metodePembelajaranId: z
    .array(z.number().int().positive())
    .default([])
    .transform((daftar) => [...new Set(daftar)].sort((a, b) => a - b)),
});

export const skemaDaftarCpmk = z.object({
  mataKuliahId: idWajib("Mata kuliah"),
  cpmk: z.array(skemaBarisCpmk, "Susunan CPMK tidak valid.").min(1, "Susunan CPMK minimal berisi satu CPMK."),
});

export type MasukanDaftarCpmk = z.output<typeof skemaDaftarCpmk>;
export type MasukanBarisCpmk = MasukanDaftarCpmk["cpmk"][number];

/** Angka desimal untuk pesan, dengan koma sesuai penulisan bahasa Indonesia. */
const angka = (nilai: Decimal) => nilai.toString().replace(".", ",");

/**
 * Pemeriksaan susunan setelah validasi per baris: kode unik di dalam susunan dan jumlah bobot 100%
 * (KF-OBE-05). Mengembalikan galat pertama yang ditemukan, atau `null`.
 */
export function periksaSusunanCpmk(cpmk: readonly MasukanBarisCpmk[]): GalatLayanan | null {
  const rincian: Record<string, string[]> = {};
  const pertama = new Map<string, number>();
  cpmk.forEach((c, i) => {
    const sebelumnya = pertama.get(c.kode);
    if (sebelumnya === undefined) pertama.set(c.kode, i);
    else rincian[`cpmk.${i}.kode`] = [`Kode ${c.kode} sudah dipakai CPMK ke-${sebelumnya + 1}.`];
  });
  if (Object.keys(rincian).length > 0) {
    return new GalatLayanan("KODE_GANDA", "Kode CPMK harus unik dalam satu mata kuliah. Ganti kode yang ditandai.", rincian);
  }
  const ids = cpmk.flatMap((c) => (c.id === null ? [] : [c.id]));
  if (new Set(ids).size !== ids.length) {
    return new GalatLayanan("VALIDASI", "Susunan CPMK memuat CPMK yang sama lebih dari sekali. Muat ulang halaman, lalu coba lagi.");
  }
  const { valid, jumlah } = periksaBobotCpmk(cpmk.map((c) => new Decimal(c.bobot)));
  if (!valid) {
    return new GalatLayanan("BOBOT_TIDAK_100", `Jumlah bobot CPMK ${angka(jumlah)}%. Jumlah bobot harus 100%.`);
  }
  return null;
}

// --- Baca -------------------------------------------------------------------------------------

export function ambilMataKuliahCpmk(mataKuliahId: number) {
  return prisma.mataKuliah.findUnique({
    where: { id: mataKuliahId },
    select: {
      id: true,
      kode: true,
      nama: true,
      sks: true,
      aktif: true,
      kurikulum: {
        select: {
          kode: true,
          nama: true,
          // Pilihan CPL untuk usulan keterkaitan (KF-OBE-06).
          cpl: { orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }], select: { id: true, kode: true, rumusan: true, aktif: true } },
        },
      },
      cpmk: {
        orderBy: [{ aktif: "desc" }, { urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
        select: {
          id: true,
          kode: true,
          rumusan: true,
          bobot: true,
          aktif: true,
          metodePembelajaran: { select: { metodePembelajaran: { select: { id: true, nama: true, aktif: true } } } },
          cpl: {
            orderBy: { cpl: { kode: "asc" } },
            select: { cplId: true, status: true, porsi: true, catatan: true, cpl: { select: { kode: true } } },
          },
        },
      },
    },
  });
}

// --- Simpan susunan (KF-OBE-04, 05) -----------------------------------------------------------

const PILIH_RUJUKAN = { cpl: true, komponenPenilaian: true, nilaiCpmkMahasiswa: true, rekapCpmkMk: true, cqiMk: true, rekapCplDetail: true } as const;

/**
 * Menyimpan seluruh susunan CPMK aktif satu mata kuliah. CPMK yang tidak lagi tercantum dihapus bila
 * belum dirujuk apa pun, dan dinonaktifkan bila sudah dirujuk keterkaitan CPL atau portofolio
 * (KF-DI-02). CPMK nonaktif yang dicantumkan lagi menjadi aktif. Urutan mengikuti susunan.
 */
export async function simpanDaftarCpmk(aktor: Aktor, data: MasukanDaftarCpmk) {
  const galatSusunan = periksaSusunanCpmk(data.cpmk);
  if (galatSusunan) throw galatSusunan;

  return prisma.$transaction(async (tx) => {
    const mataKuliah = await tx.mataKuliah.findUnique({ where: { id: data.mataKuliahId }, select: { id: true } });
    if (!mataKuliah) throw new GalatLayanan("TIDAK_DITEMUKAN", "Mata kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    const lingkup = await lingkupMataKuliah(tx, data.mataKuliahId);

    const lama = await tx.cpmk.findMany({
      where: { mataKuliahId: data.mataKuliahId },
      include: { metodePembelajaran: { select: { metodePembelajaranId: true } }, _count: { select: PILIH_RUJUKAN } },
    });
    const lamaPerId = new Map(lama.map((c) => [c.id, c]));
    if (data.cpmk.some((c) => c.id !== null && !lamaPerId.has(c.id))) {
      throw new GalatLayanan("TIDAK_DITEMUKAN", "Sebagian CPMK sudah tidak ada. Muat ulang halaman, lalu susun kembali.");
    }

    // Metode pembelajaran nonaktif hanya boleh tetap melekat pada CPMK yang sudah memakainya.
    const idMetode = [...new Set(data.cpmk.flatMap((c) => c.metodePembelajaranId))];
    const metode = new Map(
      (await tx.refMetodePembelajaran.findMany({ where: { id: { in: idMetode } }, select: { id: true, nama: true, aktif: true } })).map(
        (m) => [m.id, m],
      ),
    );
    const galatMetode: Record<string, string[]> = {};
    data.cpmk.forEach((c, i) => {
      const melekat = new Set(c.id === null ? [] : lamaPerId.get(c.id)!.metodePembelajaran.map((m) => m.metodePembelajaranId));
      const salah = c.metodePembelajaranId.filter((m) => !metode.has(m) || (!metode.get(m)!.aktif && !melekat.has(m)));
      if (salah.length > 0) galatMetode[`cpmk.${i}.metodePembelajaranId`] = ["Metode pembelajaran nonaktif atau tidak dikenal. Pilih metode yang aktif."];
    });
    if (Object.keys(galatMetode).length > 0) {
      throw new GalatLayanan("METODE_TIDAK_VALID", "Sebagian metode pembelajaran tidak dapat dipilih. Periksa CPMK yang ditandai.", galatMetode);
    }

    // CPMK yang dikeluarkan dari susunan: hapus bila belum dirujuk, selain itu nonaktifkan.
    const dicantumkan = new Set(data.cpmk.flatMap((c) => (c.id === null ? [] : [c.id])));
    const tetapDiLuar: typeof lama = [];
    for (const c of lama.filter((c) => !dicantumkan.has(c.id))) {
      const { _count: jumlah, metodePembelajaran, ...dataLama } = c;
      const dataAudit = keJson({ ...dataLama, metodePembelajaranId: metodePembelajaran.map((m) => m.metodePembelajaranId) });
      if (Object.values(jumlah).every((n) => n === 0)) {
        await tx.cpmk.delete({ where: { id: c.id } });
        await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "cpmk", lingkup, idRekaman: c.id, dataSebelum: dataAudit });
        continue;
      }
      tetapDiLuar.push(c);
      if (c.aktif) {
        await tx.cpmk.update({ where: { id: c.id }, data: { aktif: false } });
        await catatAudit(tx, { ...aktor, aksi: "UBAH", namaTabel: "cpmk", lingkup, idRekaman: c.id, dataSebelum: { aktif: true }, dataSesudah: { aktif: false } });
      }
    }

    // Kode milik CPMK nonaktif yang tidak dicantumkan tetap terpakai (UQ mata kuliah + kode).
    const kodeTerpakai = new Map(tetapDiLuar.map((c) => [c.kode, c]));
    const galatKode: Record<string, string[]> = {};
    data.cpmk.forEach((c, i) => {
      if (kodeTerpakai.has(c.kode)) galatKode[`cpmk.${i}.kode`] = [`Kode ${c.kode} dipakai CPMK nonaktif. Pulihkan CPMK itu atau gunakan kode lain.`];
    });
    if (Object.keys(galatKode).length > 0) {
      throw new GalatLayanan("KODE_GANDA", "Sebagian kode CPMK sudah dipakai CPMK nonaktif. Ganti kode yang ditandai.", galatKode);
    }

    // Kode yang berpindah antar-CPMK (misalnya ditukar) diberi nama sementara agar UQ tidak bentrok.
    for (const c of data.cpmk) {
      if (c.id !== null && lamaPerId.get(c.id)!.kode !== c.kode) {
        await tx.cpmk.update({ where: { id: c.id }, data: { kode: `~${c.id}` } });
      }
    }

    for (const [i, c] of data.cpmk.entries()) {
      const isi = { kode: c.kode, rumusan: c.rumusan, bobot: c.bobot, urutan: i + 1, aktif: true };
      if (c.id === null) {
        const baru = await tx.cpmk.create({ data: { ...isi, mataKuliahId: data.mataKuliahId } });
        await tx.cpmkMetodePembelajaran.createMany({ data: c.metodePembelajaranId.map((m) => ({ cpmkId: baru.id, metodePembelajaranId: m })) });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "cpmk",
          lingkup,
          idRekaman: baru.id,
          dataSesudah: keJson({ ...baru, metodePembelajaranId: c.metodePembelajaranId }),
        });
        continue;
      }

      const { _count: jumlah, metodePembelajaran, ...dataLama } = lamaPerId.get(c.id)!;
      void jumlah; // jumlah rujukan hanya dipakai untuk CPMK yang dikeluarkan dari susunan
      const metodeLama = metodePembelajaran.map((m) => m.metodePembelajaranId).sort((a, b) => a - b);
      const sama =
        dataLama.kode === c.kode &&
        dataLama.rumusan === c.rumusan &&
        dataLama.bobot.equals(c.bobot) &&
        dataLama.urutan === isi.urutan &&
        dataLama.aktif &&
        metodeLama.join(",") === c.metodePembelajaranId.join(",");
      if (sama) continue;

      const baru = await tx.cpmk.update({ where: { id: c.id }, data: isi });
      await tx.cpmkMetodePembelajaran.deleteMany({ where: { cpmkId: c.id, metodePembelajaranId: { notIn: c.metodePembelajaranId } } });
      await tx.cpmkMetodePembelajaran.createMany({
        data: c.metodePembelajaranId.map((m) => ({ cpmkId: c.id!, metodePembelajaranId: m })),
        skipDuplicates: true,
      });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "cpmk",
        lingkup,
        idRekaman: c.id,
        dataSebelum: keJson({ ...dataLama, metodePembelajaranId: metodeLama }),
        dataSesudah: keJson({ ...baru, metodePembelajaranId: c.metodePembelajaranId }),
      });
    }
    // CPMK yang dinonaktifkan atau diaktifkan kembali mengubah isi rekap portofolio yang belum dikunci.
    await hitungUlangPortofolioTerbuka(tx, { mataKuliahId: data.mataKuliahId });
  });
}
