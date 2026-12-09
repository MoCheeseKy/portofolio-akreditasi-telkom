import "server-only";
import Decimal from "decimal.js";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import type { StatusNilaiKelas } from "@/generated/prisma/enums";
import { prisma } from "@/server/infra/db";
import { desimalWajib, idWajib, teksOpsional, teksWajib } from "@/lib/validation/form";
import { periksaBobotKomponen } from "@/lib/calculations";
import { labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import { LENCANA_STATUS_NILAI_KELAS } from "@/lib/constants/portfolios";
import { catatAudit, lingkupMataKuliah, type Aktor, keJson } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { hitungUlangPortofolioMk } from "@/server/modules/portfolios/grades/calculate";

/*
 * Rencana penilaian Portofolio Mata Kuliah (SDD 7.2; KF-PMK-04, 05; UI-09 bagian 3). Koordinator
 * menyimpan seluruh komponen sekaligus (`simpanRencanaPenilaian`, SDD 10.2) agar aturan AB-01 selalu
 * dipenuhi: setiap CPMK aktif memiliki komponen dan jumlah bobot komponennya sama dengan bobot CPMK.
 * Satu komponen mengukur tepat satu CPMK. Rencana dapat diubah selama portofolio DRAF, periode belum
 * ditutup, dan belum ada kelas yang nilainya diajukan atau diverifikasi; komponen yang sudah
 * memiliki nilai tidak dapat dihapus atau dipindah ke CPMK lain (keputusan pemilik produk,
 * 6 Desember 2026).
 */

const skemaBarisKomponen = z.object({
  /** Kosong untuk komponen baru. */
  id: z.number().int().positive().nullable(),
  cpmkId: idWajib("CPMK yang diukur"),
  teknikAsesmenId: idWajib("Teknik penilaian"),
  nama: teksWajib("Nama komponen", 100),
  indikator: teksOpsional("Indikator penilaian", 2000),
  // Kolom numeric(5,2), bobot terhadap nilai akhir (SDD 7.2).
  bobot: desimalWajib("Bobot", 0, 100).refine((b) => typeof b !== "string" || new Decimal(b).gt(0), "Bobot harus lebih dari 0."),
});

export const skemaRencanaPenilaian = z.object({
  portofolioMkId: idWajib("Portofolio"),
  komponen: z
    .array(skemaBarisKomponen, "Rencana penilaian tidak valid.")
    .min(1, "Rencana penilaian minimal berisi satu komponen.")
    .max(100, "Rencana penilaian paling banyak berisi 100 komponen."),
});

export type MasukanRencanaPenilaian = z.output<typeof skemaRencanaPenilaian>;
export type MasukanBarisKomponen = MasukanRencanaPenilaian["komponen"][number];

/** Angka desimal untuk pesan, dengan koma sesuai penulisan bahasa Indonesia. */
const angka = (nilai: Decimal) => nilai.toString().replace(".", ",");

// --- Aturan murni -----------------------------------------------------------------------------

export interface KeadaanPortofolio {
  status: "DRAF" | "DIKUNCI";
  periode: PeriodeRingkas & { ditutup: boolean };
  /** Kelas paralel beserta status nilainya. */
  kelas: readonly { kodeKelas: string; statusNilai: StatusNilaiKelas }[];
}

/**
 * Alasan rencana penilaian hanya dapat dibaca, atau `null` bila masih dapat diubah. Dipakai
 * halaman (menyembunyikan tombol) dan layanan (menolak penyimpanan).
 */
export function alasanRencanaTerkunci(keadaan: KeadaanPortofolio): GalatLayanan | null {
  if (keadaan.status === "DIKUNCI") {
    return new GalatLayanan("PORTOFOLIO_DIKUNCI", "Portofolio ini sudah dikunci sehingga rencana penilaiannya hanya dapat dibaca (KF-PMK-20).");
  }
  if (keadaan.periode.ditutup) {
    return new GalatLayanan(
      "PERIODE_DITUTUP",
      `Periode ${labelPeriode(keadaan.periode)} sudah ditutup sehingga rencana penilaiannya hanya dapat dibaca (KF-DI-06).`,
    );
  }
  const diajukan = keadaan.kelas.filter((k) => k.statusNilai === "DIAJUKAN" || k.statusNilai === "DIVERIFIKASI");
  if (diajukan.length > 0) {
    const daftar = diajukan.map((k) => `${k.kodeKelas} (${LENCANA_STATUS_NILAI_KELAS[k.statusNilai].label})`).join(", ");
    return new GalatLayanan(
      "KELAS_SUDAH_DIAJUKAN",
      `Rencana penilaian tidak dapat diubah karena nilai kelas ${daftar} sudah diajukan. ` +
        "Rencana hanya dapat diubah selama belum ada kelas yang nilainya diajukan atau diverifikasi; kembalikan nilai kelas yang masih Diajukan lebih dulu.",
    );
  }
  return null;
}

/**
 * Pemeriksaan susunan setelah validasi per baris (fungsi murni): komponen unik, CPMK yang diukur
 * aktif, lalu KF-PMK-05 (setiap CPMK aktif memiliki komponen dan Σ bobot komponen = bobot CPMK).
 * Galat bobot memakai kunci rincian `cpmk.<id>`. Mengembalikan galat pertama, atau `null`.
 */
export function periksaRencanaPenilaian(
  cpmkAktif: readonly { id: number; kode: string; bobot: Decimal }[],
  komponen: readonly MasukanBarisKomponen[],
): GalatLayanan | null {
  const ids = komponen.flatMap((k) => (k.id === null ? [] : [k.id]));
  if (new Set(ids).size !== ids.length) {
    return new GalatLayanan("VALIDASI", "Rencana penilaian memuat komponen yang sama lebih dari sekali. Muat ulang halaman, lalu coba lagi.");
  }

  const rincianNama: Record<string, string[]> = {};
  const pertama = new Map<string, number>();
  komponen.forEach((k, i) => {
    const kunci = k.nama.toLocaleLowerCase("id");
    const sebelumnya = pertama.get(kunci);
    if (sebelumnya === undefined) pertama.set(kunci, i);
    else rincianNama[`komponen.${i}.nama`] = [`Nama ini sudah dipakai komponen ke-${sebelumnya + 1}.`];
  });
  if (Object.keys(rincianNama).length > 0) {
    return new GalatLayanan(
      "NAMA_GANDA",
      "Nama komponen harus unik agar kolom tabel nilai dapat dibedakan. Ganti nama yang ditandai.",
      rincianNama,
    );
  }

  const idAktif = new Set(cpmkAktif.map((c) => c.id));
  const rincianCpmk: Record<string, string[]> = {};
  komponen.forEach((k, i) => {
    if (!idAktif.has(k.cpmkId)) rincianCpmk[`komponen.${i}.cpmkId`] = ["CPMK ini nonaktif atau bukan milik mata kuliah ini. Pilih CPMK yang aktif."];
  });
  if (Object.keys(rincianCpmk).length > 0) {
    return new GalatLayanan("CPMK_TIDAK_TERSEDIA", "Sebagian komponen mengukur CPMK yang tidak tersedia. Periksa komponen yang ditandai.", rincianCpmk);
  }

  const masalah = periksaBobotKomponen(
    cpmkAktif,
    komponen.map((k) => ({ cpmkId: k.cpmkId, bobot: new Decimal(k.bobot) })),
  );
  if (masalah.length > 0) {
    const rincian: Record<string, string[]> = {};
    for (const m of masalah) {
      rincian[`cpmk.${m.cpmkId}`] = [
        m.jenis === "TANPA_KOMPONEN"
          ? `${m.kodeCpmk} belum diukur komponen mana pun; bobotnya ${angka(m.bobotCpmk)}%.`
          : `Jumlah bobot komponen ${m.kodeCpmk} ${angka(m.jumlahBobotKomponen)}%, seharusnya ${angka(m.bobotCpmk)}% sesuai bobot CPMK.`,
      ];
    }
    return new GalatLayanan(
      "BOBOT_KOMPONEN_TIDAK_SESUAI",
      "Rencana penilaian belum dapat disimpan: setiap CPMK harus diukur paling sedikit satu komponen, dan jumlah bobot komponennya harus sama dengan bobot CPMK (KF-PMK-05).",
      rincian,
    );
  }
  return null;
}

// --- Simpan (KF-PMK-04, 05) -------------------------------------------------------------------

const galatTidakDitemukan = () =>
  new GalatLayanan("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Muat ulang halaman, lalu coba lagi.");

/** Keadaan portofolio untuk `alasanRencanaTerkunci`. */
export async function keadaanPortofolio(db: Pick<Prisma.TransactionClient, "portofolioMk" | "kelas">, portofolioMkId: number) {
  const portofolio = await db.portofolioMk.findUnique({
    where: { id: portofolioMkId },
    select: {
      id: true,
      status: true,
      mataKuliahId: true,
      periodeAkademikId: true,
      periodeAkademik: { select: { tahunAjaran: true, semester: true, ditutup: true } },
    },
  });
  if (!portofolio) return null;
  const kelas = await db.kelas.findMany({
    where: { mataKuliahId: portofolio.mataKuliahId, periodeAkademikId: portofolio.periodeAkademikId },
    orderBy: { kodeKelas: "asc" },
    select: { kodeKelas: true, statusNilai: true },
  });
  return { portofolio, keadaan: { status: portofolio.status, periode: portofolio.periodeAkademik, kelas } satisfies KeadaanPortofolio };
}

/**
 * Menyimpan seluruh komponen penilaian satu portofolio. Komponen yang tidak lagi tercantum dihapus;
 * urutan kolom tabel nilai mengikuti susunan. Komponen tanpa perubahan tidak dicatat.
 */
export async function simpanRencanaPenilaian(aktor: Aktor, data: MasukanRencanaPenilaian) {
  return prisma.$transaction(async (tx) => {
    // Kunci baris portofolio agar penyimpanan tidak berselisih dengan penguncian (SDD 8.3).
    await tx.$queryRaw`SELECT id FROM portofolio_mk WHERE id = ${data.portofolioMkId} FOR UPDATE`;
    const hasil = await keadaanPortofolio(tx, data.portofolioMkId);
    if (!hasil) throw galatTidakDitemukan();
    const { portofolio, keadaan } = hasil;
    const terkunci = alasanRencanaTerkunci(keadaan);
    if (terkunci) throw terkunci;

    const cpmkAktif = await tx.cpmk.findMany({
      where: { mataKuliahId: portofolio.mataKuliahId, aktif: true },
      select: { id: true, kode: true, bobot: true },
    });
    const galatSusunan = periksaRencanaPenilaian(
      cpmkAktif.map((c) => ({ ...c, bobot: new Decimal(c.bobot.toString()) })),
      data.komponen,
    );
    if (galatSusunan) throw galatSusunan;

    const lama = await tx.komponenPenilaian.findMany({
      where: { portofolioMkId: portofolio.id },
      include: { _count: { select: { nilaiKomponen: true } } },
    });
    const lamaPerId = new Map(lama.map((k) => [k.id, k]));
    if (data.komponen.some((k) => k.id !== null && !lamaPerId.has(k.id))) {
      throw new GalatLayanan("TIDAK_DITEMUKAN", "Sebagian komponen sudah tidak ada. Muat ulang halaman, lalu susun kembali.");
    }

    // Komponen yang sudah dinilai tidak dapat dihapus atau dipindah ke CPMK lain.
    const dicantumkan = new Set(data.komponen.flatMap((k) => (k.id === null ? [] : [k.id])));
    const dihapus = lama.filter((k) => !dicantumkan.has(k.id));
    const dinilaiDihapus = dihapus.filter((k) => k._count.nilaiKomponen > 0);
    if (dinilaiDihapus.length > 0) {
      throw new GalatLayanan(
        "KOMPONEN_SUDAH_DINILAI",
        `Komponen ${dinilaiDihapus.map((k) => k.nama).join(", ")} sudah memiliki nilai sehingga tidak dapat dihapus. Cantumkan kembali komponen itu.`,
      );
    }
    const rincianPindah: Record<string, string[]> = {};
    data.komponen.forEach((k, i) => {
      const asal = k.id === null ? undefined : lamaPerId.get(k.id);
      if (asal && asal._count.nilaiKomponen > 0 && asal.cpmkId !== k.cpmkId) {
        rincianPindah[`komponen.${i}.cpmkId`] = ["Komponen ini sudah memiliki nilai sehingga CPMK yang diukurnya tidak dapat diubah."];
      }
    });
    if (Object.keys(rincianPindah).length > 0) {
      throw new GalatLayanan("KOMPONEN_SUDAH_DINILAI", "Sebagian komponen sudah memiliki nilai. Kembalikan CPMK pada komponen yang ditandai.", rincianPindah);
    }

    // Teknik asesmen nonaktif hanya boleh tetap melekat pada komponen yang sudah memakainya.
    const idTeknik = [...new Set(data.komponen.map((k) => k.teknikAsesmenId))];
    const teknik = new Map((await tx.refTeknikAsesmen.findMany({ where: { id: { in: idTeknik } }, select: { id: true, aktif: true } })).map((t) => [t.id, t]));
    const rincianTeknik: Record<string, string[]> = {};
    data.komponen.forEach((k, i) => {
      const t = teknik.get(k.teknikAsesmenId);
      const melekat = k.id !== null && lamaPerId.get(k.id)!.teknikAsesmenId === k.teknikAsesmenId;
      if (!t || (!t.aktif && !melekat)) rincianTeknik[`komponen.${i}.teknikAsesmenId`] = ["Teknik penilaian nonaktif atau tidak dikenal. Pilih teknik yang aktif."];
    });
    if (Object.keys(rincianTeknik).length > 0) {
      throw new GalatLayanan("TEKNIK_TIDAK_VALID", "Sebagian teknik penilaian tidak dapat dipilih. Periksa komponen yang ditandai.", rincianTeknik);
    }

    const lingkup = await lingkupMataKuliah(tx, portofolio.mataKuliahId);
    for (const k of dihapus) {
      const { _count: jumlah, ...dataLama } = k;
      void jumlah; // komponen yang dihapus dipastikan belum dinilai di atas
      await tx.komponenPenilaian.delete({ where: { id: k.id } });
      await catatAudit(tx, { ...aktor, aksi: "HAPUS", namaTabel: "komponen_penilaian", lingkup, idRekaman: k.id, dataSebelum: keJson(dataLama) });
    }

    for (const [i, k] of data.komponen.entries()) {
      const isi = { cpmkId: k.cpmkId, teknikAsesmenId: k.teknikAsesmenId, nama: k.nama, indikator: k.indikator, bobot: k.bobot, urutan: i + 1 };
      if (k.id === null) {
        const baru = await tx.komponenPenilaian.create({ data: { ...isi, portofolioMkId: portofolio.id } });
        await catatAudit(tx, { ...aktor, aksi: "TAMBAH", namaTabel: "komponen_penilaian", lingkup, idRekaman: baru.id, dataSesudah: keJson(baru) });
        continue;
      }
      const { _count: jumlah, ...dataLama } = lamaPerId.get(k.id)!;
      void jumlah;
      const sama =
        dataLama.cpmkId === isi.cpmkId &&
        dataLama.teknikAsesmenId === isi.teknikAsesmenId &&
        dataLama.nama === isi.nama &&
        dataLama.indikator === isi.indikator &&
        dataLama.bobot.equals(isi.bobot) &&
        dataLama.urutan === isi.urutan;
      if (sama) continue;
      const baru = await tx.komponenPenilaian.update({ where: { id: k.id }, data: isi });
      await catatAudit(tx, {
        ...aktor,
        aksi: "UBAH",
        namaTabel: "komponen_penilaian",
        lingkup,
        idRekaman: k.id,
        dataSebelum: keJson(dataLama),
        dataSesudah: keJson(baru),
      });
    }
    // SDD 8.2: perubahan komponen atau bobot menghitung ulang seluruh portofolio (KF-HIT-01).
    await hitungUlangPortofolioMk(tx, portofolio.id);
  });
}
