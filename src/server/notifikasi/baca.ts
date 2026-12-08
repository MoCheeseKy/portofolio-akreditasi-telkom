import "server-only";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { idWajib } from "@/lib/formulir";
import { ZONA_WAKTU } from "@/lib/tanggal";
import { catatAudit, LINGKUP_UMUM } from "@/server/audit/catat";

/** Notifikasi aplikasi milik pengguna (KF-PDK-04, UI-02). Setiap pengguna hanya membaca dan menandai miliknya. */

export const MAKS_NOTIFIKASI_TAMPIL = 20;

export interface BarisNotifikasi {
  id: number;
  judul: string;
  isi: string | null;
  tautan: string | null;
  /** Waktu dibuat untuk tampilan, misalnya "7 Des 2026 10.15". */
  waktu: string;
  dibaca: boolean;
}

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_WAKTU });

/** Notifikasi terbaru beserta jumlah yang belum dibaca. */
export async function daftarNotifikasi(penggunaId: number): Promise<{ belumDibaca: number; baris: BarisNotifikasi[] }> {
  const [belumDibaca, baris] = await Promise.all([
    prisma.notifikasi.count({ where: { penggunaId, dibacaPada: null } }),
    prisma.notifikasi.findMany({
      where: { penggunaId },
      orderBy: [{ dibuatPada: "desc" }, { id: "desc" }],
      take: MAKS_NOTIFIKASI_TAMPIL,
      select: { id: true, judul: true, isi: true, tautan: true, dibuatPada: true, dibacaPada: true },
    }),
  ]);
  return {
    belumDibaca,
    baris: baris.map((n) => ({
      id: n.id,
      judul: n.judul,
      isi: n.isi,
      tautan: n.tautan,
      waktu: formatWaktu.format(n.dibuatPada),
      dibaca: n.dibacaPada !== null,
    })),
  };
}

export const skemaTandaiDibaca = z.object({ id: idWajib("Notifikasi").optional() });

/**
 * SDD 10.2 `tandaiDibaca`: satu notifikasi (`id`) atau seluruh notifikasi belum dibaca milik pengguna, dengan
 * log audit UBAH per notifikasi di transaksi yang sama (AGENTS.md 7).
 */
export async function tandaiDibaca(pelaku: { penggunaId: number; peranAktif: string | null; alamatIp: string | null }, id?: number): Promise<number> {
  const { penggunaId } = pelaku;
  return prisma.$transaction(async (tx) => {
    const sasaran = await tx.notifikasi.findMany({
      where: { penggunaId, dibacaPada: null, ...(id === undefined ? {} : { id }) },
      select: { id: true },
    });
    if (sasaran.length === 0) return 0;
    const dibacaPada = new Date();
    await tx.notifikasi.updateMany({ where: { id: { in: sasaran.map((n) => n.id) } }, data: { dibacaPada } });
    for (const n of sasaran) {
      await catatAudit(tx, {
        ...pelaku,
        aksi: "UBAH",
        namaTabel: "notifikasi",
        idRekaman: n.id,
        lingkup: LINGKUP_UMUM,
        dataSebelum: { dibacaPada: null },
        dataSesudah: { dibacaPada: dibacaPada.toISOString() },
      });
    }
    return sasaran.length;
  });
}
