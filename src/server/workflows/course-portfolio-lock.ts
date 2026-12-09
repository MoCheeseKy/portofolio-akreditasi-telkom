import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import type { Prisma, StatusNilaiKelas } from "@/generated/prisma/client";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";

import { LENCANA_STATUS_NILAI_KELAS } from "@/lib/constants/portfolios";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import { idWajib, teksWajib } from "@/lib/validation/form";
import { catatAudit, lingkupMataKuliah, type Aktor } from "@/server/shared/audit";
import { prisma } from "@/server/infra/db";
import { GalatLayanan } from "@/server/shared/errors";
import { MAKS_ALASAN_BUKA_KUNCI } from "@/server/shared/portfolio-guards";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { masalahRencana } from "@/server/modules/portfolios/course/assessment/class-status";
import { jenisWajibBelumAda } from "@/server/modules/portfolios/documents/course";
import { BATAS_NILAI_BAWAAN, hitungUlangPortofolioMk, STANDAR_BAWAAN } from "@/server/modules/portfolios/grades/calculate";
import { pesanPortofolioDikunci } from "@/server/modules/notifications/messages";
import { kaprodiAktif, namaPengguna, pengampuKelas } from "@/server/modules/notifications/recipients";
import { catatNotifikasi, kirimSetelahRespons } from "@/server/modules/notifications/service";
import { bangkitkanDokumenMk, hapusDokumenBangkitanMk } from "@/server/reports/freeze/course-portfolio";

export { MAKS_ALASAN_BUKA_KUNCI };

/*
 * Siklus penguncian & pembukaan kunci Portofolio Mata Kuliah (KF-PMK-19, 20, KF-HIT-03, KF-PDK-03; SRS 8;
 * SDD 8.3 & 8.5). Koordinator Mata Kuliah mengunci portofolio Draf pada periode terbuka; Admin dapat membuka
 * kembali kunci dengan alasan tertulis yang tercatat di log audit BUKA_KUNCI.
 */

/** Penguncian memuat hitung ulang dan unggah dua berkas, sehingga melebihi batas bawaan transaksi interaktif (5 detik). */
const BATAS_WAKTU_PENGUNCIAN_MS = 60_000;

export const skemaKunciPortofolio = z.object({ portofolioMkId: idWajib("Portofolio Mata Kuliah") });

export const skemaBukaKunciPortofolioMk = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  alasan: teksWajib("Alasan pembukaan kunci", MAKS_ALASAN_BUKA_KUNCI),
});
export type MasukanBukaKunciPortofolioMk = z.output<typeof skemaBukaKunciPortofolioMk>;

// --- Aturan murni -----------------------------------------------------------------------------

export interface DataSyaratKunci {
  kelas: readonly { kodeKelas: string; statusNilai: StatusNilaiKelas }[];
  cpmkAktif: readonly { id: number; kode: string; bobot: Decimal }[];
  komponen: readonly { id: number; nama: string; cpmkId: number; bobot: Decimal }[];
  /** CPMK aktif yang rekap gabungannya tidak tercapai (AB-05). */
  cpmkTidakTercapai: readonly { id: number; kode: string }[];
  analisisSingkat: string | null;
  /** `cpmk_id` setiap baris CQI; `null` untuk masalah umum. */
  cqiCpmkId: readonly (number | null)[];
  /** Nama jenis dokumen wajib yang belum memiliki berkas. */
  dokumenWajibBelumAda: readonly string[];
}

const SARAN_RENCANA = "Perbaiki rencana penilaian di bagian 3.";

/** Syarat penguncian yang belum terpenuhi, berurutan sesuai bagian templat; kosong berarti boleh dikunci. */
export function syaratKunci(data: DataSyaratKunci): string[] {
  const syarat: string[] = [];
  if (data.kelas.length === 0) {
    syarat.push("Portofolio belum memiliki kelas.");
  } else {
    const belum = data.kelas.filter((k) => k.statusNilai !== "DIVERIFIKASI");
    if (belum.length > 0) {
      const daftar = belum.map((k) => `${k.kodeKelas} (${LENCANA_STATUS_NILAI_KELAS[k.statusNilai].label})`).join(", ");
      syarat.push(`Nilai semua kelas harus berstatus Diverifikasi. Belum: ${daftar}.`);
    }
  }
  syarat.push(...masalahRencana(data, SARAN_RENCANA));

  const tidakTercapai = data.cpmkTidakTercapai.map((c) => c.kode).join(", ");
  if (tidakTercapai && !data.analisisSingkat?.trim()) {
    syarat.push(`Analisis singkat belum diisi, padahal ${tidakTercapai} tidak tercapai (bagian 4).`);
  }
  const adaCqi = new Set(data.cqiCpmkId);
  const tanpaCqi = data.cpmkTidakTercapai.filter((c) => !adaCqi.has(c.id)).map((c) => c.kode);
  if (tanpaCqi.length > 0) syarat.push(`${tanpaCqi.join(", ")} tidak tercapai tetapi belum memiliki baris CQI (bagian 5).`);
  if (data.dokumenWajibBelumAda.length > 0) {
    syarat.push(`Dokumen wajib belum diunggah: ${data.dokumenWajibBelumAda.join(", ")} (bagian 6).`);
  }
  return syarat;
}

/** Alasan portofolio tidak dapat dibuka kuncinya, atau `null`. */
export function alasanTidakDapatDibuka(keadaan: { status: "DRAF" | "DIKUNCI"; periode: PeriodeRingkas & { ditutup: boolean } }): GalatLayanan | null {
  if (keadaan.status !== "DIKUNCI") return new GalatLayanan("STATUS_TIDAK_SESUAI", "Portofolio ini tidak berstatus Dikunci. Muat ulang halaman.");
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(keadaan.periode)} sudah ditutup sehingga kunci portofolio tidak dapat dibuka (SRS 8). Buka periode lebih dulu bila perlu.`,
    );
  }
  return null;
}

// --- Data & Penguncian ------------------------------------------------------------------------

type Klien = Prisma.TransactionClient | typeof prisma;

/** Data syarat penguncian dari isi tersimpan. Rekap gabungan selalu mutakhir selama portofolio Draf (8.2). */
export async function muatSyaratKunci(db: Klien, portofolioMkId: number): Promise<DataSyaratKunci | null> {
  const portofolio = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      analisisSingkat: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      komponenPenilaian: { select: { id: true, nama: true, cpmkId: true, bobot: true } },
      rekapCpmkMk: { where: { tercapai: false }, select: { cpmkId: true } },
      cqiMk: { select: { cpmkId: true } },
      dokumen: { select: { jenisDokumenId: true } },
    },
  });
  if (!portofolio) return null;
  const [kelas, cpmkAktif, jenis] = await Promise.all([
    db.kelas.findMany({
      where: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId },
      orderBy: { kodeKelas: "asc" },
      select: { kodeKelas: true, statusNilai: true },
    }),
    db.cpmk.findMany({
      where: { mataKuliahId: portofolio.mataKuliahId, aktif: true },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { kode: "asc" }],
      select: { id: true, kode: true, bobot: true },
    }),
    db.refJenisDokumen.findMany({
      where: { level: "MATA_KULIAH" },
      orderBy: { nama: "asc" },
      select: { id: true, kode: true, nama: true, wajib: true, dibangkitkanSistem: true },
    }),
  ]);
  const tidakTercapai = new Set(portofolio.rekapCpmkMk.map((r) => r.cpmkId));
  return {
    kelas,
    cpmkAktif: cpmkAktif.map((c) => ({ ...c, bobot: new Decimal(c.bobot.toString()) })),
    komponen: portofolio.komponenPenilaian.map((k) => ({ ...k, bobot: new Decimal(k.bobot.toString()) })),
    cpmkTidakTercapai: cpmkAktif.filter((c) => tidakTercapai.has(c.id)).map((c) => ({ id: c.id, kode: c.kode })),
    analisisSingkat: portofolio.analisisSingkat,
    cqiCpmkId: portofolio.cqiMk.map((c) => c.cpmkId),
    dokumenWajibBelumAda: jenisWajibBelumAda(jenis, portofolio.dokumen).map((j) => j.nama),
  };
}

/** Syarat penguncian yang belum terpenuhi untuk halaman portofolio, atau `null` bila portofolio tidak ada. */
export async function daftarSyaratKunci(portofolioMkId: number): Promise<string[] | null> {
  const data = await muatSyaratKunci(prisma, portofolioMkId);
  return data && syaratKunci(data);
}

/** KF-PMK-19, KF-HIT-03: mengunci portofolio dan membekukan hasil perhitungan (SDD 8.3 langkah 1–5). */
export async function kunciPortofolioMk(aktor: Aktor, portofolioMkId: number) {
  // Kunci objek dokumen bangkitan yang sudah diunggah, untuk dibersihkan bila transaksi batal.
  const diunggah: string[] = [];
  try {
    kirimSetelahRespons(await jalankanPenguncian(aktor, portofolioMkId, diunggah));
  } catch (galat) {
    await Promise.all(diunggah.map((Key) => ambilS3().send(new DeleteObjectCommand({ Bucket: ambilBucket().dokumen, Key })).catch(() => undefined)));
    throw galat;
  }
}

async function jalankanPenguncian(aktor: Aktor, portofolioMkId: number, diunggah: string[]) {
  return prisma.$transaction(
    async (tx) => {
      // Langkah 1: mencegah penguncian ganda dan perubahan isi bersamaan.
      await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${portofolioMkId} FOR UPDATE`;
      const portofolio = await tx.portofolioMk.findUnique({
        where: { id: portofolioMkId },
        select: {
          status: true,
          mataKuliahId: true,
          periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
          mataKuliah: { select: { kurikulum: { select: { parameterPenilaian: { select: { batasNilaiCpmk: true, standarCapaian: true } } } } } },
        },
      });
      if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
      if (portofolio.status !== "DRAF") throw new GalatLayanan("STATUS_TIDAK_SESUAI", "Portofolio ini sudah dikunci. Muat ulang halaman.");
      if (portofolio.periodeAkademik.ditutup) {
        throw new GalatLayanan(
          "PERIODE_DITUTUP",
          `Periode ${labelPeriode(portofolio.periodeAkademik)} sudah ditutup sehingga portofolio tidak dapat dikunci (SRS 8). Minta Admin membuka periode bila perlu.`,
        );
      }

      // Langkah 3 lebih dulu agar syarat CPMK tidak tercapai diperiksa atas hasil hitung terbaru.
      await hitungUlangPortofolioMk(tx, portofolioMkId);
      // Langkah 2: syarat SRS 8 ditambah kesesuaian rencana penilaian.
      const data = await muatSyaratKunci(tx, portofolioMkId);
      const syarat = data ? syaratKunci(data) : ["Portofolio Mata Kuliah tidak ditemukan."];
      if (syarat.length > 0) {
        throw new GalatLayanan("SYARAT_BELUM_TERPENUHI", `Portofolio belum dapat dikunci: ${syarat.join(" ")}`, { syarat });
      }

      // Langkah 4: salinan beku kode dan bobot CPMK, serta T dan S yang berlaku.
      for (const c of data!.cpmkAktif) {
        await tx.rekapCpmkMk.update({
          where: { portofolioMkId_cpmkId: { portofolioMkId, cpmkId: c.id } },
          data: { kodeCpmk: c.kode, bobot: c.bobot.toString() },
        });
      }
      const parameter = portofolio.mataKuliah.kurikulum.parameterPenilaian;
      const batasNilaiCpmk = (parameter ? new Decimal(parameter.batasNilaiCpmk.toString()) : BATAS_NILAI_BAWAAN).toString();
      const standarCapaian = (parameter ? new Decimal(parameter.standarCapaian.toString()) : STANDAR_BAWAAN).toString();

      // Langkah 5.
      const dikunciPada = new Date();
      await tx.portofolioMk.update({
        where: { id: portofolioMkId },
        data: { status: "DIKUNCI", batasNilaiCpmk, standarCapaian, dikunciPada, dikunciOleh: aktor.penggunaId },
      });
      const lingkup = await lingkupMataKuliah(tx, portofolio.mataKuliahId);
      await catatAudit(tx, {
        ...aktor,
        aksi: "KUNCI",
        namaTabel: "portofolio_mk",
        idRekaman: portofolioMkId,
        lingkup,
        dataSebelum: { status: "DRAF" },
        dataSesudah: {
          status: "DIKUNCI",
          batasNilaiCpmk,
          standarCapaian,
          dikunciPada: dikunciPada.toISOString(),
          cpmk: data!.cpmkAktif.map((c) => ({ kode: c.kode, bobot: c.bobot.toString() })),
        },
      });

      // Langkah 6 (KF-PMK-16): di dalam transaksi, sehingga penguncian batal bila pembangkitan gagal
      // (keputusan pemilik produk, 6 Desember 2026).
      await bangkitkanDokumenMk(tx, aktor, portofolioMkId, lingkup, diunggah);

      // KF-PDK-04: seluruh dosen pengampu mata kuliah ini dan Kaprodi program studinya.
      const rinci = await tx.portofolioMk.findUniqueOrThrow({
        where: { id: portofolioMkId },
        select: {
          periodeAkademikId: true,
          mataKuliah: { select: { kode: true, nama: true, kurikulum: { select: { prodiId: true } } } },
        },
      });
      const kelas = await tx.kelas.findMany({
        where: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: rinci.periodeAkademikId },
        select: { id: true },
      });
      const penerima = [
        ...(await pengampuKelas(
          tx,
          kelas.map((k) => k.id),
        )),
        ...(await kaprodiAktif(tx, rinci.mataKuliah.kurikulum.prodiId)),
      ];
      const isi = pesanPortofolioDikunci(
        { id: portofolioMkId, kodeMk: rinci.mataKuliah.kode, namaMk: rinci.mataKuliah.nama, periode: labelPeriode(portofolio.periodeAkademik) },
        await namaPengguna(tx, aktor.penggunaId),
      );
      return catatNotifikasi(tx, penerima, isi, aktor.penggunaId);
    },
    { timeout: BATAS_WAKTU_PENGUNCIAN_MS },
  );
}

// --- Pembukaan Kunci --------------------------------------------------------------------------

/** KF-PDK-03: membuka kunci satu Portofolio Mata Kuliah. */
export async function bukaKunciPortofolioMk(aktor: Aktor, data: MasukanBukaKunciPortofolioMk) {
  const kunciObjek = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${data.portofolioMkId} FOR UPDATE`;
    const portofolio = await tx.portofolioMk.findUnique({
      where: { id: data.portofolioMkId },
      select: {
        status: true,
        mataKuliahId: true,
        periodeAkademikId: true,
        batasNilaiCpmk: true,
        standarCapaian: true,
        dikunciPada: true,
        dikunciOleh: true,
        periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
        rekapCpmkMk: { select: { kodeCpmk: true, bobot: true } },
      },
    });
    if (!portofolio) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    const alasan = alasanTidakDapatDibuka({ status: portofolio.status, periode: portofolio.periodeAkademik });
    if (alasan) throw alasan;

    // Urutan kunci sama dengan transisi status kelas: portofolio, lalu kelas.
    await tx.$queryRaw`SELECT id FROM kelas WHERE mata_kuliah_id = ${portofolio.mataKuliahId} AND periode_akademik_id = ${portofolio.periodeAkademikId} ORDER BY id FOR UPDATE`;
    const kelas = await tx.kelas.findMany({
      where: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId },
      orderBy: { kodeKelas: "asc" },
      select: { id: true, kodeKelas: true, statusNilai: true },
    });
    const kembaliDiajukan = kelas.filter((k) => k.statusNilai === "DIVERIFIKASI");
    await tx.kelas.updateMany({
      where: { id: { in: kembaliDiajukan.map((k) => k.id) } },
      data: { statusNilai: "DIAJUKAN", diverifikasiPada: null, diverifikasiOleh: null },
    });

    await tx.portofolioMk.update({
      where: { id: data.portofolioMkId },
      data: { status: "DRAF", batasNilaiCpmk: null, standarCapaian: null, dikunciPada: null, dikunciOleh: null },
    });
    // Salinan beku dilepas; selama Draf rekap mengikuti CPMK dan parameter terkini (8.2).
    await hitungUlangPortofolioMk(tx, data.portofolioMkId);

    const lingkup = await lingkupMataKuliah(tx, portofolio.mataKuliahId);
    // Dokumen bangkitan penguncian sebelumnya dihapus; dibangkitkan ulang saat dikunci lagi (keputusan pemilik produk).
    const kunciObjek = await hapusDokumenBangkitanMk(tx, aktor, data.portofolioMkId, lingkup);
    await catatAudit(tx, {
      ...aktor,
      aksi: "BUKA_KUNCI",
      namaTabel: "portofolio_mk",
      idRekaman: data.portofolioMkId,
      lingkup,
      alasan: data.alasan,
      dataSebelum: {
        status: "DIKUNCI",
        dikunciPada: portofolio.dikunciPada?.toISOString() ?? null,
        dikunciOleh: portofolio.dikunciOleh,
        batasNilaiCpmk: portofolio.batasNilaiCpmk?.toString() ?? null,
        standarCapaian: portofolio.standarCapaian?.toString() ?? null,
        cpmk: portofolio.rekapCpmkMk.map((r) => ({ kode: r.kodeCpmk, bobot: r.bobot?.toString() ?? null })),
        kelas: kelas.map((k) => ({ kodeKelas: k.kodeKelas, statusNilai: k.statusNilai })),
      },
      dataSesudah: {
        status: "DRAF",
        kelas: kelas.map((k) => ({ kodeKelas: k.kodeKelas, statusNilai: k.statusNilai === "DIVERIFIKASI" ? "DIAJUKAN" : k.statusNilai })),
      },
    });
    return kunciObjek;
  });
  // Objek dihapus setelah commit; kegagalan hanya meninggalkan berkas yatim.
  await Promise.all(
    kunciObjek.map((Key) =>
      ambilS3().send(new DeleteObjectCommand({ Bucket: ambilBucket().dokumen, Key })).catch((galat: unknown) => {
        console.error("Gagal menghapus objek dokumen bangkitan dari penyimpanan.", { portofolioMkId: data.portofolioMkId, galat });
      }),
    ),
  );
}
