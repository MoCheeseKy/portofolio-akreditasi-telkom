import "server-only";
import { z } from "zod";

import { SifatMk } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { bilanganBulat, teksWajib } from "@/lib/form";
import type { BarisImpor } from "@/lib/imports/table";
import { catatAudit, type Aktor } from "@/server/audit/record";
import { keJson } from "@/server/errors";
import { galatLingkup, GalatBaris, kodeImpor, prosesBaris, type HasilBaris } from "./process";

/*
 * Impor mahasiswa dan mata kuliah (KF-DI-03 s.d. 05, SRS 9.2). Data yang sudah ada dicocokkan dengan
 * kunci alami dan diperbarui. Admin fakultas hanya dapat mengimpor data pada fakultasnya: baris di
 * luar lingkup gagal dengan alasannya (SDD 9.2).
 */

/** Kurikulum menurut kode untuk semua kode pada berkas, sekali kueri. */
async function petaKurikulum(baris: readonly BarisImpor[]) {
  const kode = [...new Set(baris.map((b) => (b.isi.kode_kurikulum ?? "").trim().toUpperCase()).filter(Boolean))];
  const daftar = await prisma.kurikulum.findMany({
    where: { kode: { in: kode } },
    select: { id: true, kode: true, aktif: true, prodiId: true, prodi: { select: { kode: true, fakultasId: true } } },
  });
  return new Map(daftar.map((k) => [k.kode, k]));
}

// --- Mahasiswa --------------------------------------------------------------------------------

const skemaBarisMahasiswa = z.object({
  nim: teksWajib("NIM", 20),
  nama: teksWajib("Nama", 150),
  kode_prodi: kodeImpor("Kode program studi"),
  kode_kurikulum: kodeImpor("Kode kurikulum"),
  angkatan: bilanganBulat("Angkatan", 2000, 2100),
});

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export async function imporMahasiswa(aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) {
  const kurikulum = await petaKurikulum(baris);

  return prosesBaris(baris, skemaBarisMahasiswa, (isi) => isi.nim ?? "", async (data) => {
    const kur = kurikulum.get(data.kode_kurikulum);
    if (!kur) throw new GalatBaris(`Kode kurikulum ${data.kode_kurikulum} tidak dikenal. Periksa tab Kurikulum pada Data Induk.`);
    if (kur.prodi.kode !== data.kode_prodi) {
      throw new GalatBaris(`Kurikulum ${kur.kode} milik program studi ${kur.prodi.kode}, bukan ${data.kode_prodi}.`);
    }
    if (fakultasId !== null && kur.prodi.fakultasId !== fakultasId) throw galatLingkup(`Program studi ${kur.prodi.kode}`);

    const isi = { nama: data.nama, prodiId: kur.prodiId, kurikulumId: kur.id, angkatan: data.angkatan };
    return prisma.$transaction(async (tx): Promise<HasilBaris> => {
      const lama = await tx.mahasiswa.findUnique({ where: { nim: data.nim }, include: { prodi: { select: { fakultasId: true } } } });

      if (!lama) {
        if (!kur.aktif) throw new GalatBaris(`Kurikulum ${kur.kode} nonaktif sehingga tidak dapat menerima mahasiswa baru.`);
        const baru = await tx.mahasiswa.create({ data: { nim: data.nim, ...isi } });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "mahasiswa", lingkup: { fakultasId: kur.prodi.fakultasId, prodiId: kur.prodiId }, idRekaman: baru.id, dataSesudah: keJson(baru) });
        return "ditambah";
      }

      const { prodi, ...dataLama } = lama;
      if (fakultasId !== null && prodi.fakultasId !== fakultasId) throw galatLingkup(`Mahasiswa ${data.nim}`);
      if (lama.nama === isi.nama && lama.kurikulumId === isi.kurikulumId && lama.angkatan === isi.angkatan) return "tidakBerubah";
      // Status mahasiswa tidak ada di templat sehingga tidak diubah oleh impor.
      const baru = await tx.mahasiswa.update({ where: { id: lama.id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "mahasiswa",
        lingkup: { fakultasId: kur.prodi.fakultasId, prodiId: kur.prodiId },
        idRekaman: lama.id,
        dataSebelum: keJson(dataLama),
        dataSesudah: keJson(baru),
      });
      return "diperbarui";
    });
  });
}

// --- Mata kuliah ------------------------------------------------------------------------------

const skemaBarisMataKuliah = z.object({
  kode_kurikulum: kodeImpor("Kode kurikulum"),
  kode_mk: kodeImpor("Kode mata kuliah"),
  nama_mk: teksWajib("Nama mata kuliah", 150),
  sks: bilanganBulat("SKS", 1, 24),
  semester: bilanganBulat("Semester", 1, 14),
  sifat: z
    .string()
    .optional()
    .transform((nilai) => nilai?.trim().toUpperCase() || null)
    .pipe(z.enum(SifatMk, "Sifat harus WAJIB atau PILIHAN.").nullable()),
});

export async function imporMataKuliah(aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) {
  const kurikulum = await petaKurikulum(baris);

  return prosesBaris(
    baris,
    skemaBarisMataKuliah,
    (isi) => `${isi.kode_kurikulum ?? ""} ${isi.kode_mk ?? ""}`.trim(),
    async (data) => {
      const kur = kurikulum.get(data.kode_kurikulum);
      if (!kur) throw new GalatBaris(`Kode kurikulum ${data.kode_kurikulum} tidak dikenal. Periksa tab Kurikulum pada Data Induk.`);
      if (fakultasId !== null && kur.prodi.fakultasId !== fakultasId) throw galatLingkup(`Kurikulum ${kur.kode}`);

      return prisma.$transaction(async (tx): Promise<HasilBaris> => {
        const lama = await tx.mataKuliah.findUnique({ where: { kurikulumId_kode: { kurikulumId: kur.id, kode: data.kode_mk } } });
        const isi = { nama: data.nama_mk, sks: data.sks, semesterKe: data.semester };

        if (!lama) {
          if (!kur.aktif) throw new GalatBaris(`Kurikulum ${kur.kode} nonaktif sehingga tidak dapat menerima mata kuliah baru.`);
          const baru = await tx.mataKuliah.create({
            data: { kurikulumId: kur.id, kode: data.kode_mk, ...isi, sifat: data.sifat ?? "WAJIB" },
          });
          await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "mata_kuliah", lingkup: { fakultasId: kur.prodi.fakultasId, prodiId: kur.prodiId }, idRekaman: baru.id, dataSesudah: keJson(baru) });
          return "ditambah";
        }

        const sifat = data.sifat ?? lama.sifat;
        if (lama.nama === isi.nama && lama.sks === isi.sks && lama.semesterKe === isi.semesterKe && lama.sifat === sifat) {
          return "tidakBerubah";
        }
        const baru = await tx.mataKuliah.update({ where: { id: lama.id }, data: { ...isi, sifat } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "UBAH",
          namaTabel: "mata_kuliah",
          lingkup: { fakultasId: kur.prodi.fakultasId, prodiId: kur.prodiId },
          idRekaman: lama.id,
          dataSebelum: keJson(lama),
          dataSesudah: keJson(baru),
        });
        return "diperbarui";
      });
    },
  );
}
