import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { catatAudit, LINGKUP_UMUM } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { hashKataSandi, verifikasiKataSandi } from "./hash";

/*
 * Penyimpanan kata sandi di luar alur Better Auth (SDD 7.16 butir 1 dan 13): Admin menetapkan kata sandi
 * dosen, dan setiap pengguna dapat mengubah kata sandinya sendiri (KF-AUT-11). Nilai kata sandi tidak
 * pernah dicatat di log audit.
 */

/** Menulis hash Argon2id ke akun kredensial Better Auth (provider `credential`, accountId = id pengguna). */
export async function simpanKataSandi(tx: Prisma.TransactionClient, penggunaId: number, kataSandi: string): Promise<void> {
  const password = await hashKataSandi(kataSandi);
  const akun = await tx.akunAuth.findFirst({ where: { userId: penggunaId, providerId: "credential" }, select: { id: true } });
  if (akun) await tx.akunAuth.update({ where: { id: akun.id }, data: { password } });
  else await tx.akunAuth.create({ data: { userId: penggunaId, accountId: String(penggunaId), providerId: "credential", password } });
}

export interface PelakuUbahKataSandi {
  penggunaId: number;
  /** Sesi yang sedang dipakai; tetap berlaku, sesi lain dicabut. */
  sesiId: number;
  peranAktif: string | null;
  alamatIp: string | null;
}

/**
 * KF-AUT-11: pengguna mengubah kata sandinya sendiri setelah memasukkan kata sandi saat ini. Sesi di
 * perangkat lain dicabut; sesi yang sedang dipakai tetap berlaku.
 */
export async function ubahKataSandiSendiri(pelaku: PelakuUbahKataSandi, kataSandiLama: string, kataSandiBaru: string): Promise<void> {
  const akun = await prisma.akunAuth.findFirst({
    where: { userId: pelaku.penggunaId, providerId: "credential" },
    select: { password: true },
  });
  // Verifikasi Argon2 di luar transaksi agar transaksi singkat.
  const benar = akun?.password ? await verifikasiKataSandi({ hash: akun.password, password: kataSandiLama }) : false;
  if (!benar) {
    const pesan = "Kata sandi saat ini salah. Periksa kembali, atau hubungi Admin bila Anda lupa kata sandi.";
    throw new GalatLayanan("KATA_SANDI_SALAH", pesan, { kataSandiLama: [pesan] });
  }

  await prisma.$transaction(async (tx) => {
    await simpanKataSandi(tx, pelaku.penggunaId, kataSandiBaru);
    await tx.sesi.deleteMany({ where: { userId: pelaku.penggunaId, id: { not: pelaku.sesiId } } });
    await catatAudit(tx, {
      penggunaId: pelaku.penggunaId,
      peranAktif: pelaku.peranAktif,
      aksi: "UBAH",
      namaTabel: "pengguna",
      lingkup: LINGKUP_UMUM,
      idRekaman: pelaku.penggunaId,
      dataSesudah: { kataSandi: "diubah oleh pengguna" },
      alamatIp: pelaku.alamatIp,
    });
  });
}
