import "server-only";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { idWajib, teksWajib } from "@/lib/form";
import { labelPeriode, type PeriodeRingkas } from "@/lib/periods";
import { bucket, s3 } from "@/lib/s3";
import { catatAudit, lingkupMataKuliah, lingkupProdi, type Aktor } from "@/server/audit/record";
import { hapusDokumenBangkitanMk } from "@/server/documents/generated-course";
import { hapusLampiranBangkitanProdi } from "@/server/documents/generated-program";
import { GalatLayanan } from "@/server/errors";
import { hitungUlangPortofolioMk } from "@/server/grades/calculate";

/*
 * Pembukaan kunci Portofolio Mata Kuliah oleh Admin (KF-PDK-03; SRS 8; SDD 8.5). Alasan wajib dan tercatat
 * di log audit BUKA_KUNCI. Status kembali Draf, seluruh kelas yang Diverifikasi kembali Diajukan, dan salinan
 * beku dilepas sehingga portofolio kembali memakai data terkini sampai dikunci ulang. Tidak diizinkan selama
 * periode ditutup (SRS 8). Dokumen bangkitan Sistem dari penguncian sebelumnya dihapus (KF-PMK-16).
 *
 * Pembukaan finalisasi Portofolio Program Studi mengikuti pola yang sama: status kembali Draf, salinan beku
 * `rekap_cpl_detail` dan `rekap_cpl` dihapus sehingga rekap kembali dihitung dari data terkini, dan lampiran
 * bangkitan saat finalisasi dihapus untuk dibangkitkan ulang pada finalisasi berikutnya.
 */

export const MAKS_ALASAN_BUKA_KUNCI = 1000;

export const skemaBukaKunciPortofolioMk = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  alasan: teksWajib("Alasan pembukaan kunci", MAKS_ALASAN_BUKA_KUNCI),
});
export type MasukanBukaKunciPortofolioMk = z.output<typeof skemaBukaKunciPortofolioMk>;

export const skemaBukaFinalPortofolioProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  alasan: teksWajib("Alasan pembukaan", MAKS_ALASAN_BUKA_KUNCI),
});
export type MasukanBukaFinalPortofolioProdi = z.output<typeof skemaBukaFinalPortofolioProdi>;

/** Alasan Portofolio Program Studi tidak dapat dibuka, atau `null`. */
export function alasanTidakDapatDibukaProdi(keadaan: {
  status: "DRAF" | "FINAL";
  periode: PeriodeRingkas & { ditutup: boolean };
}): GalatLayanan | null {
  if (keadaan.status !== "FINAL") return new GalatLayanan("STATUS_TIDAK_SESUAI", "Portofolio ini tidak berstatus Final. Muat ulang halaman.");
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode pelaporan ${labelPeriode(keadaan.periode)} sudah ditutup sehingga portofolio tidak dapat dibuka (SRS 8). Buka periode lebih dulu bila perlu.`,
    );
  }
  return null;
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
      s3.send(new DeleteObjectCommand({ Bucket: bucket.dokumen, Key })).catch((galat: unknown) => {
        console.error("Gagal menghapus objek dokumen bangkitan dari penyimpanan.", { portofolioMkId: data.portofolioMkId, galat });
      }),
    ),
  );
}

/** KF-PDK-03: membuka satu Portofolio Program Studi yang sudah difinalkan (SDD 8.5). */
export async function bukaFinalPortofolioProdi(aktor: Aktor, data: MasukanBukaFinalPortofolioProdi) {
  const kunciObjek = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM portofolio_prodi WHERE id = ${data.portofolioProdiId} FOR UPDATE`;
    const p = await tx.portofolioProdi.findUnique({
      where: { id: data.portofolioProdiId },
      select: {
        status: true,
        prodiId: true,
        standarCapaian: true,
        alasanPengecualian: true,
        difinalkanPada: true,
        difinalkanOleh: true,
        periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
        rekapCpl: { select: { persen: true, tercapai: true, cpl: { select: { kode: true } } }, orderBy: { cpl: { kode: "asc" } } },
      },
    });
    if (!p) throw new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
    const alasan = alasanTidakDapatDibukaProdi({ status: p.status, periode: p.periodeAkademik });
    if (alasan) throw alasan;

    // Salinan beku dilepas; selama Draf rekap dihitung dari data terkini (8.4).
    await tx.rekapCplDetail.deleteMany({ where: { portofolioProdiId: data.portofolioProdiId } });
    await tx.rekapCpl.deleteMany({ where: { portofolioProdiId: data.portofolioProdiId } });
    await tx.portofolioProdi.update({
      where: { id: data.portofolioProdiId },
      data: { status: "DRAF", standarCapaian: null, alasanPengecualian: null, difinalkanPada: null, difinalkanOleh: null },
    });

    const lingkup = await lingkupProdi(tx, p.prodiId);
    // Lampiran finalisasi sebelumnya dihapus; dibangkitkan ulang saat difinalkan lagi.
    const kunciObjek = await hapusLampiranBangkitanProdi(tx, aktor, data.portofolioProdiId, lingkup);
    await catatAudit(tx, {
      ...aktor,
      aksi: "BUKA_KUNCI",
      namaTabel: "portofolio_prodi",
      idRekaman: data.portofolioProdiId,
      lingkup,
      alasan: data.alasan,
      dataSebelum: {
        status: "FINAL",
        difinalkanPada: p.difinalkanPada?.toISOString() ?? null,
        difinalkanOleh: p.difinalkanOleh,
        standarCapaian: p.standarCapaian?.toString() ?? null,
        alasanPengecualian: p.alasanPengecualian,
        cpl: p.rekapCpl.map((r) => ({ kode: r.cpl.kode, persen: r.persen?.toString() ?? null, tercapai: r.tercapai })),
      },
      dataSesudah: { status: "DRAF" },
    });
    return kunciObjek;
  });
  // Objek dihapus setelah commit; kegagalan hanya meninggalkan berkas yatim.
  await Promise.all(
    kunciObjek.map((Key) =>
      s3.send(new DeleteObjectCommand({ Bucket: bucket.dokumen, Key })).catch((galat: unknown) => {
        console.error("Gagal menghapus objek lampiran bangkitan dari penyimpanan.", { portofolioProdiId: data.portofolioProdiId, galat });
      }),
    ),
  );
}
