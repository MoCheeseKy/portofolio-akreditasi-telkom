import "server-only";
import { z } from "zod";

import { PeranPengampu, StatusPeserta } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { idOpsional, idWajib, kodeWajib } from "@/lib/form";
import { labelPeriode } from "@/lib/periods";
import { catatAudit, lingkupKelas, lingkupMataKuliah, type Aktor } from "@/server/audit/record";
import { apakahDuplikat, GalatLayanan, keJson } from "@/server/errors";
import { hitungUlangPortofolioTerbuka } from "@/server/grades/calculate";
import { pastikanPortofolioMk, rapikanPortofolioMk } from "@/server/course-portfolios/create";

/*
 * Data induk kelas (SDD 5.11–5.13; KF-DI-01, 02, 06): kelas, dosen pengampu, dan peserta kelas.
 * Kelas tidak memiliki status aktif, sehingga hanya kelas yang masih kosong yang boleh dihapus
 * (belum dirujuk portofolio, KF-DI-02). Data pada periode yang ditutup dan pada Portofolio Mata
 * Kuliah yang sudah dikunci hanya dapat dibaca.
 */

export const skemaKelas = z.object({
  id: idOpsional,
  mataKuliahId: idWajib("Mata kuliah"),
  periodeAkademikId: idWajib("Periode akademik"),
  kodeKelas: kodeWajib("Kode kelas"),
});

export const skemaPengampu = z.object({
  kelasId: idWajib("Kelas"),
  dosenId: idWajib("Dosen"),
  peran: z.enum(PeranPengampu, "Peran pengampu wajib dipilih."),
});

/** NIM dipisahkan baris baru, spasi, koma, atau titik koma; duplikat diabaikan. */
export const skemaPeserta = z.object({
  kelasId: idWajib("Kelas"),
  daftarNim: z
    .string("Isi paling sedikit satu NIM.")
    .transform((teks) => [...new Set(teks.split(/[\s,;]+/).filter(Boolean))])
    .pipe(z.array(z.string().max(20, "NIM paling banyak 20 karakter.")).min(1, "Isi paling sedikit satu NIM.").max(500, "Paling banyak 500 NIM sekali tambah.")),
});

export const skemaStatusPeserta = z.enum(StatusPeserta);

export type MasukanKelas = z.output<typeof skemaKelas>;
export type MasukanPengampu = z.output<typeof skemaPengampu>;

const galatTidakDitemukan = (label: string) =>
  new GalatLayanan("TIDAK_DITEMUKAN", `${label} tidak ditemukan. Muat ulang halaman, lalu coba lagi.`);

// --- Baca -------------------------------------------------------------------------------------

/** `fakultasId` dari lingkup Admin fakultas; kosong berarti seluruh fakultas. */
export function daftarKelas(fakultasId: number | null, periodeId: number | null) {
  return prisma.kelas.findMany({
    where: {
      ...(periodeId === null ? {} : { periodeAkademikId: periodeId }),
      ...(fakultasId === null ? {} : { mataKuliah: { kurikulum: { prodi: { fakultasId } } } }),
    },
    orderBy: [{ mataKuliah: { kode: "asc" } }, { kodeKelas: "asc" }],
    select: {
      id: true,
      kodeKelas: true,
      statusNilai: true,
      mataKuliah: { select: { id: true, kode: true, nama: true } },
      periodeAkademik: { select: { id: true, tahunAjaran: true, semester: true, ditutup: true } },
      kelasDosen: { orderBy: { peran: "asc" }, select: { peran: true, dosen: { select: { nama: true, kode: true } } } },
      _count: { select: { kelasMahasiswa: true, dokumen: true } },
    },
  });
}

export function ambilKelas(id: number) {
  return prisma.kelas.findUnique({
    where: { id },
    select: {
      id: true,
      kodeKelas: true,
      statusNilai: true,
      mataKuliah: { select: { id: true, kode: true, nama: true, kurikulum: { select: { prodi: { select: { nama: true } } } } } },
      periodeAkademik: { select: { id: true, tahunAjaran: true, semester: true, ditutup: true } },
      kelasDosen: {
        orderBy: [{ peran: "asc" }, { dosen: { nama: "asc" } }],
        select: { peran: true, dosen: { select: { id: true, nama: true, kode: true, nip: true } } },
      },
      kelasMahasiswa: {
        orderBy: { mahasiswa: { nim: "asc" } },
        select: {
          id: true,
          status: true,
          mahasiswa: { select: { nim: true, nama: true, angkatan: true, prodi: { select: { nama: true } } } },
        },
      },
    },
  });
}

// --- Pemeriksaan status -----------------------------------------------------------------------

/** Menolak perubahan bila periodenya ditutup (KF-DI-06) atau portofolionya sudah dikunci. */
export async function periksaBolehDiubah(tx: Prisma.TransactionClient, mataKuliahId: number, periodeId: number) {
  const [periode, portofolio] = await Promise.all([
    tx.periodeAkademik.findUnique({ where: { id: periodeId }, select: { tahunAjaran: true, semester: true, ditutup: true } }),
    tx.portofolioMk.findFirst({ where: { mataKuliahId, periodeAkademikId: periodeId, status: "DIKUNCI" }, select: { id: true } }),
  ]);
  if (!periode) throw galatTidakDitemukan("Periode akademik");
  if (periode.ditutup) {
    throw new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(periode)} sudah ditutup sehingga data kelasnya hanya dapat dibaca (KF-DI-06).`,
    );
  }
  if (portofolio) {
    throw new GalatLayanan(
      "PORTOFOLIO_DIKUNCI",
      "Portofolio Mata Kuliah untuk mata kuliah dan periode ini sudah dikunci sehingga data kelasnya hanya dapat dibaca.",
    );
  }
}

async function kelasUntukDiubah(tx: Prisma.TransactionClient, kelasId: number) {
  const kelas = await tx.kelas.findUnique({
    where: { id: kelasId },
    select: { mataKuliahId: true, periodeAkademikId: true },
  });
  if (!kelas) throw galatTidakDitemukan("Kelas");
  await periksaBolehDiubah(tx, kelas.mataKuliahId, kelas.periodeAkademikId);
  return kelas;
}

/** Kelas kosong: belum memiliki peserta dan dokumen, dan nilainya belum pernah diajukan. */
async function kelasMasihKosong(tx: Prisma.TransactionClient, kelasId: number) {
  const kelas = await tx.kelas.findUnique({
    where: { id: kelasId },
    select: { statusNilai: true, _count: { select: { kelasMahasiswa: true, dokumen: true } } },
  });
  if (!kelas) throw galatTidakDitemukan("Kelas");
  return kelas.statusNilai === "DRAF" && kelas._count.kelasMahasiswa === 0 && kelas._count.dokumen === 0;
}

// --- Kelas ------------------------------------------------------------------------------------

export async function simpanKelas(aktor: Aktor, data: MasukanKelas) {
  const { id, ...isi } = data;
  try {
    return await prisma.$transaction(async (tx) => {
      const mataKuliah = await tx.mataKuliah.findUnique({ where: { id: isi.mataKuliahId }, select: { aktif: true } });
      if (!mataKuliah) throw galatTidakDitemukan("Mata kuliah");
      await periksaBolehDiubah(tx, isi.mataKuliahId, isi.periodeAkademikId);

      if (id === null) {
        if (!mataKuliah.aktif) {
          throw new GalatLayanan(
            "MATA_KULIAH_NONAKTIF",
            "Kelas baru tidak dapat ditambahkan ke mata kuliah nonaktif. Aktifkan mata kuliah itu lebih dulu atau pilih yang lain.",
            { mataKuliahId: ["Mata kuliah ini nonaktif."] },
          );
        }
        const baru = await tx.kelas.create({ data: isi });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "kelas", lingkup: await lingkupMataKuliah(tx, baru.mataKuliahId), idRekaman: baru.id, dataSesudah: keJson(baru) });
        await pastikanPortofolioMk(tx, aktor, baru.mataKuliahId, baru.periodeAkademikId);
        return baru;
      }

      const lama = await tx.kelas.findUnique({ where: { id } });
      if (!lama) throw galatTidakDitemukan("Kelas");
      await periksaBolehDiubah(tx, lama.mataKuliahId, lama.periodeAkademikId);
      const pindah = isi.mataKuliahId !== lama.mataKuliahId || isi.periodeAkademikId !== lama.periodeAkademikId;
      if (pindah && !(await kelasMasihKosong(tx, id))) {
        throw new GalatLayanan(
          "KELAS_SUDAH_DIPAKAI",
          "Mata kuliah dan periode kelas ini tidak dapat diubah karena kelas sudah memiliki peserta, dokumen, atau nilai yang diajukan. Hanya kode kelas yang dapat diubah.",
          { mataKuliahId: ["Kelas sudah berisi data."] },
        );
      }
      const baru = await tx.kelas.update({ where: { id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "kelas",
        lingkup: await lingkupMataKuliah(tx, baru.mataKuliahId),
        idRekaman: id,
        dataSebelum: keJson(lama),
        dataSesudah: keJson(baru),
      });
      if (pindah) {
        // Kelas kosong yang dipindah membawa portofolio ke pasangan baru; yang lama dirapikan.
        await pastikanPortofolioMk(tx, aktor, baru.mataKuliahId, baru.periodeAkademikId);
        await rapikanPortofolioMk(tx, aktor, lama.mataKuliahId, lama.periodeAkademikId);
      }
      return baru;
    });
  } catch (galat) {
    if (apakahDuplikat(galat)) {
      throw new GalatLayanan("KODE_GANDA", `Kode kelas ${isi.kodeKelas} sudah dipakai untuk mata kuliah dan periode ini.`, {
        kodeKelas: [`Kode kelas ${isi.kodeKelas} sudah dipakai.`],
      });
    }
    throw galat;
  }
}

/** KF-DI-02: kelas hanya dapat dihapus selama belum dirujuk (tanpa peserta, dokumen, dan nilai). */
export async function hapusKelas(aktor: Aktor, id: number) {
  return prisma.$transaction(async (tx) => {
    await kelasUntukDiubah(tx, id);
    if (!(await kelasMasihKosong(tx, id))) {
      throw new GalatLayanan(
        "KELAS_SUDAH_DIPAKAI",
        "Kelas tidak dapat dihapus karena sudah memiliki peserta, dokumen, atau nilai yang diajukan. Ubah status peserta menjadi Mundur bila kelas batal diselenggarakan.",
      );
    }
    const lama = await tx.kelas.findUnique({ where: { id }, include: { kelasDosen: true } });
    const lingkup = await lingkupKelas(tx, id);
    // Dosen pengampu ikut terhapus (hapus berantai, SDD 5.12).
    await tx.kelas.delete({ where: { id } });
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "kelas", lingkup, idRekaman: id, dataSebelum: keJson(lama ?? {}) });
    if (lama) await rapikanPortofolioMk(tx, aktor, lama.mataKuliahId, lama.periodeAkademikId);
  });
}

// --- Dosen pengampu ---------------------------------------------------------------------------

/** Menambah dosen pengampu atau mengubah perannya. */
export async function aturDosenPengampu(aktor: Aktor, data: MasukanPengampu) {
  return prisma.$transaction(async (tx) => {
    await kelasUntukDiubah(tx, data.kelasId);
    const dosen = await tx.dosen.findUnique({ where: { id: data.dosenId }, select: { aktif: true } });
    if (!dosen) throw galatTidakDitemukan("Dosen");
    const lama = await tx.kelasDosen.findUnique({ where: { kelasId_dosenId: { kelasId: data.kelasId, dosenId: data.dosenId } } });
    if (!lama && !dosen.aktif) {
      throw new GalatLayanan("DOSEN_NONAKTIF", "Dosen nonaktif tidak dapat ditambahkan sebagai pengampu. Aktifkan dosen itu lebih dulu.", {
        dosenId: ["Dosen ini nonaktif."],
      });
    }
    if (lama?.peran === data.peran) return;
    const baru = await tx.kelasDosen.upsert({
      where: { kelasId_dosenId: { kelasId: data.kelasId, dosenId: data.dosenId } },
      create: data,
      update: { peran: data.peran },
    });
    await catatAudit(tx, {
      ...aktor,
      aksi: lama ? "UBAH" : "TAMBAH",
      namaTabel: "kelas_dosen",
      lingkup: await lingkupKelas(tx, data.kelasId),
      idRekaman: data.kelasId,
      dataSebelum: lama ? keJson(lama) : undefined,
      dataSesudah: keJson(baru),
    });
  });
}

export async function hapusDosenPengampu(aktor: Aktor, kelasId: number, dosenId: number) {
  return prisma.$transaction(async (tx) => {
    await kelasUntukDiubah(tx, kelasId);
    const lama = await tx.kelasDosen.findUnique({ where: { kelasId_dosenId: { kelasId, dosenId } } });
    if (!lama) return;
    await tx.kelasDosen.delete({ where: { kelasId_dosenId: { kelasId, dosenId } } });
    await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "kelas_dosen", lingkup: await lingkupKelas(tx, kelasId), idRekaman: kelasId, dataSebelum: keJson(lama) });
  });
}

// --- Peserta kelas ----------------------------------------------------------------------------

/**
 * Menambah peserta berdasarkan NIM. Bila ada NIM yang tidak dikenal, tidak ada yang disimpan dan
 * NIM tersebut dilaporkan; NIM yang sudah menjadi peserta dilewati.
 */
export async function tambahPesertaKelas(aktor: Aktor, kelasId: number, daftarNim: string[]) {
  return prisma.$transaction(async (tx) => {
    await kelasUntukDiubah(tx, kelasId);
    const mahasiswa = await tx.mahasiswa.findMany({ where: { nim: { in: daftarNim } }, select: { id: true, nim: true } });
    const dikenal = new Set(mahasiswa.map((m) => m.nim));
    const tidakDikenal = daftarNim.filter((nim) => !dikenal.has(nim));
    if (tidakDikenal.length > 0) {
      const pesan = `NIM berikut belum terdaftar sebagai mahasiswa: ${tidakDikenal.join(", ")}. Periksa NIM atau tambahkan mahasiswanya lebih dulu.`;
      throw new GalatLayanan("NIM_TIDAK_DIKENAL", pesan, { daftarNim: [pesan] });
    }

    const sudahAda = new Set(
      (await tx.kelasMahasiswa.findMany({ where: { kelasId, mahasiswaId: { in: mahasiswa.map((m) => m.id) } }, select: { mahasiswaId: true } })).map(
        (p) => p.mahasiswaId,
      ),
    );
    const baru = mahasiswa.filter((m) => !sudahAda.has(m.id));
    const lingkup = await lingkupKelas(tx, kelasId);
    for (const m of baru) {
      const peserta = await tx.kelasMahasiswa.create({ data: { kelasId, mahasiswaId: m.id } });
      await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "kelas_mahasiswa", lingkup, idRekaman: peserta.id, dataSesudah: keJson(peserta) });
    }
    return { ditambahkan: baru.length, dilewati: sudahAda.size };
  });
}

/** Peserta tidak dihapus; peserta yang berhenti ditandai MUNDUR (tidak dihitung, SDD 8). */
export async function aturStatusPeserta(aktor: Aktor, pesertaId: number, status: StatusPeserta) {
  return prisma.$transaction(async (tx) => {
    const lama = await tx.kelasMahasiswa.findUnique({ where: { id: pesertaId }, select: { kelasId: true, status: true } });
    if (!lama) throw galatTidakDitemukan("Peserta kelas");
    const kelas = await kelasUntukDiubah(tx, lama.kelasId);
    if (lama.status === status) return;
    await tx.kelasMahasiswa.update({ where: { id: pesertaId }, data: { status } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "UBAH",
      namaTabel: "kelas_mahasiswa",
      lingkup: await lingkupKelas(tx, lama.kelasId),
      idRekaman: pesertaId,
      dataSebelum: { status: lama.status },
      dataSesudah: { status },
    });
    // Peserta mundur tidak dihitung (AB-07), sehingga rekap portofolio dihitung ulang.
    await hitungUlangPortofolioTerbuka(tx, { mataKuliahId: kelas.mataKuliahId, periodeAkademikId: kelas.periodeAkademikId });
  });
}

/** Kelas tempat seorang peserta terdaftar, untuk pemeriksaan lingkup di Server Action. */
export async function kelasPeserta(pesertaId: number): Promise<number> {
  const peserta = await prisma.kelasMahasiswa.findUnique({ where: { id: pesertaId }, select: { kelasId: true } });
  if (!peserta) throw galatTidakDitemukan("Peserta kelas");
  return peserta.kelasId;
}

/** Alasan data kelas hanya dapat dibaca, atau `null` bila masih boleh diubah. */
export async function alasanHanyaBaca(mataKuliahId: number, periodeId: number): Promise<string | null> {
  try {
    await prisma.$transaction((tx) => periksaBolehDiubah(tx, mataKuliahId, periodeId));
    return null;
  } catch (galat) {
    if (galat instanceof GalatLayanan) return galat.message;
    throw galat;
  }
}
