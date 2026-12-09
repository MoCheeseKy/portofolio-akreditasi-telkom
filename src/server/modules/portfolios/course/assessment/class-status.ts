import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/infra/db";
import { idWajib, teksWajib } from "@/lib/validation/form";
import { periksaBobotKomponen } from "@/lib/calculations";
import { LENCANA_STATUS_NILAI_KELAS } from "@/lib/constants/portfolios";
import { catatAudit, lingkupKelas, type Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { alasanNilaiTerkunci, keadaanKelas, type KeadaanKelas } from "@/server/modules/portfolios/grades/class-grades";
import { catatNotifikasi, kirimSetelahRespons } from "@/server/modules/notifications/service";
import { konteksKelas, koordinatorMk, namaPengguna, pengampuKelas } from "@/server/modules/notifications/recipients";
import { pesanKelasDiajukan, pesanKelasDikembalikan } from "@/server/modules/notifications/messages";

/*
 * Status nilai kelas (SRS 8, KF-PMK-17, 18; SDD 9.2). Dosen pengampu mengajukan kelas berstatus Draf atau
 * Dikembalikan; Koordinator Mata Kuliah memverifikasi atau mengembalikan kelas berstatus Diajukan. Selama
 * periode ditutup atau portofolio dikunci tidak ada perpindahan status. Keputusan pemilik produk
 * (6 Desember 2026): kelas tanpa peserta aktif boleh diajukan; pengajuan mensyaratkan rencana penilaian
 * sesuai CPMK saat ini; verifikasi ditolak bila ada peserta aktif tanpa nilai lengkap; pengajuan ulang
 * mengosongkan catatan pengembalian (riwayatnya di log audit).
 */

export const skemaKelasId = z.object({ kelasId: idWajib("Kelas") });
export const skemaKembalikanKelas = z.object({ kelasId: idWajib("Kelas"), catatan: teksWajib("Catatan pengembalian", 1000) });

// --- Aturan murni -----------------------------------------------------------------------------

export interface DataSyaratKelas {
  cpmkAktif: readonly { id: number; kode: string; bobot: Decimal }[];
  komponen: readonly { id: number; nama: string; cpmkId: number; bobot: Decimal }[];
  pesertaAktif: readonly { id: number; nim: string }[];
  /** Sel bernilai, berkunci `kelasMahasiswaId:komponenId`. */
  nilai: ReadonlySet<string>;
}

const angka = (nilai: Decimal) => nilai.toString().replace(".", ",");
const SARAN_KOORDINATOR = "Minta Koordinator Mata Kuliah memperbaiki rencana penilaian.";

/** Rencana penilaian yang akan ikut terkunci saat kelas diajukan harus sesuai CPMK aktif (KF-PMK-05). */
export function masalahRencana(data: Pick<DataSyaratKelas, "cpmkAktif" | "komponen">, saran: string = SARAN_KOORDINATOR): string[] {
  if (data.komponen.length === 0) return ["Rencana penilaian belum disusun Koordinator Mata Kuliah."];
  const aktif = new Set(data.cpmkAktif.map((c) => c.id));
  const masalah = data.komponen.filter((k) => !aktif.has(k.cpmkId)).map((k) => `Komponen ${k.nama} mengukur CPMK yang sudah nonaktif. ${saran}`);
  for (const m of periksaBobotKomponen(data.cpmkAktif, data.komponen)) {
    masalah.push(
      m.jenis === "TANPA_KOMPONEN"
        ? `${m.kodeCpmk} belum diukur komponen mana pun. ${saran}`
        : `Jumlah bobot komponen ${m.kodeCpmk} ${angka(m.jumlahBobotKomponen)}%, seharusnya ${angka(m.bobotCpmk)}%. ${saran}`,
    );
  }
  return masalah;
}

/** Peserta aktif yang belum memiliki nilai pada semua komponen (KF-PMK-17), atau `null` bila lengkap. */
export function nilaiBelumLengkap(data: Pick<DataSyaratKelas, "komponen" | "pesertaAktif" | "nilai">): string | null {
  const kurang = data.pesertaAktif.flatMap((p) => {
    const kosong = data.komponen.filter((k) => !data.nilai.has(`${p.id}:${k.id}`)).map((k) => k.nama);
    return kosong.length > 0 ? [`${p.nim} (${kosong.join(", ")})`] : [];
  });
  if (kurang.length === 0) return null;
  const contoh = kurang.slice(0, 5).join("; ") + (kurang.length > 5 ? `; dan ${kurang.length - 5} mahasiswa lain` : "");
  return `${kurang.length} mahasiswa aktif belum memiliki nilai pada semua komponen: ${contoh}.`;
}

/** Daftar syarat pengajuan yang belum terpenuhi (SRS 8: Draf/Dikembalikan → Diajukan); kosong berarti boleh diajukan. */
export function syaratAjukan(data: DataSyaratKelas): string[] {
  const masalah = masalahRencana(data);
  if (masalah.length > 0) return masalah;
  const belum = nilaiBelumLengkap(data);
  return belum ? [belum] : [];
}

/** Periode ditutup dan portofolio dikunci membekukan status kelas (SRS 8). */
function alasanStatusBeku(keadaan: KeadaanKelas): GalatLayanan | null {
  // Dengan status Draf, `alasanNilaiTerkunci` hanya melaporkan portofolio dikunci, periode ditutup, atau portofolio tidak ada.
  return alasanNilaiTerkunci({ ...keadaan, statusNilai: "DRAF" });
}

/** Alasan kelas tidak dapat diajukan karena keadaannya, atau `null`. Syarat isi diperiksa `syaratAjukan`. */
export function alasanTidakDapatDiajukan(keadaan: KeadaanKelas): GalatLayanan | null {
  return alasanNilaiTerkunci(keadaan);
}

/** Alasan kelas tidak dapat diverifikasi atau dikembalikan karena keadaannya, atau `null`. */
export function alasanTidakDapatDiputuskan(keadaan: KeadaanKelas): GalatLayanan | null {
  const beku = alasanStatusBeku(keadaan);
  if (beku) return beku;
  if (keadaan.statusNilai !== "DIAJUKAN") {
    return new GalatLayanan(
      "STATUS_TIDAK_SESUAI",
      `Nilai kelas ${keadaan.kodeKelas} berstatus ${LENCANA_STATUS_NILAI_KELAS[keadaan.statusNilai].label}. ` +
        "Hanya kelas berstatus Diajukan yang dapat diverifikasi atau dikembalikan.",
    );
  }
  return null;
}

// --- Data -------------------------------------------------------------------------------------

type Klien = Pick<Prisma.TransactionClient, "kelas" | "portofolioMk" | "cpmk" | "komponenPenilaian" | "kelasMahasiswa" | "nilaiKomponen">;

/** Data syarat satu kelas: rencana penilaian portofolionya, peserta aktif, dan sel bernilai. */
export async function muatDataSyarat(db: Klien, kelasId: number, portofolioMkId: number, mataKuliahId: number): Promise<DataSyaratKelas> {
  const [cpmkAktif, komponen, pesertaAktif, nilai] = await Promise.all([
    db.cpmk.findMany({ where: { mataKuliahId, aktif: true }, select: { id: true, kode: true, bobot: true } }),
    db.komponenPenilaian.findMany({
      where: { portofolioMkId },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
      select: { id: true, nama: true, cpmkId: true, bobot: true },
    }),
    db.kelasMahasiswa.findMany({
      where: { kelasId, status: "AKTIF" },
      orderBy: { mahasiswa: { nim: "asc" } },
      select: { id: true, mahasiswa: { select: { nim: true } } },
    }),
    db.nilaiKomponen.findMany({ where: { kelasMahasiswa: { kelasId } }, select: { kelasMahasiswaId: true, komponenPenilaianId: true } }),
  ]);
  return {
    cpmkAktif: cpmkAktif.map((c) => ({ ...c, bobot: new Decimal(c.bobot.toString()) })),
    komponen: komponen.map((k) => ({ ...k, bobot: new Decimal(k.bobot.toString()) })),
    pesertaAktif: pesertaAktif.map((p) => ({ id: p.id, nim: p.mahasiswa.nim })),
    nilai: new Set(nilai.map((n) => `${n.kelasMahasiswaId}:${n.komponenPenilaianId}`)),
  };
}

/** Syarat pengajuan untuk ditampilkan di UI-10 (SRS 9.1: tombol nonaktif beserta syarat yang belum terpenuhi). */
export async function syaratAjukanKelas(kelasId: number): Promise<string[]> {
  const dasar = await keadaanKelas(prisma, kelasId);
  if (!dasar?.portofolio) return ["Portofolio Mata Kuliah untuk kelas ini belum ada. Hubungi Admin."];
  return syaratAjukan(await muatDataSyarat(prisma, kelasId, dasar.portofolio.id, dasar.kelas.mataKuliahId));
}

/** Peserta aktif tanpa nilai lengkap untuk UI-11 (verifikasi dinonaktifkan beserta alasannya), atau `null`. */
export async function belumLengkapKelas(kelasId: number): Promise<string | null> {
  const dasar = await keadaanKelas(prisma, kelasId);
  if (!dasar?.portofolio) return null;
  return nilaiBelumLengkap(await muatDataSyarat(prisma, kelasId, dasar.portofolio.id, dasar.kelas.mataKuliahId));
}

/** Kelas beserta keadaannya dengan baris portofolio lalu kelas dikunci `FOR UPDATE`. */
/** Mengunci baris portofolio lalu kelas (`FOR UPDATE`) dan membaca ulang keadaannya. */
export async function kunciKelas(tx: Prisma.TransactionClient, kelasId: number) {
  const awal = await keadaanKelas(tx, kelasId);
  if (!awal) throw new GalatLayanan("TIDAK_DITEMUKAN", "Kelas tidak ditemukan. Muat ulang halaman, lalu coba lagi.");
  // Urutan kunci portofolio → kelas sama dengan penyimpanan rencana penilaian, agar tidak saling menunggu.
  if (awal.portofolio) await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${awal.portofolio.id} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM kelas WHERE id = ${kelasId} FOR UPDATE`;
  return (await keadaanKelas(tx, kelasId))!;
}

const GALAT_SYARAT = (syarat: string[]) =>
  new GalatLayanan("SYARAT_BELUM_TERPENUHI", "Nilai kelas belum dapat diajukan karena syarat berikut belum terpenuhi.", { syarat });

// --- Transisi ---------------------------------------------------------------------------------

/** KF-PMK-17: Draf atau Dikembalikan → Diajukan. */
export async function ajukanKelas(aktor: Aktor, kelasId: number) {
  const surel = await prisma.$transaction(async (tx) => {
    const { kelas, portofolio, keadaan } = await kunciKelas(tx, kelasId);
    const alasan = alasanTidakDapatDiajukan(keadaan);
    if (alasan) throw alasan;
    const syarat = syaratAjukan(await muatDataSyarat(tx, kelasId, portofolio!.id, kelas.mataKuliahId));
    if (syarat.length > 0) throw GALAT_SYARAT(syarat);

    await tx.kelas.update({ where: { id: kelasId }, data: { statusNilai: "DIAJUKAN", diajukanPada: new Date(), catatanPengembalian: null } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "AJUKAN",
      namaTabel: "kelas",
      idRekaman: kelasId,
      lingkup: await lingkupKelas(tx, kelasId),
      dataSebelum: { statusNilai: kelas.statusNilai, catatanPengembalian: kelas.catatanPengembalian },
      dataSesudah: { statusNilai: "DIAJUKAN", catatanPengembalian: null },
    });
    // KF-PDK-04: Koordinator Mata Kuliah menerima pemberitahuan pengajuan.
    const konteks = await konteksKelas(tx, kelasId);
    const penerima = await koordinatorMk(tx, konteks.mataKuliahId, konteks.periodeAkademikId);
    return catatNotifikasi(tx, penerima, pesanKelasDiajukan(konteks, await namaPengguna(tx, aktor.penggunaId)), aktor.penggunaId);
  });
  kirimSetelahRespons(surel);
}

/** KF-PMK-18: Diajukan → Diverifikasi; ditolak bila ada peserta aktif tanpa nilai lengkap. */
export async function verifikasiKelas(aktor: Aktor, kelasId: number) {
  return prisma.$transaction(async (tx) => {
    const { kelas, portofolio, keadaan } = await kunciKelas(tx, kelasId);
    const alasan = alasanTidakDapatDiputuskan(keadaan);
    if (alasan) throw alasan;
    const belum = nilaiBelumLengkap(await muatDataSyarat(tx, kelasId, portofolio!.id, kelas.mataKuliahId));
    if (belum) {
      throw new GalatLayanan(
        "NILAI_BELUM_LENGKAP",
        `Kelas ${kelas.kodeKelas} tidak dapat diverifikasi karena ${belum.charAt(0).toLowerCase()}${belum.slice(1)} ` +
          "Kembalikan kelas ke dosen pengampu agar nilainya dilengkapi.",
      );
    }

    await tx.kelas.update({
      where: { id: kelasId },
      data: { statusNilai: "DIVERIFIKASI", diverifikasiPada: new Date(), diverifikasiOleh: aktor.penggunaId },
    });
    await catatAudit(tx, {
      ...aktor,
      aksi: "VERIFIKASI",
      namaTabel: "kelas",
      idRekaman: kelasId,
      lingkup: await lingkupKelas(tx, kelasId),
      dataSebelum: { statusNilai: kelas.statusNilai },
      dataSesudah: { statusNilai: "DIVERIFIKASI" },
    });
  });
}

/** KF-PMK-18: Diajukan → Dikembalikan dengan catatan wajib (alasan log audit). */
export async function kembalikanKelas(aktor: Aktor, kelasId: number, catatan: string) {
  const surel = await prisma.$transaction(async (tx) => {
    const { kelas, keadaan } = await kunciKelas(tx, kelasId);
    const alasan = alasanTidakDapatDiputuskan(keadaan);
    if (alasan) throw alasan;

    await tx.kelas.update({ where: { id: kelasId }, data: { statusNilai: "DIKEMBALIKAN", catatanPengembalian: catatan } });
    await catatAudit(tx, {
      ...aktor,
      aksi: "KEMBALIKAN",
      namaTabel: "kelas",
      idRekaman: kelasId,
      lingkup: await lingkupKelas(tx, kelasId),
      dataSebelum: { statusNilai: kelas.statusNilai },
      dataSesudah: { statusNilai: "DIKEMBALIKAN", catatanPengembalian: catatan },
      alasan: catatan,
    });
    // KF-PDK-04: dosen pengampu kelas menerima catatan pengembalian.
    const konteks = await konteksKelas(tx, kelasId);
    const penerima = await pengampuKelas(tx, [kelasId]);
    return catatNotifikasi(tx, penerima, pesanKelasDikembalikan(konteks, await namaPengguna(tx, aktor.penggunaId), catatan), aktor.penggunaId);
  });
  kirimSetelahRespons(surel);
}
