import "server-only";
import { z } from "zod";

import { PeranPengampu, Semester } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { teksWajib } from "@/lib/validation/form";
import type { BarisImpor } from "@/lib/imports/table";
import { labelPeriode } from "@/lib/format/periods";
import { catatAudit, lingkupMataKuliah, type Aktor, keJson } from "@/server/shared/audit";
import { periksaBolehDiubah } from "@/server/modules/master-data/academic/classes";
import { pastikanPortofolioMk } from "@/server/modules/portfolios/course/lifecycle";
import { galatLingkup, GalatBaris, kodeImpor, kodeOpsionalImpor, prosesBaris, type HasilBaris } from "./runner";

/*
 * Impor kelas, dosen pengampu, dan peserta kelas (KF-DI-03 s.d. 05, SRS 9.2). Aturan formulir kelas
 * tetap berlaku: periode yang ditutup dan Portofolio Mata Kuliah yang dikunci hanya dapat dibaca,
 * kelas baru tidak dapat dibuat pada mata kuliah nonaktif, dan dosen nonaktif tidak dapat ditambahkan.
 * Kode MK dapat sama antarkurikulum; kolom opsional `kode_kurikulum` menentukan mata kuliahnya bila
 * kode MK cocok dengan lebih dari satu mata kuliah aktif (keputusan pemilik produk, 5 Desember 2026).
 */

const enumHurufBesar = <T extends Record<string, string>>(nilai: T, pesan: string) =>
  z
    .string()
    .optional()
    .transform((teks) => teks?.trim().toUpperCase() ?? "")
    .pipe(z.enum(nilai, pesan));

const kolomKelas = {
  kode_mk: kodeImpor("Kode mata kuliah"),
  tahun_ajaran: z
    .string("Tahun ajaran wajib diisi.")
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Tahun ajaran ditulis dengan format 2026/2027."),
  semester: enumHurufBesar(Semester, "Semester harus GANJIL, GENAP, atau PENDEK."),
  kode_kelas: kodeImpor("Kode kelas"),
  kode_kurikulum: kodeOpsionalImpor("Kode kurikulum"),
};

const skemaBarisKelas = z.object(kolomKelas);
const skemaBarisPengampu = z.object({
  ...kolomKelas,
  kode_dosen: z
    .string("Kode dosen wajib diisi.")
    .trim()
    .min(1, "Kode dosen wajib diisi.")
    .max(10, "Kode dosen paling banyak 10 karakter.")
    .toUpperCase(),
  peran: enumHurufBesar(PeranPengampu, "Peran harus UTAMA atau ANGGOTA."),
});
const skemaBarisPeserta = z.object({ ...kolomKelas, nim: teksWajib("NIM", 20) });

type PengenalKelas = z.output<typeof skemaBarisKelas>;

const kunciKelas = (isi: Record<string, string>) =>
  [isi.kode_mk, isi.tahun_ajaran, isi.semester, isi.kode_kelas].map((n) => (n ?? "").trim()).join(" ");

/** Mata kuliah dan periode untuk semua baris berkas, dimuat sekali. */
async function muatRujukan(baris: readonly BarisImpor[]) {
  const kode = [...new Set(baris.map((b) => (b.isi.kode_mk ?? "").trim().toUpperCase()).filter(Boolean))];
  const [mataKuliah, periode] = await Promise.all([
    prisma.mataKuliah.findMany({
      where: { kode: { in: kode } },
      select: { id: true, kode: true, aktif: true, kurikulum: { select: { kode: true, prodi: { select: { fakultasId: true } } } } },
    }),
    prisma.periodeAkademik.findMany({ select: { id: true, tahunAjaran: true, semester: true, ditutup: true } }),
  ]);
  const mkPerKode = Map.groupBy(mataKuliah, (mk) => mk.kode);
  const periodePerKunci = new Map(periode.map((p) => [`${p.tahunAjaran} ${p.semester}`, p]));

  /** Menentukan mata kuliah, periode, dan kelas (bila sudah ada) yang dimaksud satu baris. */
  async function pengenal(data: PengenalKelas, fakultasId: number | null) {
    const kandidat = mkPerKode.get(data.kode_mk) ?? [];
    let mk: (typeof kandidat)[number] | undefined;
    if (data.kode_kurikulum !== null) {
      mk = kandidat.find((m) => m.kurikulum.kode === data.kode_kurikulum);
      if (!mk) throw new GalatBaris(`Mata kuliah ${data.kode_mk} tidak ada pada kurikulum ${data.kode_kurikulum}.`);
    } else if (kandidat.length === 0) {
      throw new GalatBaris(`Kode mata kuliah ${data.kode_mk} tidak dikenal. Periksa tab Mata Kuliah pada Data Induk.`);
    } else if (kandidat.length === 1) {
      mk = kandidat[0];
    } else {
      const aktif = kandidat.filter((m) => m.aktif);
      if (aktif.length !== 1) {
        const daftar = (aktif.length > 0 ? aktif : kandidat).map((m) => m.kurikulum.kode).join(", ");
        throw new GalatBaris(`Kode mata kuliah ${data.kode_mk} dipakai pada beberapa kurikulum (${daftar}). Isi kolom kode_kurikulum.`);
      }
      mk = aktif[0];
    }
    if (fakultasId !== null && mk!.kurikulum.prodi.fakultasId !== fakultasId) throw galatLingkup(`Mata kuliah ${data.kode_mk}`);

    const periode = periodePerKunci.get(`${data.tahun_ajaran} ${data.semester}`);
    if (!periode) {
      throw new GalatBaris(
        `Periode ${labelPeriode({ tahunAjaran: data.tahun_ajaran, semester: data.semester })} belum terdaftar. Tambahkan pada tab Periode Akademik lebih dulu.`,
      );
    }

    const kelas = await prisma.kelas.findUnique({
      where: { mataKuliahId_periodeAkademikId_kodeKelas: { mataKuliahId: mk!.id, periodeAkademikId: periode.id, kodeKelas: data.kode_kelas } },
      select: { id: true },
    });
    return { mk: mk!, periode, kelas };
  }

  return { pengenal };
}

const galatKelasBelumAda = (data: PengenalKelas) =>
  new GalatBaris(`Kelas ${data.kode_kelas} untuk ${data.kode_mk} pada periode itu belum ada. Impor atau tambahkan kelasnya lebih dulu.`);

// --- Kelas ------------------------------------------------------------------------------------

/** Kelas hanya terdiri atas kunci alaminya, sehingga kelas yang sudah ada tidak berubah. */
export async function imporKelas(aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) {
  const { pengenal } = await muatRujukan(baris);

  return prosesBaris(baris, skemaBarisKelas, kunciKelas, async (data) => {
    const { mk, periode, kelas } = await pengenal(data, fakultasId);
    if (kelas) return "tidakBerubah";
    if (!mk.aktif) throw new GalatBaris(`Mata kuliah ${mk.kode} nonaktif sehingga tidak dapat menerima kelas baru.`);

    return prisma.$transaction(async (tx): Promise<HasilBaris> => {
      await periksaBolehDiubah(tx, mk.id, periode.id);
      const baru = await tx.kelas.create({ data: { mataKuliahId: mk.id, periodeAkademikId: periode.id, kodeKelas: data.kode_kelas } });
      await catatAudit(tx, {
        ...aktor,
        aksi: "TAMBAH",
        namaTabel: "kelas",
        lingkup: await lingkupMataKuliah(tx, mk.id),
        idRekaman: baru.id,
        dataSesudah: keJson(baru),
      });
      await pastikanPortofolioMk(tx, aktor, mk.id, periode.id);
      return "ditambah";
    });
  });
}

// --- Dosen pengampu ---------------------------------------------------------------------------

export async function imporDosenPengampu(aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) {
  const { pengenal } = await muatRujukan(baris);
  const kode = [...new Set(baris.map((b) => (b.isi.kode_dosen ?? "").trim().toUpperCase()).filter(Boolean))];
  const dosen = new Map(
    (await prisma.dosen.findMany({ where: { kode: { in: kode } }, select: { id: true, kode: true, aktif: true } })).map((d) => [d.kode, d]),
  );

  return prosesBaris(
    baris,
    skemaBarisPengampu,
    (isi) => `${kunciKelas(isi)} ${(isi.kode_dosen ?? "").trim().toUpperCase()}`,
    async (data) => {
      const { mk, periode, kelas } = await pengenal(data, fakultasId);
      if (!kelas) throw galatKelasBelumAda(data);
      const d = dosen.get(data.kode_dosen);
      if (!d) throw new GalatBaris(`Kode dosen ${data.kode_dosen} belum terdaftar. Tambahkan dosennya pada tab Dosen lebih dulu.`);

      return prisma.$transaction(async (tx): Promise<HasilBaris> => {
        const kunci = { kelasId_dosenId: { kelasId: kelas.id, dosenId: d.id } };
        const lama = await tx.kelasDosen.findUnique({ where: kunci });
        if (lama?.peran === data.peran) return "tidakBerubah";
        await periksaBolehDiubah(tx, mk.id, periode.id);
        if (!lama && !d.aktif) throw new GalatBaris(`Dosen ${data.kode_dosen} nonaktif sehingga tidak dapat ditambahkan sebagai pengampu.`);

        const baru = await tx.kelasDosen.upsert({
          where: kunci,
          create: { kelasId: kelas.id, dosenId: d.id, peran: data.peran },
          update: { peran: data.peran },
        });
        await catatAudit(tx, {
          ...aktor,
          aksi: lama ? "UBAH" : "TAMBAH",
          namaTabel: "kelas_dosen",
          lingkup: await lingkupMataKuliah(tx, mk.id),
          idRekaman: kelas.id,
          dataSebelum: lama ? keJson(lama) : undefined,
          dataSesudah: keJson(baru),
        });
        return lama ? "diperbarui" : "ditambah";
      });
    },
  );
}

// --- Peserta kelas ----------------------------------------------------------------------------

/** Peserta yang sudah ada tidak diubah; status MUNDUR hanya diubah lewat halaman kelas. */
export async function imporPesertaKelas(aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) {
  const { pengenal } = await muatRujukan(baris);
  const nim = [...new Set(baris.map((b) => (b.isi.nim ?? "").trim()).filter(Boolean))];
  const mahasiswa = new Map(
    (await prisma.mahasiswa.findMany({ where: { nim: { in: nim } }, select: { id: true, nim: true } })).map((m) => [m.nim, m]),
  );

  return prosesBaris(
    baris,
    skemaBarisPeserta,
    (isi) => `${kunciKelas(isi)} ${(isi.nim ?? "").trim()}`,
    async (data) => {
      const { mk, periode, kelas } = await pengenal(data, fakultasId);
      if (!kelas) throw galatKelasBelumAda(data);
      const m = mahasiswa.get(data.nim);
      if (!m) throw new GalatBaris(`NIM ${data.nim} belum terdaftar sebagai mahasiswa. Impor atau tambahkan mahasiswanya lebih dulu.`);

      return prisma.$transaction(async (tx): Promise<HasilBaris> => {
        const lama = await tx.kelasMahasiswa.findUnique({ where: { kelasId_mahasiswaId: { kelasId: kelas.id, mahasiswaId: m.id } } });
        if (lama) return "tidakBerubah";
        await periksaBolehDiubah(tx, mk.id, periode.id);
        const peserta = await tx.kelasMahasiswa.create({ data: { kelasId: kelas.id, mahasiswaId: m.id } });
        await catatAudit(tx, {
          ...aktor,
          aksi: "TAMBAH",
          namaTabel: "kelas_mahasiswa",
          lingkup: await lingkupMataKuliah(tx, mk.id),
          idRekaman: peserta.id,
          dataSesudah: keJson(peserta),
        });
        return "ditambah";
      });
    },
  );
}
