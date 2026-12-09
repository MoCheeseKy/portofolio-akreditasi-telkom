import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";

import { prisma } from "@/server/infra/db";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { COOKIE_PERAN_AKTIF, type JenisPeran } from "@/lib/constants/roles";
import { tanggalHariIni } from "@/lib/format/date";
import { AksesDitolak } from "@/server/shared/errors";
import { dalamLingkup, susunDaftarPeran, type JejakObjek, type PeranPengguna } from "./scope";
import type { Aktor } from "@/server/shared/audit";
import { wajibSesi, type PenggunaSesi } from "./session";

const PILIH_PERIODE = { id: true, tahunAjaran: true, semester: true } as const;

/** Peran yang sedang berlaku untuk satu pengguna (SDD 9.1). */
export async function daftarPeranPengguna(
  penggunaId: number,
  sekarang: Date = new Date(),
): Promise<{ dosenId: number | null; daftar: PeranPengguna[] }> {
  const hariIni = tanggalHariIni(sekarang);
  const periodeBerjalan = { ditutup: false };

  const [peranGlobal, dosen] = await Promise.all([
    prisma.penggunaPeran.findMany({
      where: { penggunaId, OR: [{ berlakuSampai: null }, { berlakuSampai: { gte: hariIni } }] },
      select: { peran: true, fakultas: { select: { id: true, nama: true } } },
    }),
    prisma.dosen.findUnique({
      where: { penggunaId },
      select: {
        id: true,
        aktif: true,
        penugasanKaprodi: {
          where: { tanggalSelesai: null, tanggalMulai: { lte: hariIni } },
          select: { prodi: { select: { id: true, nama: true } } },
        },
        penugasanKoordinator: {
          where: { periodeAkademik: periodeBerjalan },
          select: { mataKuliah: { select: { id: true, kode: true, nama: true } }, periodeAkademik: { select: PILIH_PERIODE } },
        },
        kelasDosen: {
          where: { kelas: { periodeAkademik: periodeBerjalan } },
          select: { kelas: { select: { periodeAkademik: { select: PILIH_PERIODE } } } },
        },
      },
    }),
  ]);

  // Dosen nonaktif tidak memegang peran turunan penugasan.
  const dosenAktif = dosen?.aktif ? dosen : null;
  const daftar = susunDaftarPeran({
    peranGlobal,
    kaprodi: dosenAktif?.penugasanKaprodi ?? [],
    koordinator: (dosenAktif?.penugasanKoordinator ?? []).map((p) => ({ mataKuliah: p.mataKuliah, periode: p.periodeAkademik })),
    mengajar: (dosenAktif?.kelasDosen ?? []).map((k) => k.kelas.periodeAkademik),
  });
  return { dosenId: dosenAktif?.id ?? null, daftar };
}

export interface KonteksPeran {
  pengguna: PenggunaSesi;
  dosenId: number | null;
  /** Seluruh peran pengguna untuk pengalih peran (KF-AUT-04). */
  daftar: PeranPengguna[];
  /** Peran pada cookie bila masih berlaku; bila tidak, peran pertama; kosong bila tidak punya peran. */
  aktif: PeranPengguna | null;
}

/**
 * SDD 9.2 langkah 1–2: sesi, lalu peran aktif dari cookie `peran_aktif` yang dicocokkan dengan
 * peran yang benar-benar dimiliki. Di-cache per permintaan.
 */
export const ambilPeranAktif = cache(async (): Promise<KonteksPeran> => {
  const pengguna = await wajibSesi();
  const { dosenId, daftar } = await daftarPeranPengguna(pengguna.id);
  const kunci = (await cookies()).get(COOKIE_PERAN_AKTIF)?.value;
  const aktif = daftar.find((p) => p.kunci === kunci) ?? daftar[0] ?? null;
  return { pengguna, dosenId, daftar, aktif };
});

const PESAN_TANPA_PERAN = "Akun Anda belum memiliki peran atau penugasan yang berlaku. Hubungi Admin program studi untuk mendapatkan penugasan.";

/** SDD 9.2 langkah 3 dalam bentuk hasil, untuk halaman yang menampilkan pesan akses ditolak. */
export async function cekPeran(izin: readonly JenisPeran[]): Promise<HasilAksi<PeranPengguna>> {
  const { aktif } = await ambilPeranAktif();
  if (!aktif) return gagal("AKSES_DITOLAK", PESAN_TANPA_PERAN);
  if (!izin.includes(aktif.jenis)) {
    return gagal(
      "AKSES_DITOLAK",
      `Peran aktif Anda (${aktif.label}) tidak berhak membuka atau mengubah data ini. ` +
        "Pilih peran yang sesuai melalui pengalih peran di kepala halaman.",
    );
  }
  return berhasil(aktif);
}

/** SDD 9.2 langkah 3: melempar `AksesDitolak` bila peran aktif tidak termasuk `izin`. */
export async function wajibPeran(izin: readonly JenisPeran[]): Promise<PeranPengguna> {
  const hasil = await cekPeran(izin);
  if (!hasil.ok) throw new AksesDitolak(hasil.pesan);
  return hasil.data;
}

/** Objek yang lingkupnya diperiksa. Jenis objek lain ditambahkan bersama modulnya. */
export type ObjekLingkup =
  /** Data lintas fakultas (perguruan tinggi, fakultas baru, periode): hanya Admin seluruh data. */
  | { jenis: "seluruhData" }
  | { jenis: "fakultas"; id: number }
  | { jenis: "prodi"; id: number }
  | { jenis: "kurikulum"; id: number }
  /** Dosen tanpa homebase dianggap data lintas fakultas. */
  | { jenis: "dosen"; id: number }
  | { jenis: "mahasiswa"; id: number }
  /** `periodeId` diisi untuk data per periode (misalnya portofolio); CPMK tidak berperiode. */
  | { jenis: "mataKuliah"; id: number; periodeId?: number }
  | { jenis: "kelas"; id: number }
  /** Portofolio Mata Kuliah: diperiksa sebagai mata kuliahnya pada periode portofolio. */
  | { jenis: "portofolioMk"; id: number }
  /** Portofolio Program Studi: diperiksa sebagai program studinya, sehingga tidak terjangkau Dosen dan Koordinator. */
  | { jenis: "portofolioProdi"; id: number };

const PILIH_PRODI = { select: { id: true, fakultasId: true } } as const;

/** Kedudukan objek di struktur organisasi; kosong bila objek tidak ditemukan. */
async function jejakObjek(objek: ObjekLingkup): Promise<JejakObjek | null> {
  const kosong = { prodiId: null, mataKuliahId: null, periodeId: null, pengampuDosenId: [] };
  switch (objek.jenis) {
    case "seluruhData":
      return { ...kosong, fakultasId: null };
    case "fakultas": {
      const fakultas = await prisma.fakultas.findUnique({ where: { id: objek.id }, select: { id: true } });
      return fakultas && { ...kosong, fakultasId: fakultas.id };
    }
    case "prodi": {
      const prodi = await prisma.prodi.findUnique({ where: { id: objek.id }, select: { id: true, fakultasId: true } });
      return prodi && { ...kosong, fakultasId: prodi.fakultasId, prodiId: prodi.id };
    }
    case "kurikulum": {
      const kurikulum = await prisma.kurikulum.findUnique({ where: { id: objek.id }, select: { prodi: PILIH_PRODI } });
      return kurikulum && { ...kosong, fakultasId: kurikulum.prodi.fakultasId, prodiId: kurikulum.prodi.id };
    }
    case "dosen": {
      const dosen = await prisma.dosen.findUnique({ where: { id: objek.id }, select: { prodi: PILIH_PRODI } });
      if (!dosen) return null;
      return { ...kosong, fakultasId: dosen.prodi?.fakultasId ?? null, prodiId: dosen.prodi?.id ?? null };
    }
    case "mahasiswa": {
      const mahasiswa = await prisma.mahasiswa.findUnique({ where: { id: objek.id }, select: { prodi: PILIH_PRODI } });
      return mahasiswa && { ...kosong, fakultasId: mahasiswa.prodi.fakultasId, prodiId: mahasiswa.prodi.id };
    }
    case "mataKuliah": {
      const periodeId = objek.periodeId ?? null;
      const [mataKuliah, pengampu] = await Promise.all([
        prisma.mataKuliah.findUnique({
          where: { id: objek.id },
          select: { id: true, kurikulum: { select: { prodi: PILIH_PRODI } } },
        }),
        periodeId === null
          ? Promise.resolve([])
          : prisma.kelasDosen.findMany({
              where: { kelas: { mataKuliahId: objek.id, periodeAkademikId: periodeId } },
              select: { dosenId: true },
            }),
      ]);
      if (!mataKuliah) return null;
      const { prodi } = mataKuliah.kurikulum;
      return {
        fakultasId: prodi.fakultasId,
        prodiId: prodi.id,
        mataKuliahId: mataKuliah.id,
        periodeId,
        pengampuDosenId: pengampu.map((p) => p.dosenId),
      };
    }
    case "portofolioProdi": {
      const portofolio = await prisma.portofolioProdi.findUnique({ where: { id: objek.id }, select: { prodiId: true } });
      return portofolio && jejakObjek({ jenis: "prodi", id: portofolio.prodiId });
    }
    case "portofolioMk": {
      const portofolio = await prisma.portofolioMk.findUnique({ where: { id: objek.id }, select: { mataKuliahId: true, periodeAkademikId: true } });
      return portofolio && jejakObjek({ jenis: "mataKuliah", id: portofolio.mataKuliahId, periodeId: portofolio.periodeAkademikId });
    }
    case "kelas": {
      const kelas = await prisma.kelas.findUnique({
        where: { id: objek.id },
        select: {
          mataKuliahId: true,
          periodeAkademikId: true,
          mataKuliah: { select: { kurikulum: { select: { prodi: PILIH_PRODI } } } },
          kelasDosen: { select: { dosenId: true } },
        },
      });
      if (!kelas) return null;
      const { prodi } = kelas.mataKuliah.kurikulum;
      return {
        fakultasId: prodi.fakultasId,
        prodiId: prodi.id,
        mataKuliahId: kelas.mataKuliahId,
        periodeId: kelas.periodeAkademikId,
        pengampuDosenId: kelas.kelasDosen.map((k) => k.dosenId),
      };
    }
  }
}

/**
 * SDD 9.2 langkah 4: melempar `AksesDitolak` bila objek berada di luar lingkup peran aktif
 * (KF-AUT-06). Objek yang tidak ditemukan juga ditolak agar keberadaannya tidak terungkap.
 */
export async function wajibLingkup(objek: ObjekLingkup): Promise<void> {
  const { aktif, dosenId } = await ambilPeranAktif();
  if (!aktif) throw new AksesDitolak(PESAN_TANPA_PERAN);
  const jejak = await jejakObjek(objek);
  if (!jejak || !dalamLingkup(aktif.lingkup, dosenId, jejak)) {
    throw new AksesDitolak(
      `Data ini berada di luar lingkup peran aktif Anda (${aktif.label} — ${aktif.keterangan}). ` +
        "Bila Anda memegang peran lain yang sesuai, pilih peran itu melalui pengalih peran.",
    );
  }
}

/**
 * Alamat IP klien untuk log audit (KF-PDK-01): `x-forwarded-for` (yang di produksi diisi ulang oleh platform
 * hosting), lalu `x-real-ip`. Nilai mentah; `catatAudit` hanya menyimpan alamat IPv4/IPv6 pertama yang valid.
 */
export async function alamatIpPermintaan(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for") ?? h.get("x-real-ip");
}

/**
 * SDD 9.2 langkah 3–4 sekaligus untuk Server Action: memastikan peran aktif termasuk `izin` dan,
 * bila diberikan, objek berada di dalam lingkupnya. Mengembalikan pelaku untuk log audit.
 */
export async function wajibAktor(izin: readonly JenisPeran[], ...objek: ObjekLingkup[]): Promise<Aktor> {
  const peran = await wajibPeran(izin);
  for (const o of objek) await wajibLingkup(o);
  const { pengguna } = await ambilPeranAktif();
  return { penggunaId: pengguna.id, peranAktif: peran.kunci, alamatIp: await alamatIpPermintaan() };
}
