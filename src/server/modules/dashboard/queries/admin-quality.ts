import "server-only";

import { prisma } from "@/server/infra/db";
import { susunKelengkapan, tahapanPortofolio, type KelengkapanProdi, type TahapanDraf } from "../metrics/completeness";
import { dataKesiapanFinal } from "@/server/workflows/program-portfolio-finalize";
import { kunciAngkatan } from "../metrics/cohort-attainment";
import {
  hambatanDraf,
  susunKelengkapanProdi,
  tahapanPortofolioProdi,
  type KeadaanPortofolioProdi,
  type KelengkapanPortofolioProdi,
  type TahapanProdi,
} from "../metrics/program-completeness";

/*
 * Dasbor Admin dan Penjamin Mutu (KF-LAP-08, UI-02): kelengkapan Portofolio Mata Kuliah per program studi pada
 * satu periode, dalam lingkup peran aktif (seluruh data atau satu fakultas). Program studi aktif tanpa
 * portofolio tetap ditampilkan. Dasbor Kaprodi (KF-LAP-06) memakai fungsi yang sama untuk satu program studi.
 * Kelengkapan Portofolio Program Studi (`dasborKelengkapanProdi`) mengikuti aturan di `kelengkapan-prodi.ts`.
 */

export interface BarisKelengkapan extends KelengkapanProdi {
  nama: string;
  fakultas: string;
}

export interface PortofolioTertahan {
  id: number;
  prodiId: number;
  mataKuliah: { kode: string; nama: string };
  tahapan: TahapanDraf;
}

export async function dasborKelengkapan(fakultasId: number | null, periodeId: number, prodiId?: number) {
  const lingkupProdi = prodiId !== undefined ? { id: prodiId } : fakultasId === null ? {} : { fakultasId };
  const [prodi, portofolio, jenisWajib] = await Promise.all([
    prisma.prodi.findMany({
      where: {
        ...lingkupProdi,
        OR: [{ aktif: true }, { kurikulum: { some: { mataKuliah: { some: { portofolioMk: { some: { periodeAkademikId: periodeId } } } } } } }],
      },
      orderBy: [{ fakultas: { nama: "asc" } }, { nama: "asc" }],
      select: { id: true, nama: true, fakultas: { select: { nama: true } } },
    }),
    prisma.portofolioMk.findMany({
      where: { periodeAkademikId: periodeId, mataKuliah: { kurikulum: { prodi: lingkupProdi } } },
      orderBy: { mataKuliah: { kode: "asc" } },
      select: {
        id: true,
        status: true,
        mataKuliahId: true,
        mataKuliah: { select: { kode: true, nama: true, kurikulum: { select: { prodiId: true } } } },
      },
    }),
    prisma.refJenisDokumen.findMany({ where: { level: "MATA_KULIAH", wajib: true }, select: { id: true } }),
  ]);

  const idMk = portofolio.map((p) => p.mataKuliahId);
  const [kelas, koordinator, dokumen] = await Promise.all([
    prisma.kelas.findMany({ where: { periodeAkademikId: periodeId, mataKuliahId: { in: idMk } }, select: { mataKuliahId: true, statusNilai: true } }),
    prisma.penugasanKoordinator.findMany({ where: { periodeAkademikId: periodeId, mataKuliahId: { in: idMk } }, select: { mataKuliahId: true } }),
    prisma.dokumen.findMany({
      where: { portofolioMkId: { in: portofolio.map((p) => p.id) }, jenisDokumenId: { in: jenisWajib.map((j) => j.id) } },
      distinct: ["portofolioMkId", "jenisDokumenId"],
      select: { portofolioMkId: true },
    }),
  ]);

  const adaKoordinator = new Set(koordinator.map((k) => k.mataKuliahId));
  const jenisTerpenuhi = new Map<number, number>();
  for (const d of dokumen) jenisTerpenuhi.set(d.portofolioMkId!, (jenisTerpenuhi.get(d.portofolioMkId!) ?? 0) + 1);

  const keadaan = portofolio.map((p) => ({
    id: p.id,
    mataKuliah: { kode: p.mataKuliah.kode, nama: p.mataKuliah.nama },
    prodiId: p.mataKuliah.kurikulum.prodiId,
    status: p.status,
    adaKoordinator: adaKoordinator.has(p.mataKuliahId),
    statusKelas: kelas.filter((k) => k.mataKuliahId === p.mataKuliahId).map((k) => k.statusNilai),
    dokumenWajibLengkap: (jenisTerpenuhi.get(p.id) ?? 0) >= jenisWajib.length,
  }));

  const rekap = susunKelengkapan(
    prodi.map((x) => x.id),
    keadaan,
  );
  const baris: BarisKelengkapan[] = rekap.map((r, i) => ({ ...r, nama: prodi[i]!.nama, fakultas: prodi[i]!.fakultas.nama }));
  const tertahan: PortofolioTertahan[] = keadaan.flatMap((k) => {
    const tahapan = tahapanPortofolio(k);
    return tahapan === null ? [] : [{ id: k.id, prodiId: k.prodiId, mataKuliah: k.mataKuliah, tahapan }];
  });
  return { baris, tertahan };
}

// --- Portofolio Program Studi -----------------------------------------------------------------

export interface BarisKelengkapanProdi extends KelengkapanPortofolioProdi {
  nama: string;
  fakultas: string;
}

export interface PortofolioProdiTertahan {
  kunci: string;
  /** Kosong bila portofolio belum dibuat. */
  id: number | null;
  prodiId: number;
  kurikulum: string;
  angkatan: number;
  tahapan: TahapanProdi;
}

/** KF-LAP-08: kelengkapan Portofolio Program Studi per program studi pada satu periode pelaporan. */
export async function dasborKelengkapanProdi(fakultasId: number | null, periodeId: number) {
  const lingkupProdi = fakultasId === null ? {} : { fakultasId };
  const [prodi, kelompok, portofolio] = await Promise.all([
    prisma.prodi.findMany({
      where: { ...lingkupProdi, OR: [{ aktif: true }, { portofolioProdi: { some: { periodeAkademikId: periodeId } } }] },
      orderBy: [{ fakultas: { nama: "asc" } }, { nama: "asc" }],
      select: { id: true, nama: true, fakultas: { select: { nama: true } } },
    }),
    prisma.mahasiswa.groupBy({
      by: ["kurikulumId", "angkatan"],
      where: { status: { in: ["AKTIF", "CUTI"] }, kurikulum: { aktif: true, prodi: { ...lingkupProdi, aktif: true } } },
    }),
    prisma.portofolioProdi.findMany({
      where: { periodeAkademikId: periodeId, prodi: lingkupProdi },
      select: { id: true, prodiId: true, kurikulumId: true, angkatan: true, status: true },
    }),
  ]);
  const kurikulum = new Map(
    (
      await prisma.kurikulum.findMany({
        where: { id: { in: [...new Set([...kelompok.map((k) => k.kurikulumId), ...portofolio.map((p) => p.kurikulumId)])] } },
        select: { id: true, kode: true, prodiId: true },
      })
    ).map((k) => [k.id, k]),
  );

  // Kombinasi yang seharusnya ada, ditambah portofolio yang sudah dibuat di luar kombinasi itu.
  const kombinasi = new Map<string, { kurikulumId: number; angkatan: number }>();
  for (const k of kelompok) kombinasi.set(kunciAngkatan(k.kurikulumId, k.angkatan), { kurikulumId: k.kurikulumId, angkatan: k.angkatan });
  for (const p of portofolio) kombinasi.set(kunciAngkatan(p.kurikulumId, p.angkatan), { kurikulumId: p.kurikulumId, angkatan: p.angkatan });
  const milik = new Map(portofolio.map((p) => [kunciAngkatan(p.kurikulumId, p.angkatan), p]));

  const keadaan = await Promise.all(
    [...kombinasi].map(async ([kunci, k]) => {
      const p = milik.get(kunci) ?? null;
      const kur = kurikulum.get(k.kurikulumId)!;
      let isi: KeadaanPortofolioProdi["portofolio"] = null;
      if (p?.status === "FINAL") {
        isi = {
          status: "FINAL",
          mkBelumDikunci: false,
          penyebabKurang: false,
          perbaikanKurang: false,
          kesimpulanKosong: false,
          dokumenKurang: false,
        };
      } else if (p) {
        // Hambatan Draf dihitung dari syarat finalisasi yang sama dengan halaman portofolio (rekap CPL terkini).
        const kesiapan = await dataKesiapanFinal(p.id);
        isi = kesiapan ? hambatanDraf(kesiapan.data, kesiapan.belumDikunci.length) : null;
      }
      return { kunci, id: p?.id ?? null, prodiId: kur.prodiId, kurikulum: kur.kode, angkatan: k.angkatan, portofolio: isi };
    }),
  );

  const rekap = susunKelengkapanProdi(
    prodi.map((x) => x.id),
    keadaan,
  );
  const baris: BarisKelengkapanProdi[] = rekap.map((r, i) => ({ ...r, nama: prodi[i]!.nama, fakultas: prodi[i]!.fakultas.nama }));
  const tertahan: PortofolioProdiTertahan[] = keadaan
    .flatMap((k) => {
      const tahapan = tahapanPortofolioProdi(k);
      return tahapan === null ? [] : [{ kunci: k.kunci, id: k.id, prodiId: k.prodiId, kurikulum: k.kurikulum, angkatan: k.angkatan, tahapan }];
    })
    .sort((a, b) => a.kurikulum.localeCompare(b.kurikulum, "id") || b.angkatan - a.angkatan);
  return { baris, tertahan };
}
