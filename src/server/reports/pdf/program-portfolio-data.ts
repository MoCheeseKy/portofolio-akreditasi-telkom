import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { prisma } from "@/server/infra/db";
import { LABEL_ASPEK } from "@/lib/constants/cpl";
import { LABEL_BOBOT, LABEL_MENGULANG } from "@/lib/constants/parameters";
import { labelPeriode } from "@/lib/format/periods";
import { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { daftarCqiProdi } from "@/server/modules/portfolios/program/cqi";
import { daftarRpsKontributor } from "@/server/modules/portfolios/program/attachments";
import { ambilRekapCpl, daftarPortofolioMkBelumDikunci, labelPortofolioMk, type RekapSatuCpl } from "@/server/modules/portfolios/program/recap";

/*
 * Data PDF Portofolio Program Studi (KF-LAP-02, 03; SDD 10.3), disusun menurut bagian 1–8 templat. Dibaca dengan
 * klien transaksi agar dapat dipakai di dalam transaksi finalisasi (8.4 langkah 4). Rekap memakai salinan beku
 * bila portofolio FINAL, sama dengan halaman portofolio.
 */

type Db = Prisma.TransactionClient | typeof prisma;

/** Kode jenis dokumen bangkitan untuk PDF portofolio; tidak dicantumkan di bagian 8 PDF itu sendiri. */
export const JENIS_PDF_PORTOFOLIO_PRODI = "PRODI_PORTOFOLIO";

export interface DataPdfPortofolioProdi {
  status: "DRAF" | "FINAL";
  difinalkanPada: Date | null;
  pemfinal: string | null;
  identitas: {
    prodi: string;
    fakultas: string;
    perguruanTinggi: string;
    kaprodi: string | null;
    kurikulum: string;
    tahunPenerapan: number;
    angkatan: number;
    jumlahMahasiswa: number;
    periode: string;
  };
  cpl: { kode: string; rumusan: string; aspek: string; profilLulusan: string[] }[];
  matriks: {
    kolom: { id: number; kode: string; aktif: boolean }[];
    baris: { kode: string; nama: string; sks: number; cpmk: { kode: string; sel: Readonly<Record<number, string>> }[] }[];
  };
  /** Keterangan parameter yang dipakai rekap (S, pembobotan, aturan mengulang). */
  parameter: string;
  rekap: RekapSatuCpl[];
  /** Draf: Portofolio Mata Kuliah kontributor yang belum dikunci. */
  belumDikunci: string[];
  /** Final: alasan pengecualian KF-PPS-18, bila ada. */
  alasanPengecualian: string | null;
  penyebabUtama: string | null;
  keteranganTambahan: string | null;
  cqi: { cpl: string; masalahUtama: string; rencanaTindakan: string; penanggungJawab: string; waktuPelaksanaan: string }[];
  kesimpulan: string | null;
  rps: { mataKuliah: string; portofolio: string | null; berkas: string[] }[];
  dokumen: { nama: string; wajib: boolean; dibangkitkanSistem: boolean; berkas: string[] }[];
}

/** Memuat seluruh isi PDF satu Portofolio Program Studi, atau `null` bila tidak ditemukan. */
export async function muatDataPdfPortofolioProdi(db: Db, id: number): Promise<DataPdfPortofolioProdi | null> {
  const p = await ambilPortofolioProdi(id, db);
  if (!p) return null;
  const final = p.status === "FINAL";
  const [hasil, belumDikunci, cqi, rps, jenis, dokumen] = await Promise.all([
    ambilRekapCpl(id, db),
    final ? Promise.resolve([]) : daftarPortofolioMkBelumDikunci(id, db),
    daftarCqiProdi(id, db),
    daftarRpsKontributor(id, db),
    db.refJenisDokumen.findMany({
      where: { level: "PROGRAM_STUDI", kode: { not: JENIS_PDF_PORTOFOLIO_PRODI } },
      orderBy: [{ wajib: "desc" }, { dibangkitkanSistem: "asc" }, { nama: "asc" }],
      select: { id: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
    db.dokumen.findMany({ where: { portofolioProdiId: id }, orderBy: { namaBerkas: "asc" }, select: { jenisDokumenId: true, namaBerkas: true } }),
  ]);
  if (!hasil) return null;
  const angkaS = hasil.standar.toDecimalPlaces(2).toString().replace(".", ",");

  return {
    status: p.status,
    difinalkanPada: p.difinalkanPada,
    pemfinal: p.pemfinal?.name ?? null,
    identitas: {
      prodi: p.prodi.nama,
      fakultas: p.prodi.fakultas.nama,
      perguruanTinggi: p.prodi.fakultas.perguruanTinggi.nama,
      kaprodi: p.kaprodi,
      kurikulum: `${p.kurikulum.kode} ${p.kurikulum.nama}`,
      tahunPenerapan: p.kurikulum.tahunPenerapan,
      angkatan: p.angkatan,
      jumlahMahasiswa: p.jumlahMahasiswa,
      periode: labelPeriode(p.periodeAkademik),
    },
    cpl: p.cpl.map((c) => ({
      kode: c.kode,
      rumusan: c.rumusan,
      aspek: LABEL_ASPEK[c.aspek],
      profilLulusan: c.profilLulusan.map(({ profilLulusan: pl }) => `${pl.kode} ${pl.nama}`),
    })),
    matriks: {
      kolom: p.matriks.kolom.map((k) => ({ id: k.id, kode: k.kode, aktif: k.aktif })),
      baris: p.matriks.baris.map((mk) => ({ kode: mk.kode, nama: mk.nama, sks: mk.sks, cpmk: mk.cpmk.map((c) => ({ kode: c.kode, sel: c.sel })) })),
    },
    parameter: `Standar minimal capaian (S): ${angkaS}%. Pembobotan: ${LABEL_BOBOT[hasil.metode]}. Mahasiswa mengulang: ${LABEL_MENGULANG[hasil.aturan]}.`,
    rekap: hasil.rekap,
    belumDikunci: belumDikunci.map(labelPortofolioMk),
    alasanPengecualian: p.alasanPengecualian,
    penyebabUtama: p.penyebabUtama,
    keteranganTambahan: p.keteranganTambahan,
    cqi: cqi.map((c) => ({
      cpl: c.cpl.kode,
      masalahUtama: c.masalahUtama,
      rencanaTindakan: c.rencanaTindakan,
      penanggungJawab: c.penanggungJawab,
      waktuPelaksanaan: c.waktuPelaksanaan,
    })),
    kesimpulan: p.kesimpulan,
    rps: rps.map((mk) => ({
      mataKuliah: `${mk.kode} ${mk.nama}`,
      portofolio: mk.portofolio ? labelPeriode(mk.portofolio.periodeAkademik) : null,
      berkas: mk.portofolio?.dokumen.map((d) => d.namaBerkas) ?? [],
    })),
    dokumen: jenis.map((j) => ({
      nama: j.nama,
      wajib: j.wajib,
      dibangkitkanSistem: j.dibangkitkanSistem,
      berkas: dokumen.filter((d) => d.jenisDokumenId === j.id).map((d) => d.namaBerkas),
    })),
  };
}
