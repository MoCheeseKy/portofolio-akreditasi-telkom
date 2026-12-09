import "server-only";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { AksiAudit } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import type { LingkupPeran } from "@/lib/constants/roles";

/*
 * Pembacaan log audit (UI-13, KF-PDK-01, SDD 9.3, 11.3). Admin dan Penjamin Mutu seluruh data
 * membaca semua entri; Admin dan Penjamin Mutu fakultas membaca entri berlingkup fakultasnya;
 * Kaprodi membaca entri berlingkup program studinya. Lingkup entri diisi `catatAudit` dari objek
 * yang diubah (kolom `fakultas_id`, `prodi_id`).
 */

export const UKURAN_HALAMAN = 50;

/**
 * Syarat lingkup baca log menurut peran aktif (fungsi murni). `null` berarti peran itu tidak boleh
 * membaca log audit sama sekali.
 */
export function syaratLingkupLog(lingkup: LingkupPeran): Prisma.LogAuditWhereInput | null {
  switch (lingkup.jenis) {
    case "ADMIN":
    case "PENJAMIN_MUTU":
      return lingkup.fakultasId === null ? {} : { fakultasId: lingkup.fakultasId };
    case "KAPRODI":
      return { prodiId: lingkup.prodiId };
    default:
      return null;
  }
}

const kosongJadiUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const tanggal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((t) => !Number.isNaN(new Date(`${t}T00:00:00Z`).getTime()) && new Date(`${t}T00:00:00Z`).toISOString().startsWith(t));

/** Penyaring dari parameter URL; nilai yang tidak valid diabaikan dan dilaporkan (lihat `bacaPenyaringLog`). */
const skemaPenyaring = {
  pelaku: z.preprocess(kosongJadiUndefined, z.coerce.number().int().positive().optional()),
  aksi: z.preprocess(kosongJadiUndefined, z.enum(AksiAudit).optional()),
  objek: z.preprocess(kosongJadiUndefined, z.string().regex(/^[a-z_]{1,60}$/).optional()),
  idRekaman: z.preprocess(kosongJadiUndefined, z.coerce.number().int().positive().max(2_147_483_647).optional()),
  dari: z.preprocess(kosongJadiUndefined, tanggal.optional()),
  sampai: z.preprocess(kosongJadiUndefined, tanggal.optional()),
  halaman: z.preprocess(kosongJadiUndefined, z.coerce.number().int().positive().default(1)),
};

export interface PenyaringLog {
  pelaku?: number;
  aksi?: AksiAudit;
  objek?: string;
  idRekaman?: number;
  /** Tanggal kalender WIB `YYYY-MM-DD`, inklusif. */
  dari?: string;
  sampai?: string;
  halaman: number;
}

const LABEL_PENYARING: Record<keyof typeof skemaPenyaring, string> = {
  pelaku: "Pelaku",
  aksi: "Aksi",
  objek: "Objek",
  idRekaman: "ID rekaman",
  dari: "Tanggal dari",
  sampai: "Tanggal sampai",
  halaman: "Halaman",
};

/** Membaca penyaring dari `searchParams`. Penyaring yang tidak valid diabaikan dan namanya dikembalikan. */
export function bacaPenyaringLog(parameter: Record<string, string | string[] | undefined>): { penyaring: PenyaringLog; tidakValid: string[] } {
  const penyaring: Record<string, unknown> = {};
  const tidakValid: string[] = [];
  for (const [nama, skema] of Object.entries(skemaPenyaring) as [keyof typeof skemaPenyaring, z.ZodType][]) {
    const mentah = parameter[nama];
    const hasil = skema.safeParse(Array.isArray(mentah) ? mentah[0] : mentah);
    if (hasil.success) penyaring[nama] = hasil.data;
    else {
      tidakValid.push(LABEL_PENYARING[nama]);
      if (nama === "halaman") penyaring.halaman = 1;
    }
  }
  const hasil = penyaring as unknown as PenyaringLog;
  if (hasil.dari && hasil.sampai && hasil.dari > hasil.sampai) {
    tidakValid.push("Rentang tanggal");
    delete hasil.dari;
    delete hasil.sampai;
  }
  return { penyaring: hasil, tidakValid };
}

/** Batas waktu satu tanggal kalender WIB (UTC+7, tanpa musim panas). */
const awalHariWib = (t: string) => new Date(`${t}T00:00:00+07:00`);

/** Syarat penyaring (fungsi murni); `sampai` inklusif sampai akhir hari WIB. */
export function syaratPenyaringLog(p: PenyaringLog): Prisma.LogAuditWhereInput {
  const waktu: Prisma.DateTimeFilter = {};
  if (p.dari) waktu.gte = awalHariWib(p.dari);
  if (p.sampai) waktu.lt = new Date(awalHariWib(p.sampai).getTime() + 24 * 60 * 60 * 1000);
  return {
    ...(p.pelaku === undefined ? {} : { penggunaId: p.pelaku }),
    ...(p.aksi === undefined ? {} : { aksi: p.aksi }),
    ...(p.objek === undefined ? {} : { namaTabel: p.objek }),
    ...(p.idRekaman === undefined ? {} : { idRekaman: p.idRekaman }),
    ...(p.dari || p.sampai ? { dibuatPada: waktu } : {}),
  };
}

export interface BarisRincian {
  bidang: string;
  sebelum: string;
  sesudah: string;
}

const teksNilai = (nilai: unknown): string => {
  if (nilai === undefined || nilai === null) return "–";
  if (typeof nilai === "string") return nilai === "" ? "–" : nilai;
  return JSON.stringify(nilai);
};
const objek = (data: Prisma.JsonValue | null): Record<string, unknown> | null =>
  data !== null && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;

/**
 * Rincian perubahan untuk tampilan (fungsi murni): bila kedua sisi ada, hanya bidang yang berbeda;
 * bila hanya satu sisi (tambah atau hapus), seluruh bidangnya.
 */
export function rincianPerubahan(sebelum: Prisma.JsonValue | null, sesudah: Prisma.JsonValue | null): BarisRincian[] {
  const a = objek(sebelum);
  const b = objek(sesudah);
  const bidang = [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])];
  return bidang
    .map((k) => ({ bidang: k, sebelum: a ? teksNilai(a[k]) : "–", sesudah: b ? teksNilai(b[k]) : "–" }))
    .filter((r) => !(a && b) || r.sebelum !== r.sesudah);
}

// --- Baca -------------------------------------------------------------------------------------

export async function daftarLogAudit(lingkup: Prisma.LogAuditWhereInput, penyaring: PenyaringLog) {
  const where: Prisma.LogAuditWhereInput = { AND: [lingkup, syaratPenyaringLog(penyaring)] };
  const [jumlah, baris] = await Promise.all([
    prisma.logAudit.count({ where }),
    prisma.logAudit.findMany({
      where,
      orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
      skip: (penyaring.halaman - 1) * UKURAN_HALAMAN,
      take: UKURAN_HALAMAN,
      include: { pengguna: { select: { name: true } } },
    }),
  ]);
  return { jumlah, baris };
}

/** Pilihan penyaring pelaku dan objek, hanya dari entri yang terlihat oleh peran aktif. */
export async function opsiPenyaringLog(lingkup: Prisma.LogAuditWhereInput) {
  const [pelaku, objek] = await Promise.all([
    prisma.logAudit.groupBy({ by: ["penggunaId"], where: { AND: [lingkup, { penggunaId: { not: null } }] } }),
    prisma.logAudit.groupBy({ by: ["namaTabel"], where: lingkup, orderBy: { namaTabel: "asc" } }),
  ]);
  const pengguna = await prisma.pengguna.findMany({
    where: { id: { in: pelaku.flatMap((p) => (p.penggunaId === null ? [] : [p.penggunaId])) } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return { pelaku: pengguna, objek: objek.map((o) => o.namaTabel) };
}
