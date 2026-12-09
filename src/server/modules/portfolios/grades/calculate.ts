import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { Decimal, hitungNilaiCpmk, hitungRekapCpmk, keDesimal, mencapaiCpmk, type RekapCpmk } from "@/lib/calculations";

/*
 * Perhitungan ulang hasil Portofolio Mata Kuliah (SDD 8.2, KF-HIT-01): nilai CPMK setiap mahasiswa
 * (AB-02) ke `nilai_cpmk_mahasiswa` dan rekap gabungan seluruh kelas (AB-03 s.d. AB-05) ke
 * `rekap_cpmk_mk`. Seluruh portofolio dihitung ulang sekaligus karena datanya kecil (satu mata
 * kuliah, satu periode) sehingga hasil tidak pernah setengah diperbarui. Portofolio DIKUNCI memakai
 * salinan beku dan tidak disentuh (SDD 8.3).
 */

/** Nilai bawaan SRS 2.5 bila kurikulum belum memiliki baris parameter. */
export const BATAS_NILAI_BAWAAN = new Decimal(60);
export const STANDAR_BAWAAN = new Decimal(75);

export interface DataHitung {
  /** CPMK aktif mata kuliah. */
  cpmkId: readonly number[];
  komponen: readonly { id: number; cpmkId: number; bobot: Decimal }[];
  /** Peserta seluruh kelas paralel; `aktif` false berarti MUNDUR (AB-07). */
  peserta: readonly { id: number; mahasiswaId: number; aktif: boolean }[];
  nilai: readonly { komponenId: number; kelasMahasiswaId: number; nilai: Decimal }[];
  batasNilai: Decimal;
  standar: Decimal;
}

export interface HasilHitung {
  nilaiCpmk: { cpmkId: number; kelasMahasiswaId: number; mahasiswaId: number; nilai: Decimal; mencapai: boolean }[];
  rekap: ({ cpmkId: number } & RekapCpmk)[];
}

/**
 * Fungsi murni: nilai CPMK peserta aktif dari komponen yang sudah dinilai, lalu rekap setiap CPMK
 * aktif. Peserta MUNDUR tidak dihitung (AB-07). Satu mahasiswa hanya dihitung sekali per portofolio
 * (UQ `nilai_cpmk_mahasiswa`); bila tercatat aktif di dua kelas paralel, baris peserta pertama dipakai.
 */
export function susunHasilPortofolio(data: DataHitung): HasilHitung {
  const nilaiPerSel = new Map(data.nilai.map((n) => [`${n.kelasMahasiswaId}:${n.komponenId}`, n.nilai]));
  const sudahDihitung = new Set<number>();
  const peserta = data.peserta.filter((p) => {
    if (!p.aktif || sudahDihitung.has(p.mahasiswaId)) return false;
    sudahDihitung.add(p.mahasiswaId);
    return true;
  });

  const nilaiCpmk: HasilHitung["nilaiCpmk"] = [];
  const rekap: HasilHitung["rekap"] = [];
  for (const cpmkId of data.cpmkId) {
    const komponen = data.komponen.filter((k) => k.cpmkId === cpmkId);
    const nilaiMahasiswa = peserta.map((p) => {
      const dinilai = komponen.flatMap((k) => {
        const n = nilaiPerSel.get(`${p.id}:${k.id}`);
        return n === undefined ? [] : [{ nilai: n, bobot: k.bobot }];
      });
      const nilai = hitungNilaiCpmk(dinilai);
      if (nilai !== null) {
        nilaiCpmk.push({ cpmkId, kelasMahasiswaId: p.id, mahasiswaId: p.mahasiswaId, nilai, mencapai: mencapaiCpmk(nilai, data.batasNilai) });
      }
      return nilai;
    });
    rekap.push({ cpmkId, ...hitungRekapCpmk(nilaiMahasiswa, data.batasNilai, data.standar) });
  }
  return { nilaiCpmk, rekap };
}

type Klien = Prisma.TransactionClient;

/** Menghitung ulang satu portofolio DRAF di dalam transaksi pemanggil. */
export async function hitungUlangPortofolioMk(tx: Klien, portofolioMkId: number) {
  const portofolio = await tx.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      status: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      mataKuliah: { select: { kurikulum: { select: { parameterPenilaian: { select: { batasNilaiCpmk: true, standarCapaian: true } } } } } },
    },
  });
  if (!portofolio || portofolio.status !== "DRAF") return;

  const [cpmk, komponen, peserta] = await Promise.all([
    tx.cpmk.findMany({ where: { mataKuliahId: portofolio.mataKuliahId, aktif: true }, select: { id: true } }),
    tx.komponenPenilaian.findMany({ where: { portofolioMkId }, select: { id: true, cpmkId: true, bobot: true } }),
    tx.kelasMahasiswa.findMany({
      where: { kelas: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId } },
      orderBy: { id: "asc" },
      select: { id: true, mahasiswaId: true, status: true },
    }),
  ]);
  const nilai = await tx.nilaiKomponen.findMany({
    where: { komponenPenilaianId: { in: komponen.map((k) => k.id) }, kelasMahasiswaId: { in: peserta.map((p) => p.id) } },
    select: { komponenPenilaianId: true, kelasMahasiswaId: true, nilai: true },
  });

  const parameter = portofolio.mataKuliah.kurikulum.parameterPenilaian;
  const hasil = susunHasilPortofolio({
    cpmkId: cpmk.map((c) => c.id),
    komponen: komponen.map((k) => ({ id: k.id, cpmkId: k.cpmkId, bobot: keDesimal(k.bobot) })),
    peserta: peserta.map((p) => ({ id: p.id, mahasiswaId: p.mahasiswaId, aktif: p.status === "AKTIF" })),
    nilai: nilai.map((n) => ({ komponenId: n.komponenPenilaianId, kelasMahasiswaId: n.kelasMahasiswaId, nilai: keDesimal(n.nilai) })),
    batasNilai: parameter ? keDesimal(parameter.batasNilaiCpmk) : BATAS_NILAI_BAWAAN,
    standar: parameter ? keDesimal(parameter.standarCapaian) : STANDAR_BAWAAN,
  });

  // Hasil turunan diganti seluruhnya; riwayatnya cukup pada log audit nilai komponen.
  await tx.nilaiCpmkMahasiswa.deleteMany({ where: { portofolioMkId } });
  await tx.nilaiCpmkMahasiswa.createMany({
    data: hasil.nilaiCpmk.map((n) => ({ portofolioMkId, ...n, nilai: n.nilai.toString() })),
  });
  await tx.rekapCpmkMk.deleteMany({ where: { portofolioMkId } });
  await tx.rekapCpmkMk.createMany({
    data: hasil.rekap.map((r) => ({
      portofolioMkId,
      cpmkId: r.cpmkId,
      jumlahMahasiswa: r.jumlahMahasiswa,
      rataRata: r.rataRata?.toString() ?? null,
      persenCapaian: r.persenCapaian?.toString() ?? null,
      tercapai: r.tercapai,
    })),
  });
}

/**
 * Menghitung ulang portofolio DRAF pada periode yang belum ditutup, misalnya setelah parameter
 * kurikulum atau susunan CPMK berubah.
 */
export async function hitungUlangPortofolioTerbuka(tx: Klien, syarat: Prisma.PortofolioMkWhereInput) {
  const daftar = await tx.portofolioMk.findMany({
    where: { AND: [syarat, { status: "DRAF", periodeAkademik: { ditutup: false } }] },
    select: { id: true },
  });
  for (const p of daftar) await hitungUlangPortofolioMk(tx, p.id);
}
