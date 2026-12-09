import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import type { StatusKeterkaitan } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { desimalWajib, idWajib, teksOpsional } from "@/lib/validation/form";
import { catatAudit, lingkupMataKuliah, type Aktor, keJson } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import type { BarisMatriks, KolomCpl } from "@/components/_shared/MatrixTable";

/*
 * Keterkaitan CPMK–CPL (SDD 6.7, 10.2; KF-OBE-06 s.d. 09; SRS AB-10): usulan Koordinator Mata Kuliah
 * dan validasi Kaprodi.
 * Koordinator menyimpan seluruh daftar keterkaitan satu CPMK sekaligus. Aturan (keputusan pemilik
 * produk, 6 Desember 2026):
 * - keterkaitan baru berstatus DIUSULKAN;
 * - porsi yang diubah, termasuk pada keterkaitan DISETUJUI, mengembalikan status ke DIUSULKAN sehingga
 *   harus divalidasi ulang Kaprodi dan tidak dihitung ke CPL sampai disetujui lagi (AB-08);
 * - keterkaitan DITOLAK diusulkan ulang bila porsinya diubah atau Koordinator memintanya;
 * - Koordinator hanya dapat menghapus keterkaitan DIUSULKAN atau DITOLAK; keterkaitan DISETUJUI hanya
 *   dapat dicabut Kaprodi dengan menolaknya beserta catatan (KF-OBE-07).
 */

const skemaBarisKeterkaitan = z.object({
  cplId: z.number("CPL wajib dipilih.").int().positive("CPL wajib dipilih."),
  // Kolom numeric(5,2) dengan CHECK 1–100 (SDD 6.7).
  porsi: desimalWajib("Porsi", 1, 100),
  /** Hanya berarti pada keterkaitan DITOLAK yang porsinya tidak diubah. */
  usulkanUlang: z.boolean().default(false),
});

export const skemaUsulanKeterkaitan = z
  .object({
    mataKuliahId: idWajib("Mata kuliah"),
    cpmkId: idWajib("CPMK"),
    keterkaitan: z.array(skemaBarisKeterkaitan, "Daftar keterkaitan tidak valid."),
  })
  .superRefine((data, ctx) => {
    const dilihat = new Set<number>();
    data.keterkaitan.forEach((k, i) => {
      if (dilihat.has(k.cplId)) ctx.addIssue({ code: "custom", path: ["keterkaitan", i, "cplId"], message: "CPL ini sudah tercantum." });
      dilihat.add(k.cplId);
    });
  });

export type MasukanUsulanKeterkaitan = z.output<typeof skemaUsulanKeterkaitan>;

/** Keterkaitan yang sudah tersimpan, cukup untuk merencanakan perubahan. */
export interface KeterkaitanTersimpan {
  cplId: number;
  kodeCpl: string;
  porsi: Decimal;
  status: StatusKeterkaitan;
}

export interface RencanaKeterkaitan {
  tambah: { cplId: number; porsi: string }[];
  /** Keterkaitan lama yang porsinya berubah atau diusulkan ulang; statusnya menjadi DIUSULKAN. */
  usulkanUlang: { cplId: number; porsi: string }[];
  hapus: number[];
}

/**
 * Membandingkan daftar usulan dengan keterkaitan tersimpan (fungsi murni). `cplTersedia` berisi CPL
 * aktif pada kurikulum mata kuliah: hanya CPL ini yang dapat diusulkan atau diusulkan ulang,
 * sedangkan keterkaitan lama ke CPL yang kini nonaktif boleh tetap ada tanpa perubahan.
 */
export function rencanakanKeterkaitan(
  tersimpan: readonly KeterkaitanTersimpan[],
  usulan: MasukanUsulanKeterkaitan["keterkaitan"],
  cplTersedia: ReadonlySet<number>,
): RencanaKeterkaitan | GalatLayanan {
  const lamaPerCpl = new Map(tersimpan.map((k) => [k.cplId, k]));
  const rencana: RencanaKeterkaitan = { tambah: [], usulkanUlang: [], hapus: [] };
  const rincian: Record<string, string[]> = {};

  usulan.forEach((u, i) => {
    const lama = lamaPerCpl.get(u.cplId);
    if (lama && lama.porsi.equals(u.porsi) && !(lama.status === "DITOLAK" && u.usulkanUlang)) return; // tidak berubah
    if (!cplTersedia.has(u.cplId)) {
      rincian[`keterkaitan.${i}.cplId`] = [
        lama
          ? `CPL ${lama.kodeCpl} sudah nonaktif sehingga usulannya tidak dapat diubah. Kembalikan porsinya atau hapus usulan itu.`
          : "CPL ini nonaktif atau berada di luar kurikulum mata kuliah. Pilih CPL aktif pada kurikulum yang sama.",
      ];
      return;
    }
    (lama ? rencana.usulkanUlang : rencana.tambah).push({ cplId: u.cplId, porsi: u.porsi });
  });
  if (Object.keys(rincian).length > 0) {
    return new GalatLayanan("CPL_TIDAK_TERSEDIA", "Sebagian CPL tidak dapat diusulkan. Periksa baris yang ditandai.", rincian);
  }

  const diusulkan = new Set(usulan.map((u) => u.cplId));
  const dikeluarkan = tersimpan.filter((k) => !diusulkan.has(k.cplId));
  const disetujui = dikeluarkan.filter((k) => k.status === "DISETUJUI").map((k) => k.kodeCpl);
  if (disetujui.length > 0) {
    return new GalatLayanan(
      "KETERKAITAN_DISETUJUI",
      `Keterkaitan dengan ${disetujui.join(", ")} sudah disetujui Kaprodi sehingga tidak dapat dihapus Koordinator. Bila keterkaitan itu tidak lagi tepat, minta Kaprodi mencabutnya.`,
    );
  }
  rencana.hapus = dikeluarkan.map((k) => k.cplId);
  return rencana;
}

// --- Simpan usulan (KF-OBE-06) ----------------------------------------------------------------

/**
 * Menyimpan daftar keterkaitan satu CPMK aktif milik mata kuliah yang dikoordinasikan. Satu baris log
 * audit per keterkaitan yang berubah, pada tabel `cpmk_cpl` dengan `id_rekaman` = `cpmk_id` dan
 * `cplId` di data sebelum/sesudah karena kuncinya majemuk.
 */
export async function usulkanKeterkaitan(aktor: Aktor, data: MasukanUsulanKeterkaitan) {
  return prisma.$transaction(async (tx) => {
    const cpmk = await tx.cpmk.findUnique({
      where: { id: data.cpmkId },
      select: {
        mataKuliahId: true,
        aktif: true,
        mataKuliah: { select: { kurikulumId: true } },
        cpl: { include: { cpl: { select: { kode: true } } } },
      },
    });
    if (!cpmk || cpmk.mataKuliahId !== data.mataKuliahId) {
      throw new GalatLayanan("TIDAK_DITEMUKAN", "CPMK tidak ditemukan pada mata kuliah ini. Muat ulang halaman, lalu coba lagi.");
    }
    if (!cpmk.aktif) {
      throw new GalatLayanan("CPMK_NONAKTIF", "CPMK nonaktif tidak dapat diberi usulan keterkaitan. Pulihkan CPMK itu lewat \"Ubah susunan CPMK\".");
    }

    const cplTersedia = new Set(
      (await tx.cpl.findMany({ where: { kurikulumId: cpmk.mataKuliah.kurikulumId, aktif: true }, select: { id: true } })).map((c) => c.id),
    );
    const rencana = rencanakanKeterkaitan(
      cpmk.cpl.map((k) => ({ cplId: k.cplId, kodeCpl: k.cpl.kode, porsi: k.porsi, status: k.status })),
      data.keterkaitan,
      cplTersedia,
    );
    if (rencana instanceof GalatLayanan) throw rencana;

    const kunci = (cplId: number) => ({ cpmkId_cplId: { cpmkId: data.cpmkId, cplId } });
    const lingkup = await lingkupMataKuliah(tx, data.mataKuliahId);
    // Baris lama tanpa relasi `cpl` (hanya dimuat untuk kode CPL pada pesan); JSON membuang `undefined`.
    const barisLama = new Map(cpmk.cpl.map((k) => [k.cplId, keJson({ ...k, cpl: undefined })]));

    for (const cplId of rencana.hapus) {
      await tx.cpmkCpl.delete({ where: kunci(cplId) });
      await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "cpmk_cpl", lingkup, idRekaman: data.cpmkId, dataSebelum: barisLama.get(cplId)! });
    }
    for (const { cplId, porsi } of rencana.tambah) {
      const baru = await tx.cpmkCpl.create({
        data: { cpmkId: data.cpmkId, cplId, porsi, status: "DIUSULKAN", diusulkanOleh: aktor.penggunaId },
      });
      await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "cpmk_cpl", lingkup, idRekaman: data.cpmkId, dataSesudah: keJson(baru) });
    }
    for (const { cplId, porsi } of rencana.usulkanUlang) {
      // Validasi dan catatan penolakan lama milik keputusan Kaprodi sebelumnya; riwayatnya ada di log audit.
      const baru = await tx.cpmkCpl.update({
        where: kunci(cplId),
        data: { porsi, status: "DIUSULKAN", catatan: null, diusulkanOleh: aktor.penggunaId, divalidasiOleh: null, divalidasiPada: null },
      });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "cpmk_cpl",
        lingkup,
        idRekaman: data.cpmkId,
        dataSebelum: barisLama.get(cplId)!,
        dataSesudah: keJson(baru),
      });
    }
  });
}

// --- Validasi Kaprodi dan matriks (KF-OBE-07 s.d. 09) -----------------------------------------

const STATUS_KETERKAITAN = ["DIUSULKAN", "DISETUJUI", "DITOLAK"] as const satisfies readonly StatusKeterkaitan[];

export const skemaValidasiKeterkaitan = z
  .object({
    cpmkId: idWajib("CPMK"),
    cplId: idWajib("CPL"),
    keputusan: z.enum(["SETUJUI", "TOLAK"], "Keputusan tidak valid."),
    // Keadaan yang dilihat Kaprodi saat memutuskan; bila sudah berubah, keputusan ditolak (KONFLIK).
    statusTerlihat: z.enum(STATUS_KETERKAITAN, "Status keterkaitan tidak valid."),
    porsiTerlihat: desimalWajib("Porsi", 1, 100),
    catatan: teksOpsional("Catatan", 1000),
  })
  .superRefine((data, ctx) => {
    if (data.keputusan === "TOLAK" && !data.catatan) {
      ctx.addIssue({ code: "custom", path: ["catatan"], message: "Catatan wajib diisi saat menolak atau mencabut keterkaitan. Tuliskan alasannya untuk Koordinator." });
    }
  });

export type MasukanValidasiKeterkaitan = z.output<typeof skemaValidasiKeterkaitan>;

/** Keadaan keterkaitan tersimpan yang menentukan boleh tidaknya keputusan Kaprodi. */
export interface KeadaanKeterkaitan {
  status: StatusKeterkaitan;
  porsi: Decimal;
  cpmkAktif: boolean;
  cplAktif: boolean;
}

/**
 * Aturan validasi (fungsi murni): hanya usulan DIUSULKAN yang dapat disetujui, dan hanya bila CPMK
 * serta CPL-nya masih aktif; DIUSULKAN dapat ditolak, DISETUJUI dapat dicabut (ditolak) dengan
 * catatan. Keputusan ditolak bila status atau porsi sudah berubah sejak dilihat Kaprodi.
 */
export function periksaValidasiKeterkaitan(
  keadaan: KeadaanKeterkaitan,
  masukan: Pick<MasukanValidasiKeterkaitan, "keputusan" | "statusTerlihat" | "porsiTerlihat">,
): GalatLayanan | null {
  if (keadaan.status !== masukan.statusTerlihat || !keadaan.porsi.equals(masukan.porsiTerlihat)) {
    return new GalatLayanan("KONFLIK", "Keterkaitan ini sudah berubah sejak halaman dimuat. Muat ulang halaman, lalu periksa kembali.");
  }
  if (masukan.keputusan === "SETUJUI") {
    if (keadaan.status !== "DIUSULKAN") {
      return new GalatLayanan("STATUS_TIDAK_SESUAI", "Hanya usulan berstatus Diusulkan yang dapat disetujui.");
    }
    if (!keadaan.cpmkAktif || !keadaan.cplAktif) {
      return new GalatLayanan(
        "STATUS_TIDAK_SESUAI",
        `${keadaan.cpmkAktif ? "CPL" : "CPMK"} pada usulan ini sudah nonaktif sehingga usulannya tidak dapat disetujui. Tolak usulan ini beserta catatannya.`,
      );
    }
    return null;
  }
  if (keadaan.status === "DITOLAK") {
    return new GalatLayanan("STATUS_TIDAK_SESUAI", "Keterkaitan ini sudah ditolak.");
  }
  return null;
}

/** Kurikulum pemilik CPMK, untuk pemeriksaan lingkup di Server Action. */
export async function kurikulumCpmk(cpmkId: number): Promise<number> {
  const cpmk = await prisma.cpmk.findUnique({ where: { id: cpmkId }, select: { mataKuliah: { select: { kurikulumId: true } } } });
  if (!cpmk) throw new GalatLayanan("TIDAK_DITEMUKAN", "CPMK tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  return cpmk.mataKuliah.kurikulumId;
}

/** Kaprodi menyetujui, menolak, atau mencabut satu keterkaitan (KF-OBE-07). */
export async function validasiKeterkaitan(aktor: Aktor, data: MasukanValidasiKeterkaitan) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.cpmkCpl.findUnique({
      where: { cpmkId_cplId: { cpmkId: data.cpmkId, cplId: data.cplId } },
      include: { cpmk: { select: { aktif: true, mataKuliahId: true } }, cpl: { select: { aktif: true } } },
    });
    if (!lama) {
      throw new GalatLayanan("TIDAK_DITEMUKAN", "Usulan keterkaitan ini sudah ditarik Koordinator. Muat ulang halaman.");
    }
    const { cpmk, cpl, ...barisLama } = lama;
    const galat = periksaValidasiKeterkaitan({ status: lama.status, porsi: lama.porsi, cpmkAktif: cpmk.aktif, cplAktif: cpl.aktif }, data);
    if (galat) throw galat;

    const setuju = data.keputusan === "SETUJUI";
    const lingkup = await lingkupMataKuliah(tx, cpmk.mataKuliahId);
    const baru = await tx.cpmkCpl.update({
      where: { cpmkId_cplId: { cpmkId: data.cpmkId, cplId: data.cplId } },
      data: {
        status: setuju ? "DISETUJUI" : "DITOLAK",
        catatan: setuju ? null : data.catatan,
        divalidasiOleh: aktor.penggunaId,
        divalidasiPada: new Date(),
      },
    });
    await catatAudit(tx, { ...aktor, aksi: "UBAH", namaTabel: "cpmk_cpl", lingkup, idRekaman: data.cpmkId, dataSebelum: keJson(barisLama), dataSesudah: keJson(baru) });
  });
}

/**
 * Data halaman matriks satu kurikulum: CPL, dan mata kuliah yang memiliki CPMK beserta seluruh
 * keterkaitannya (semua status). Pemilahan untuk matriks dan penanda dilakukan halaman.
 */
export async function ambilMatriks(kurikulumId: number, db: Prisma.TransactionClient | typeof prisma = prisma) {
  const [cpl, mataKuliah] = await Promise.all([
    db.cpl.findMany({
      where: { kurikulumId },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
      select: { id: true, kode: true, rumusan: true, aktif: true },
    }),
    db.mataKuliah.findMany({
      where: { kurikulumId, cpmk: { some: {} } },
      orderBy: [{ semesterKe: "asc" }, { kode: "asc" }],
      select: {
        id: true,
        kode: true,
        nama: true,
        sks: true,
        semesterKe: true,
        aktif: true,
        cpmk: {
          orderBy: [{ aktif: "desc" }, { urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
          select: {
            id: true,
            kode: true,
            rumusan: true,
            bobot: true,
            aktif: true,
            cpl: { select: { cplId: true, porsi: true, status: true, pengusul: { select: { name: true } } } },
          },
        },
      },
    }),
  ]);
  return { cpl, mataKuliah };
}

/** Susunan matriks KF-OBE-08 dari `ambilMatriks`: baris mata kuliah dengan CPMK aktif dan kolom CPL beserta penanda KF-OBE-09. */
export function susunMatriks(data: Awaited<ReturnType<typeof ambilMatriks>>): { kolom: KolomCpl[]; baris: BarisMatriks[] } {
  // Matriks hanya dari keterkaitan DISETUJUI pada CPMK aktif (KF-OBE-08).
  const baris: BarisMatriks[] = data.mataKuliah
    .map((mk) => ({
      id: mk.id,
      kode: mk.kode,
      nama: mk.nama,
      sks: mk.sks,
      semesterKe: mk.semesterKe,
      aktif: mk.aktif,
      cpmk: mk.cpmk
        .filter((c) => c.aktif)
        .map((c) => {
          const disetujui = c.cpl.filter((k) => k.status === "DISETUJUI");
          return {
            id: c.id,
            kode: c.kode,
            rumusan: c.rumusan,
            bobot: c.bobot.toString(),
            sel: Object.fromEntries(disetujui.map((k) => [k.cplId, k.porsi.toString()])),
          };
        }),
    }))
    .filter((mk) => mk.cpmk.length > 0);

  const cplBerkontributor = new Set(baris.flatMap((mk) => mk.cpmk.flatMap((c) => Object.keys(c.sel).map(Number))));
  // CPL nonaktif hanya tampil bila masih memiliki keterkaitan yang disetujui.
  const kolom: KolomCpl[] = data.cpl
    .filter((c) => c.aktif || cplBerkontributor.has(c.id))
    .map((c) => ({ id: c.id, kode: c.kode, rumusan: c.rumusan, aktif: c.aktif, tanpaKontributor: !cplBerkontributor.has(c.id) }));
  return { kolom, baris };
}
