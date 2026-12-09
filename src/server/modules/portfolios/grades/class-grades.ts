import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import type { StatusNilaiKelas } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { desimalWajib, idWajib } from "@/lib/validation/form";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import { LENCANA_STATUS_NILAI_KELAS } from "@/lib/constants/portfolios";
import { catatAudit, lingkupKelas, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { hitungUlangPortofolioMk } from "./calculate";

/*
 * Nilai komponen per kelas (SDD 7.3, 8.2; KF-PMK-06, 07; UI-10). Hanya dosen pengampu kelas yang
 * mengubah, selama nilai kelas DRAF atau DIKEMBALIKAN, portofolio DRAF, dan periode belum ditutup.
 * Penyimpanan hanya membawa sel yang berubah beserta nilai yang terakhir dilihat pengguna, sehingga
 * perubahan bersamaan oleh pengampu lain terdeteksi (KONFLIK) alih-alih tertimpa diam-diam.
 */

/** Nilai 0–100 dengan paling banyak dua desimal; kosong berarti nilai dihapus. */
const nilaiSel = z.preprocess((v) => (v === "" ? null : v), desimalWajib("Nilai", 0, 100).nullable());

const skemaPerubahan = z.object({
  kelasMahasiswaId: z.number().int().positive(),
  komponenPenilaianId: z.number().int().positive(),
  nilai: nilaiSel,
  /** Nilai tersimpan yang dilihat pengguna sebelum mengubah (teks desimal), atau `null` bila kosong. */
  nilaiSebelum: z.string().max(10).nullable(),
});

export const skemaNilaiKelas = z.object({
  kelasId: idWajib("Kelas"),
  perubahan: z.array(skemaPerubahan, "Perubahan nilai tidak valid.").min(1, "Tidak ada nilai yang berubah.").max(10_000, "Terlalu banyak nilai sekali simpan."),
});

export type MasukanNilaiKelas = z.output<typeof skemaNilaiKelas>;

// --- Aturan murni -----------------------------------------------------------------------------

export interface KeadaanKelas {
  kodeKelas: string;
  statusNilai: StatusNilaiKelas;
  periode: PeriodeRingkas & { ditutup: boolean };
  /** `null` bila portofolionya belum ada. */
  statusPortofolio: "DRAF" | "DIKUNCI" | null;
}

/** Alasan nilai kelas hanya dapat dibaca, atau `null` bila masih dapat diubah (SDD 8.2 langkah 1). */
export function alasanNilaiTerkunci(keadaan: KeadaanKelas): GalatLayanan | null {
  if (keadaan.statusPortofolio === "DIKUNCI") {
    return new GalatLayanan("PORTOFOLIO_DIKUNCI", "Portofolio Mata Kuliah ini sudah dikunci sehingga nilainya hanya dapat dibaca (KF-PMK-20).");
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan("PERIODE_DITUTUP", `Periode ${labelPeriode(keadaan.periode)} sudah ditutup sehingga nilainya hanya dapat dibaca (KF-DI-06).`);
  }
  if (keadaan.statusNilai === "DIAJUKAN" || keadaan.statusNilai === "DIVERIFIKASI") {
    return new GalatLayanan(
      "KELAS_SUDAH_DIAJUKAN",
      `Nilai kelas ${keadaan.kodeKelas} berstatus ${LENCANA_STATUS_NILAI_KELAS[keadaan.statusNilai].label} sehingga tidak dapat diubah. ` +
        "Nilai hanya dapat diubah selama berstatus Draf atau Dikembalikan.",
    );
  }
  if (keadaan.statusPortofolio === null) {
    return new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah untuk kelas ini belum ada. Hubungi Admin.");
  }
  return null;
}

const kunciSel = (kelasMahasiswaId: number, komponenId: number) => `${kelasMahasiswaId}:${komponenId}`;
const samaNilai = (a: string | null, b: string | null) => (a === null || b === null ? a === b : new Decimal(a).equals(b));

export interface RencanaNilai {
  simpan: { kelasMahasiswaId: number; komponenPenilaianId: number; nilai: string }[];
  hapus: { kelasMahasiswaId: number; komponenPenilaianId: number }[];
  /** Sel yang berubah, untuk log audit. */
  berubah: { kelasMahasiswaId: number; komponenPenilaianId: number; sebelum: string | null; sesudah: string | null }[];
}

/**
 * Fungsi murni: membandingkan perubahan dengan nilai tersimpan. Sel yang nilai tersimpannya tidak lagi
 * sama dengan `nilaiSebelum` menjadi konflik (galat per sel berkunci `perubahan.<indeks>.nilai`).
 * Sel yang nilainya tidak berubah dilewati.
 */
export function rencanakanNilai(tersimpan: ReadonlyMap<string, string>, perubahan: MasukanNilaiKelas["perubahan"]): RencanaNilai | GalatLayanan {
  const rincian: Record<string, string[]> = {};
  const hasil: RencanaNilai = { simpan: [], hapus: [], berubah: [] };
  const dilihat = new Set<string>();
  perubahan.forEach((p, i) => {
    const kunci = kunciSel(p.kelasMahasiswaId, p.komponenPenilaianId);
    if (dilihat.has(kunci)) {
      rincian[`perubahan.${i}.nilai`] = ["Sel ini tercantum lebih dari sekali."];
      return;
    }
    dilihat.add(kunci);
    const sekarang = tersimpan.get(kunci) ?? null;
    if (!samaNilai(sekarang, p.nilaiSebelum)) {
      rincian[`perubahan.${i}.nilai`] = [
        `Nilai ini sudah diubah pengguna lain menjadi ${sekarang === null ? "kosong" : sekarang.replace(".", ",")}.`,
      ];
      return;
    }
    if (samaNilai(sekarang, p.nilai)) return;
    hasil.berubah.push({ kelasMahasiswaId: p.kelasMahasiswaId, komponenPenilaianId: p.komponenPenilaianId, sebelum: sekarang, sesudah: p.nilai });
    if (p.nilai === null) hasil.hapus.push({ kelasMahasiswaId: p.kelasMahasiswaId, komponenPenilaianId: p.komponenPenilaianId });
    else hasil.simpan.push({ kelasMahasiswaId: p.kelasMahasiswaId, komponenPenilaianId: p.komponenPenilaianId, nilai: p.nilai });
  });
  if (Object.keys(rincian).length > 0) {
    return new GalatLayanan(
      "KONFLIK",
      "Sebagian nilai sudah diubah pengguna lain sejak halaman dibuka, sehingga tidak ada yang disimpan. Muat ulang halaman, lalu masukkan lagi perubahan Anda.",
      rincian,
    );
  }
  return hasil;
}

// --- Baca -------------------------------------------------------------------------------------

type Klien = Pick<Prisma.TransactionClient, "kelas" | "portofolioMk">;

/** Kelas beserta portofolio dan keadaannya, untuk `alasanNilaiTerkunci`. */
export async function keadaanKelas(db: Klien, kelasId: number) {
  const kelas = await db.kelas.findUnique({
    where: { id: kelasId },
    select: {
      id: true,
      kodeKelas: true,
      statusNilai: true,
      catatanPengembalian: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
    },
  });
  if (!kelas) return null;
  const portofolio = await db.portofolioMk.findUnique({
    where: { mataKuliahId_periodeAkademikId: { mataKuliahId: kelas.mataKuliahId, periodeAkademikId: kelas.periodeAkademikId } },
    select: { id: true, status: true },
  });
  const keadaan: KeadaanKelas = {
    kodeKelas: kelas.kodeKelas,
    statusNilai: kelas.statusNilai,
    periode: kelas.periodeAkademik,
    statusPortofolio: portofolio?.status ?? null,
  };
  return { kelas, portofolio, keadaan };
}

/** Isi tabel nilai satu kelas (UI-10): peserta × komponen. */
export async function ambilTabelNilai(kelasId: number) {
  const dasar = await keadaanKelas(prisma, kelasId);
  if (!dasar?.portofolio) return null;
  const [kelas, komponen, nilai] = await Promise.all([
    prisma.kelas.findUniqueOrThrow({
      where: { id: kelasId },
      select: {
        mataKuliah: { select: { kode: true, nama: true } },
        kelasDosen: { orderBy: [{ peran: "asc" }, { dosen: { nama: "asc" } }], select: { dosen: { select: { nama: true, kode: true } } } },
        kelasMahasiswa: {
          orderBy: { mahasiswa: { nim: "asc" } },
          select: { id: true, status: true, mahasiswa: { select: { nim: true, nama: true } } },
        },
      },
    }),
    prisma.komponenPenilaian.findMany({
      where: { portofolioMkId: dasar.portofolio.id },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
      select: { id: true, nama: true, bobot: true, cpmk: { select: { kode: true } } },
    }),
    prisma.nilaiKomponen.findMany({
      where: { kelasMahasiswa: { kelasId } },
      select: { kelasMahasiswaId: true, komponenPenilaianId: true, nilai: true },
    }),
  ]);
  return { ...dasar, ...kelas, komponen, nilai };
}

// --- Simpan (KF-PMK-06, 07) -------------------------------------------------------------------

/** Menyimpan sel yang berubah, lalu menghitung ulang nilai CPMK dan rekap portofolio (SDD 8.2). */
export async function simpanNilaiKelas(aktor: Aktor, data: MasukanNilaiKelas) {
  return prisma.$transaction(
    async (tx) => {
      // Kunci baris kelas agar penyimpanan tidak berselisih dengan pengajuan nilai kelas.
      await tx.$queryRaw`SELECT id FROM kelas WHERE id = ${data.kelasId} FOR UPDATE`;
      const dasar = await keadaanKelas(tx, data.kelasId);
      if (!dasar) throw new GalatLayanan("TIDAK_DITEMUKAN", "Kelas tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
      const terkunci = alasanNilaiTerkunci(dasar.keadaan);
      if (terkunci) throw terkunci;
      const portofolioId = dasar.portofolio!.id;

      // Sel harus milik kelas ini (peserta aktif) dan komponen portofolionya.
      const [peserta, komponen] = await Promise.all([
        tx.kelasMahasiswa.findMany({ where: { kelasId: data.kelasId }, select: { id: true, status: true, mahasiswa: { select: { nim: true } } } }),
        tx.komponenPenilaian.findMany({ where: { portofolioMkId: portofolioId }, select: { id: true, nama: true } }),
      ]);
      const pesertaPerId = new Map(peserta.map((p) => [p.id, p]));
      const komponenPerId = new Map(komponen.map((k) => [k.id, k]));
      const rincian: Record<string, string[]> = {};
      data.perubahan.forEach((p, i) => {
        const pst = pesertaPerId.get(p.kelasMahasiswaId);
        if (!pst || !komponenPerId.has(p.komponenPenilaianId)) {
          rincian[`perubahan.${i}.nilai`] = ["Peserta atau komponen ini sudah tidak ada. Muat ulang halaman."];
        } else if (pst.status !== "AKTIF") {
          rincian[`perubahan.${i}.nilai`] = ["Peserta yang mundur tidak dinilai (AB-07)."];
        }
      });
      if (Object.keys(rincian).length > 0) {
        throw new GalatLayanan("VALIDASI", "Sebagian nilai tidak dapat disimpan. Periksa sel yang ditandai, atau muat ulang halaman.", rincian);
      }

      const tersimpan = new Map(
        (
          await tx.nilaiKomponen.findMany({
            where: { kelasMahasiswa: { kelasId: data.kelasId }, komponenPenilaianId: { in: [...komponenPerId.keys()] } },
            select: { kelasMahasiswaId: true, komponenPenilaianId: true, nilai: true },
          })
        ).map((n) => [kunciSel(n.kelasMahasiswaId, n.komponenPenilaianId), n.nilai.toString()]),
      );
      const rencana = rencanakanNilai(tersimpan, data.perubahan);
      if (rencana instanceof GalatLayanan) throw rencana;
      if (rencana.berubah.length === 0) return { jumlahBerubah: 0 };

      if (rencana.simpan.length > 0) {
        // Satu perintah untuk seluruh sel agar 60 mahasiswa × 10 komponen tetap cepat (KNF-02).
        await tx.$executeRaw`
          INSERT INTO nilai_komponen (komponen_penilaian_id, kelas_mahasiswa_id, nilai, diinput_oleh, diubah_pada)
          SELECT k, m, n, ${aktor.penggunaId}, now()
          FROM unnest(
            ${rencana.simpan.map((s) => s.komponenPenilaianId)}::int[],
            ${rencana.simpan.map((s) => s.kelasMahasiswaId)}::int[],
            ${rencana.simpan.map((s) => s.nilai)}::numeric[]
          ) AS t(k, m, n)
          ON CONFLICT (komponen_penilaian_id, kelas_mahasiswa_id)
          DO UPDATE SET nilai = EXCLUDED.nilai, diinput_oleh = EXCLUDED.diinput_oleh, diubah_pada = now()`;
      }
      if (rencana.hapus.length > 0) {
        await tx.nilaiKomponen.deleteMany({ where: { OR: rencana.hapus } });
      }

      // Satu entri log per penyimpanan; bidangnya "NIM · komponen" agar rincian log terbaca.
      const bidang = (b: RencanaNilai["berubah"][number]) =>
        `${pesertaPerId.get(b.kelasMahasiswaId)!.mahasiswa.nim} · ${komponenPerId.get(b.komponenPenilaianId)!.nama}`;
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "nilai_komponen",
        lingkup: await lingkupKelas(tx, data.kelasId),
        idRekaman: data.kelasId,
        dataSebelum: Object.fromEntries(rencana.berubah.map((b) => [bidang(b), b.sebelum])),
        dataSesudah: Object.fromEntries(rencana.berubah.map((b) => [bidang(b), b.sesudah])),
      });

      await hitungUlangPortofolioMk(tx, portofolioId);
      return { jumlahBerubah: rencana.berubah.length };
    },
    { timeout: 20_000 },
  );
}
