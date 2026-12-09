import "server-only";
import { after } from "next/server";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import type { IsiNotifikasi } from "./messages";
import { kirimSurel, type Surel } from "@/server/infra/email";

/*
 * Pencatatan notifikasi aplikasi (KF-PDK-04; SDD 7.14). Keputusan pemilik produk (7 Desember 2026):
 * baris `notifikasi` ditulis di transaksi yang sama dengan aksinya. Surel notifikasi dimatikan karena akun
 * tidak lagi memiliki surel (KF-AUT-01 v1.2): `catatNotifikasi` selalu mengembalikan daftar surel kosong,
 * sehingga jalur pengiriman di bawah tidak mengirim apa pun sampai surel diaktifkan kembali.
 * Notifikasi tidak dicatat di log audit: isinya keluaran Sistem, bukan perubahan data oleh pengguna.
 */

type Klien = Prisma.TransactionClient | typeof prisma;

/**
 * Menulis satu notifikasi untuk setiap penerima aktif (tanpa duplikat dan tanpa `kecuali`, biasanya pelaku aksi).
 * Mengembalikan surel yang harus dikirim setelah transaksi berhasil; saat ini selalu kosong (lihat di atas).
 */
export async function catatNotifikasi(db: Klien, penerima: readonly number[], isi: IsiNotifikasi, kecuali?: number): Promise<Surel[]> {
  const id = [...new Set(penerima)].filter((p) => p !== kecuali);
  if (id.length === 0) return [];
  const pengguna = await db.pengguna.findMany({ where: { id: { in: id }, aktif: true }, select: { id: true } });
  if (pengguna.length === 0) return [];
  await db.notifikasi.createMany({ data: pengguna.map((p) => ({ penggunaId: p.id, judul: isi.judul, isi: isi.isi, tautan: isi.tautan })) });
  return [];
}

/** Mengirim surel satu per satu; mengembalikan jumlah yang gagal. Kegagalan dicatat tanpa isi surel. */
export async function kirimSurelNotifikasi(daftar: readonly Surel[]): Promise<number> {
  let gagal = 0;
  for (const s of daftar) {
    try {
      await kirimSurel(s);
    } catch (galat) {
      gagal++;
      console.error("Gagal mengirim surel notifikasi.", { subjek: s.subjek, galat: galat instanceof Error ? galat.message : galat });
    }
  }
  return gagal;
}

/** Mengirim surel setelah respons selesai (Server Action dan Route Handler), tanpa menahan pengguna. */
export function kirimSetelahRespons(daftar: readonly Surel[]): void {
  if (daftar.length === 0) return;
  after(async () => {
    await kirimSurelNotifikasi(daftar);
  });
}
