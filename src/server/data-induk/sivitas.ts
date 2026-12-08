import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { StatusMahasiswa } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { bilanganBulat, idOpsional, idWajib, teksOpsional, teksWajib } from "@/lib/formulir";
import { POLA_KODE_DOSEN } from "@/lib/identitas-masuk";
import { skemaKataSandiBaru } from "@/lib/kata-sandi";
import { catatAudit, lingkupProdi, type Aktor } from "@/server/audit/catat";
import { simpanKataSandi } from "@/server/auth/kata-sandi";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/galat";

/*
 * Data induk sivitas (SDD 5.5, 5.7, 5.8; KF-DI-01, 02): dosen beserta akun penggunanya, dan
 * mahasiswa. Keputusan pemilik produk (7 Desember 2026, KF-AUT-01 dan KF-AUT-03 v1.2): dosen masuk
 * dengan kode dosen; surel tidak dipakai; Admin menetapkan kata sandi awal dan mengatur ulang kata
 * sandi. Menonaktifkan dosen hanya mencabut peran dosennya, akun tetap dapat masuk.
 */

const kataSandiOpsional = z
  .string()
  .optional()
  .transform((nilai) => (nilai ? nilai : null));

export const skemaDosen = z
  .object({
    id: idOpsional,
    nama: teksWajib("Nama", 150),
    kode: z
      .string("Kode dosen wajib diisi.")
      .trim()
      .min(1, "Kode dosen wajib diisi.")
      .toUpperCase()
      .pipe(z.string().regex(POLA_KODE_DOSEN, "Kode dosen berisi 2–10 huruf atau angka, misalnya JTI.")),
    nip: teksOpsional("NIP", 30),
    nidn: teksOpsional("NIDN", 20),
    prodiId: idOpsional,
    /** Kata sandi awal; wajib saat menambah dosen, diabaikan saat mengubah. */
    kataSandi: kataSandiOpsional,
  })
  .superRefine((data, ctx) => {
    if (data.id !== null) return;
    if (data.kataSandi === null) {
      ctx.addIssue({ code: "custom", path: ["kataSandi"], message: "Kata sandi awal wajib diisi." });
      return;
    }
    const hasil = skemaKataSandiBaru.safeParse(data.kataSandi);
    for (const isu of hasil.error?.issues ?? []) ctx.addIssue({ code: "custom", path: ["kataSandi"], message: isu.message });
  });

export const skemaKataSandiDosen = z.object({
  id: idWajib("Dosen"),
  kataSandi: z.string("Kata sandi baru wajib diisi.").min(1, "Kata sandi baru wajib diisi.").pipe(skemaKataSandiBaru),
});

export const skemaMahasiswa = z.object({
  id: idOpsional,
  nim: teksWajib("NIM", 20),
  nama: teksWajib("Nama", 150),
  kurikulumId: idWajib("Kurikulum"),
  angkatan: bilanganBulat("Angkatan", 2000, 2100),
  status: z.enum(StatusMahasiswa, "Status wajib dipilih."),
});

export type MasukanDosen = z.output<typeof skemaDosen>;
export type MasukanMahasiswa = z.output<typeof skemaMahasiswa>;

const galatTidakDitemukan = (label: string) => new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

const galatGanda = (bidang: string, pesan: string) => new GalatLayanan("DATA_GANDA", pesan, { [bidang]: [pesan] });

// --- Baca -------------------------------------------------------------------------------------

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export function daftarDosen(fakultasId: number | null) {
  return prisma.dosen.findMany({
    where: fakultasId === null ? {} : { prodi: { fakultasId } },
    orderBy: [{ aktif: "desc" }, { nama: "asc" }],
    select: {
      id: true,
      kode: true,
      nip: true,
      nidn: true,
      nama: true,
      aktif: true,
      prodi: { select: { id: true, nama: true } },
      pengguna: { select: { akunAuth: { where: { providerId: "credential" }, select: { id: true } } } },
    },
  });
}

export function daftarMahasiswa(fakultasId: number | null) {
  return prisma.mahasiswa.findMany({
    where: fakultasId === null ? {} : { prodi: { fakultasId } },
    orderBy: [{ angkatan: "desc" }, { nim: "asc" }],
    select: {
      id: true,
      nim: true,
      nama: true,
      angkatan: true,
      status: true,
      prodi: { select: { nama: true } },
      kurikulum: { select: { id: true, nama: true } },
    },
  });
}

// --- Dosen ------------------------------------------------------------------------------------

/** Memastikan NIP dan kode (juga sebagai nama pengguna) belum dipakai rekaman lain, dengan pesan per bidang. */
async function periksaDosenGanda(tx: Prisma.TransactionClient, data: MasukanDosen, penggunaId: number | null) {
  const [pengguna, nip, kode] = await Promise.all([
    tx.pengguna.findUnique({ where: { namaPengguna: data.kode }, select: { id: true } }),
    data.nip ? tx.dosen.findUnique({ where: { nip: data.nip }, select: { id: true } }) : null,
    tx.dosen.findUnique({ where: { kode: data.kode }, select: { id: true } }),
  ]);
  if ((kode && kode.id !== data.id) || (pengguna && pengguna.id !== penggunaId)) {
    throw galatGanda("kode", `Kode ${data.kode} sudah dipakai akun lain. Gunakan kode lain.`);
  }
  if (nip && nip.id !== data.id) throw galatGanda("nip", `NIP ${data.nip} sudah terdaftar pada dosen lain.`);
}

/**
 * Menambah dosen beserta akun penggunanya, atau mengubahnya. Nama pengguna akun selalu sama dengan
 * kode dosen. Surel akun hanya kunci internal Better Auth (acak, domain `.invalid`) dan tidak pernah
 * ditampilkan. Kata sandi tidak pernah dicatat di log audit.
 */
export async function simpanDosen(aktor: Aktor, data: MasukanDosen): Promise<void> {
  const { id, kataSandi, ...isiDosen } = data;
  try {
    await prisma.$transaction(async (tx) => {
      if (id === null) {
        await periksaDosenGanda(tx, data, null);
        const pengguna = await tx.pengguna.create({
          data: { name: data.nama, namaPengguna: data.kode, email: `${randomUUID()}@akun.invalid` },
        });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "pengguna",
          lingkup: await lingkupProdi(tx, isiDosen.prodiId),
          idRekaman: pengguna.id,
          dataSesudah: { nama: pengguna.name, namaPengguna: pengguna.namaPengguna },
        });
        await simpanKataSandi(tx, pengguna.id, kataSandi!);
        const dosen = await tx.dosen.create({ data: { ...isiDosen, penggunaId: pengguna.id } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "dosen",
          lingkup: await lingkupProdi(tx, dosen.prodiId),
          idRekaman: dosen.id,
          dataSesudah: keJson(dosen),
        });
        return;
      }

      const lama = await tx.dosen.findUnique({ where: { id }, include: { pengguna: true } });
      if (!lama) throw galatTidakDitemukan("Dosen");
      await periksaDosenGanda(tx, data, lama.penggunaId);

      const { pengguna: penggunaLama, ...dosenLama } = lama;
      const dosen = await tx.dosen.update({ where: { id }, data: isiDosen });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "dosen",
        lingkup: await lingkupProdi(tx, dosen.prodiId),
        idRekaman: id,
        dataSebelum: keJson(dosenLama),
        dataSesudah: keJson(dosen),
      });
      if (penggunaLama.name !== data.nama || penggunaLama.namaPengguna !== data.kode) {
        await tx.pengguna.update({ where: { id: lama.penggunaId }, data: { name: data.nama, namaPengguna: data.kode } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "UBAH",
          namaTabel: "pengguna",
          lingkup: await lingkupProdi(tx, dosen.prodiId),
          idRekaman: lama.penggunaId,
          dataSebelum: { nama: penggunaLama.name, namaPengguna: penggunaLama.namaPengguna },
          dataSesudah: { nama: data.nama, namaPengguna: data.kode },
        });
      }
    });
  } catch (galat) {
    // Cadangan bila dua permintaan menyimpan data yang sama bersamaan.
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("DATA_GANDA", "Kode dosen atau NIP sudah dipakai. Periksa kembali isian Anda.");
    }
    throw galat;
  }
}

/**
 * KF-AUT-03 v1.2: Admin menetapkan kata sandi baru dosen. Seluruh sesi dosen itu dicabut dan
 * penguncian akun dibuka. Log audit hanya mencatat bahwa kata sandi diatur ulang, bukan nilainya.
 */
export async function aturKataSandiDosen(aktor: Aktor, id: number, kataSandi: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const dosen = await tx.dosen.findUnique({ where: { id }, select: { penggunaId: true, prodiId: true } });
    if (!dosen) throw galatTidakDitemukan("Dosen");
    await simpanKataSandi(tx, dosen.penggunaId, kataSandi);
    await tx.sesi.deleteMany({ where: { userId: dosen.penggunaId } });
    await tx.pengguna.update({ where: { id: dosen.penggunaId }, data: { gagalMasuk: 0, terkunciSampai: null } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "pengguna",
      lingkup: await lingkupProdi(tx, dosen.prodiId),
      idRekaman: dosen.penggunaId,
      dataSesudah: { kataSandi: "diatur ulang oleh Admin" },
    });
  });
}

/** KF-DI-02: hanya rekaman dosen yang dinonaktifkan; akun penggunanya tetap aktif. */
export async function aturStatusDosen(aktor: Aktor, id: number, aktif: boolean) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.dosen.findUnique({ where: { id }, select: { aktif: true, prodiId: true } });
    if (!lama) throw galatTidakDitemukan("Dosen");
    if (lama.aktif === aktif) return;
    await tx.dosen.update({ where: { id }, data: { aktif } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "dosen",
      lingkup: await lingkupProdi(tx, lama.prodiId),
      idRekaman: id,
      dataSebelum: { aktif: lama.aktif },
      dataSesudah: { aktif },
    });
  });
}

// --- Mahasiswa --------------------------------------------------------------------------------

/** Program studi mahasiswa selalu mengikuti kurikulumnya. */
export async function simpanMahasiswa(aktor: Aktor, data: MasukanMahasiswa) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      const kurikulum = await tx.kurikulum.findUnique({ where: { id: isi.kurikulumId }, select: { prodiId: true, aktif: true } });
      if (!kurikulum) throw galatTidakDitemukan("Kurikulum");
      const nim = await tx.mahasiswa.findUnique({ where: { nim: isi.nim }, select: { id: true } });
      if (nim && nim.id !== id) throw galatGanda("nim", `NIM ${isi.nim} sudah terdaftar.`);
      const nilai = { ...isi, prodiId: kurikulum.prodiId };

      if (id === null) {
        if (!kurikulum.aktif) {
          throw new GalatLayanan(
            "KURIKULUM_NONAKTIF",
            "Mahasiswa baru tidak dapat ditambahkan ke kurikulum nonaktif. Aktifkan kurikulum itu lebih dulu atau pilih yang lain.",
            { kurikulumId: ["Kurikulum ini nonaktif."] },
          );
        }
        const baru = await tx.mahasiswa.create({ data: nilai });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "mahasiswa",
          lingkup: await lingkupProdi(tx, baru.prodiId),
          idRekaman: baru.id,
          dataSesudah: keJson(baru),
        });
        return baru;
      }

      const lama = await tx.mahasiswa.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Mahasiswa");
      const baru = await tx.mahasiswa.update({ where: { id }, data: nilai });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "mahasiswa",
        lingkup: await lingkupProdi(tx, baru.prodiId),
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) throw galatGanda("nim", `NIM ${isi.nim} sudah terdaftar.`);
    throw galat;
  }
}
