import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { labelPeriode } from "@/lib/format/periods";
import { tanggalHariIni } from "@/lib/format/date";
import type { Surel } from "@/server/infra/email";
import { catatNotifikasi } from "./service";
import { kaprodiAktif, koordinatorMk, pengampuKelas } from "./recipients";
import { pesanCqiMkJatuhTempo, pesanCqiProdiJatuhTempo, pesanTenggatNilai, sisaHari, tahapTenggat, type IsiNotifikasi } from "./messages";

/*
 * Pengingat terjadwal KF-PDK-04, dijalankan sekali sehari oleh `GET /api/cron/notifications` (keputusan pemilik
 * produk, 7 Desember 2026). Idempoten: notifikasi dengan judul yang sama untuk penerima yang sama tidak
 * dibuat ulang, sehingga menjalankan ulang pada hari yang sama atau hari berikutnya aman.
 */

type Klien = Prisma.TransactionClient | typeof prisma;

const STATUS_BELUM_SELESAI = ["DIRENCANAKAN", "BERJALAN"] as const;

/** Mencatat notifikasi hanya untuk penerima yang belum pernah menerima judul yang sama. */
async function catatSekali(db: Klien, penerima: readonly number[], isi: IsiNotifikasi): Promise<Surel[]> {
  if (penerima.length === 0) return [];
  const sudah = await db.notifikasi.findMany({ where: { penggunaId: { in: [...penerima] }, judul: isi.judul }, select: { penggunaId: true } });
  const terkirim = new Set(sudah.map((s) => s.penggunaId));
  return catatNotifikasi(
    db,
    penerima.filter((p) => !terkirim.has(p)),
    isi,
  );
}

export interface HasilTerjadwal {
  tenggat: number;
  cqi: number;
  surel: Surel[];
}

/** Pengingat tenggat input nilai (H-7, H-1) untuk kelas periode aktif yang nilainya belum diajukan. */
async function pengingatTenggat(db: Klien, periode: { id: number; tenggatNilai: Date | null; label: string }, hariIni: Date) {
  if (!periode.tenggatNilai) return { jumlah: 0, surel: [] as Surel[] };
  const sisa = sisaHari(hariIni, periode.tenggatNilai);
  const tahap = tahapTenggat(sisa);
  if (!tahap) return { jumlah: 0, surel: [] as Surel[] };

  const kelas = await db.kelas.findMany({
    where: { periodeAkademikId: periode.id, statusNilai: { in: ["DRAF", "DIKEMBALIKAN"] } },
    orderBy: [{ mataKuliah: { kode: "asc" } }, { kodeKelas: "asc" }],
    select: { id: true, kodeKelas: true, mataKuliahId: true, mataKuliah: { select: { kode: true, nama: true } } },
  });
  const portofolio = await db.portofolioMk.findMany({
    where: { periodeAkademikId: periode.id, mataKuliahId: { in: kelas.map((k) => k.mataKuliahId) } },
    select: { id: true, mataKuliahId: true },
  });
  const idPortofolio = new Map(portofolio.map((p) => [p.mataKuliahId, p.id]));

  let jumlah = 0;
  const surel: Surel[] = [];
  for (const k of kelas) {
    const konteks = {
      kelasId: k.id,
      kodeKelas: k.kodeKelas,
      kodeMk: k.mataKuliah.kode,
      namaMk: k.mataKuliah.nama,
      periode: periode.label,
      portofolioMkId: idPortofolio.get(k.mataKuliahId) ?? null,
    };
    const isi = pesanTenggatNilai(konteks, tahap, periode.tenggatNilai, sisa);
    const hasil = await catatSekali(db, await pengampuKelas(db, [k.id]), isi);
    jumlah += hasil.length;
    surel.push(...hasil);
  }
  return { jumlah, surel };
}

/**
 * CQI jatuh tempo: rencana Direncanakan atau Berjalan pada portofolio periode tepat sebelum periode aktif.
 * Rencana CQI mata kuliah ke Koordinator periode aktif (atau periode lama bila belum ditugaskan); rencana
 * perbaikan program studi ke Kaprodi aktif.
 */
async function pengingatCqi(db: Klien, aktif: { id: number; tanggalMulai: Date; label: string }) {
  const lama = await db.periodeAkademik.findFirst({
    where: { tanggalMulai: { lt: aktif.tanggalMulai } },
    orderBy: { tanggalMulai: "desc" },
    select: { id: true, tahunAjaran: true, semester: true },
  });
  if (!lama) return { jumlah: 0, surel: [] as Surel[] };
  const periodeLama = labelPeriode(lama);
  const status = { in: [...STATUS_BELUM_SELESAI] };

  const [mk, prodi] = await Promise.all([
    db.portofolioMk.findMany({
      where: { periodeAkademikId: lama.id, cqiMk: { some: { status } } },
      orderBy: { mataKuliah: { kode: "asc" } },
      select: {
        id: true,
        mataKuliahId: true,
        mataKuliah: { select: { kode: true, nama: true } },
        _count: { select: { cqiMk: { where: { status } } } },
      },
    }),
    db.portofolioProdi.findMany({
      where: { periodeAkademikId: lama.id, cqiProdi: { some: { status } } },
      orderBy: { id: "asc" },
      select: {
        id: true,
        prodiId: true,
        angkatan: true,
        kurikulum: { select: { kode: true } },
        _count: { select: { cqiProdi: { where: { status } } } },
      },
    }),
  ]);

  let jumlah = 0;
  const surel: Surel[] = [];
  for (const p of mk) {
    const sekarang = await koordinatorMk(db, p.mataKuliahId, aktif.id);
    const penerima = sekarang.length > 0 ? sekarang : await koordinatorMk(db, p.mataKuliahId, lama.id);
    // Tindak lanjut dicatat dari portofolio periode aktif (KF-PMK-14) bila sudah dibuat.
    const baru = await db.portofolioMk.findFirst({ where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: aktif.id }, select: { id: true } });
    const isi = pesanCqiMkJatuhTempo(
      { kodeMk: p.mataKuliah.kode, namaMk: p.mataKuliah.nama, periodeLama, periodeAktif: aktif.label, jumlah: p._count.cqiMk },
      `/course-portfolios/${baru?.id ?? p.id}?bagian=cqi`,
    );
    const hasil = await catatSekali(db, penerima, isi);
    jumlah += hasil.length;
    surel.push(...hasil);
  }
  for (const p of prodi) {
    const isi = pesanCqiProdiJatuhTempo({
      id: p.id,
      kurikulum: p.kurikulum.kode,
      angkatan: p.angkatan,
      periodeLama,
      periodeAktif: aktif.label,
      jumlah: p._count.cqiProdi,
    });
    const hasil = await catatSekali(db, await kaprodiAktif(db, p.prodiId), isi);
    jumlah += hasil.length;
    surel.push(...hasil);
  }
  return { jumlah, surel };
}

/** Menjalankan seluruh pengingat terjadwal; surel dikembalikan untuk dikirim pemanggil setelah commit. */
export async function catatPengingatTerjadwal(db: Klien, sekarang: Date = new Date()): Promise<HasilTerjadwal> {
  const aktif = await db.periodeAkademik.findFirst({
    where: { aktif: true, ditutup: false },
    select: { id: true, tahunAjaran: true, semester: true, tanggalMulai: true, tenggatNilai: true },
  });
  if (!aktif) return { tenggat: 0, cqi: 0, surel: [] };
  const periode = { ...aktif, label: labelPeriode(aktif) };
  const tenggat = await pengingatTenggat(db, periode, tanggalHariIni(sekarang));
  const cqi = await pengingatCqi(db, periode);
  return { tenggat: tenggat.jumlah, cqi: cqi.jumlah, surel: [...tenggat.surel, ...cqi.surel] };
}
