import "server-only";
import { isIP } from "node:net";

import type { AksiAudit, Prisma } from "@/generated/prisma/client";

/** Klien basis data: `prisma` biasa atau `tx` di dalam transaksi interaktif. */
type KlienAudit = Pick<Prisma.TransactionClient, "logAudit">;
type KlienLingkup = Pick<Prisma.TransactionClient, "prodi" | "kurikulum" | "mataKuliah" | "kelas">;

/**
 * Lingkup objek yang diubah (SDD 7.15, 9.3): menentukan siapa yang dapat membaca entri log.
 * `prodiId` terisi berarti `fakultasId` juga terisi (CHECK di basis data). Lingkup kosong berarti
 * data lintas fakultas, yang hanya dibaca Admin dan Penjamin Mutu seluruh data.
 */
export interface LingkupAudit {
  fakultasId: number | null;
  prodiId: number | null;
}

/** Data lintas fakultas: perguruan tinggi, periode, data referensi, akun tanpa homebase. */
export const LINGKUP_UMUM: LingkupAudit = { fakultasId: null, prodiId: null };

export const lingkupFakultas = (fakultasId: number): LingkupAudit => ({ fakultasId, prodiId: null });

const PILIH_PRODI = { select: { id: true, fakultasId: true } } as const;
const dariProdi = (prodi: { id: number; fakultasId: number }): LingkupAudit => ({ fakultasId: prodi.fakultasId, prodiId: prodi.id });

/*
 * Penurunan lingkup dari objek induk. Dipanggil dengan `tx` sebelum objeknya dihapus. Objek yang
 * tidak ditemukan menghasilkan LINGKUP_UMUM agar pencatatan tidak pernah menggagalkan mutasi.
 */
/** `prodiId` kosong (misalnya dosen tanpa homebase) menghasilkan LINGKUP_UMUM. */
export async function lingkupProdi(db: KlienLingkup, prodiId: number | null): Promise<LingkupAudit> {
  if (prodiId === null) return LINGKUP_UMUM;
  const prodi = await db.prodi.findUnique({ where: { id: prodiId }, ...PILIH_PRODI });
  return prodi ? dariProdi(prodi) : LINGKUP_UMUM;
}

export async function lingkupKurikulum(db: KlienLingkup, kurikulumId: number): Promise<LingkupAudit> {
  const kurikulum = await db.kurikulum.findUnique({ where: { id: kurikulumId }, select: { prodi: PILIH_PRODI } });
  return kurikulum ? dariProdi(kurikulum.prodi) : LINGKUP_UMUM;
}

export async function lingkupMataKuliah(db: KlienLingkup, mataKuliahId: number): Promise<LingkupAudit> {
  const mataKuliah = await db.mataKuliah.findUnique({ where: { id: mataKuliahId }, select: { kurikulum: { select: { prodi: PILIH_PRODI } } } });
  return mataKuliah ? dariProdi(mataKuliah.kurikulum.prodi) : LINGKUP_UMUM;
}

export async function lingkupKelas(db: KlienLingkup, kelasId: number): Promise<LingkupAudit> {
  const kelas = await db.kelas.findUnique({
    where: { id: kelasId },
    select: { mataKuliah: { select: { kurikulum: { select: { prodi: PILIH_PRODI } } } } },
  });
  return kelas ? dariProdi(kelas.mataKuliah.kurikulum.prodi) : LINGKUP_UMUM;
}

/** Pelaku perubahan: pengguna, peran aktifnya (kunci cookie, misalnya "KAPRODI:prodi=1"), dan alamat IP permintaan. */
export interface Aktor {
  penggunaId: number;
  peranAktif: string;
  /** Isi header `x-forwarded-for` atau `x-real-ip` (KF-PDK-01); disaring `alamatIpValid` saat dicatat. */
  alamatIp?: string | null;
}

export interface EntriAudit {
  penggunaId: number | null;
  /** Peran dan lingkup saat aksi dilakukan, misalnya "KAPRODI:prodi=1". */
  peranAktif?: string | null;
  aksi: AksiAudit;
  namaTabel: string;
  idRekaman: number;
  /** Wajib diisi agar entri dapat dibaca sesuai lingkup peran; `LINGKUP_UMUM` untuk data lintas fakultas. */
  lingkup: LingkupAudit;
  dataSebelum?: Prisma.InputJsonValue;
  dataSesudah?: Prisma.InputJsonValue;
  /** Wajib untuk KEMBALIKAN dan BUKA_KUNCI (CHECK di basis data). */
  alasan?: string;
  alamatIp?: string | null;
}

/**
 * Mencatat satu baris log audit (SDD 7.15, 11.2). Panggil dengan `tx` di transaksi yang sama
 * dengan mutasinya. Jangan pernah menyertakan kata sandi atau token pada `dataSebelum`/`dataSesudah`.
 */
export async function catatAudit(db: KlienAudit, entri: EntriAudit): Promise<void> {
  await db.logAudit.create({
    data: {
      penggunaId: entri.penggunaId,
      peranAktif: entri.peranAktif ?? null,
      aksi: entri.aksi,
      namaTabel: entri.namaTabel,
      idRekaman: entri.idRekaman,
      fakultasId: entri.lingkup.fakultasId,
      prodiId: entri.lingkup.prodiId,
      dataSebelum: entri.dataSebelum,
      dataSesudah: entri.dataSesudah,
      alasan: entri.alasan,
      alamatIp: alamatIpValid(entri.alamatIp),
    },
  });
}

/** Kolom `alamat_ip` bertipe inet: hanya alamat IPv4/IPv6 yang valid yang disimpan. */
export function alamatIpValid(alamat: string | null | undefined): string | null {
  const pertama = alamat?.split(",")[0]?.trim();
  return pertama && isIP(pertama) ? pertama : null;
}

/** Salinan data rekaman untuk `data_sebelum`/`data_sesudah` log audit (tanggal menjadi teks ISO). */
export function keJson(data: object): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;
}
