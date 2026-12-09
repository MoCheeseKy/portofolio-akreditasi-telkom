import "server-only";

/**
 * Aturan peran dan lingkup sebagai fungsi murni (SDD 9.1, 9.2) agar dapat diuji tanpa basis data.
 * Pengambilan data ada di `peran.ts`.
 */
import type { PeranGlobal } from "@/generated/prisma/enums";
import { bandingkanPeriodeTerbaru, labelPeriode, type PeriodeRingkas } from "@/lib/format/periods";
import { JENIS_PERAN, LABEL_PERAN, kunciPeran, type LingkupPeran, type PilihanPeran } from "@/lib/constants/roles";

type Periode = PeriodeRingkas & { id: number };

/** Data mentah penugasan satu pengguna yang masih berlaku. */
export interface DataPenugasan {
  peranGlobal: { peran: PeranGlobal; fakultas: { id: number; nama: string } | null }[];
  /** Nama prodi sudah memuat jenjang, misalnya "S1 Informatika". */
  kaprodi: { prodi: { id: number; nama: string } }[];
  koordinator: { mataKuliah: { id: number; kode: string; nama: string }; periode: Periode }[];
  /** Periode tempat pengguna menjadi dosen pengampu (boleh berulang). */
  mengajar: Periode[];
}

export interface PeranPengguna extends PilihanPeran {
  lingkup: LingkupPeran;
}

const SELURUH_DATA = "Seluruh data";

function peran(lingkup: LingkupPeran, keterangan: string): PeranPengguna {
  return { kunci: kunciPeran(lingkup), jenis: lingkup.jenis, label: LABEL_PERAN[lingkup.jenis], keterangan, lingkup };
}

/**
 * Daftar peran untuk pengalih peran (KF-AUT-04), urut Admin, Penjamin Mutu, Kaprodi,
 * Koordinator, Dosen; di dalam jenis yang sama, periode terbaru lebih dulu. Peran pertama menjadi
 * peran aktif bawaan.
 */
export function susunDaftarPeran(data: DataPenugasan): PeranPengguna[] {
  const hasil: PeranPengguna[] = [];

  const adminGlobal = data.peranGlobal.some((p) => p.peran === "ADMIN");
  for (const p of data.peranGlobal) {
    if (p.peran === "ADMIN") {
      hasil.push(peran({ jenis: "ADMIN", fakultasId: null }, SELURUH_DATA));
    } else if (p.peran === "ADMIN_FAKULTAS" && p.fakultas && !adminGlobal) {
      hasil.push(peran({ jenis: "ADMIN", fakultasId: p.fakultas.id }, p.fakultas.nama));
    } else if (p.peran === "PENJAMIN_MUTU") {
      hasil.push(
        peran({ jenis: "PENJAMIN_MUTU", fakultasId: p.fakultas?.id ?? null }, p.fakultas?.nama ?? SELURUH_DATA),
      );
    }
  }

  for (const { prodi } of data.kaprodi) {
    hasil.push(peran({ jenis: "KAPRODI", prodiId: prodi.id }, prodi.nama));
  }

  const koordinator = [...data.koordinator].sort(
    (a, b) => bandingkanPeriodeTerbaru(a.periode, b.periode) || a.mataKuliah.kode.localeCompare(b.mataKuliah.kode),
  );
  for (const { mataKuliah, periode } of koordinator) {
    hasil.push(
      peran(
        { jenis: "KOORDINATOR", mataKuliahId: mataKuliah.id, periodeId: periode.id },
        `${mataKuliah.nama} — ${labelPeriode(periode)}`,
      ),
    );
  }

  const periodeMengajar = [...new Map(data.mengajar.map((p) => [p.id, p])).values()].sort(bandingkanPeriodeTerbaru);
  for (const periode of periodeMengajar) {
    hasil.push(peran({ jenis: "DOSEN", periodeId: periode.id }, labelPeriode(periode)));
  }

  // Urutan jenis mengikuti JENIS_PERAN; sort stabil menjaga urutan di dalam jenis.
  return hasil.sort((a, b) => JENIS_PERAN.indexOf(a.jenis) - JENIS_PERAN.indexOf(b.jenis));
}

/** Kedudukan objek yang diminta di dalam struktur organisasi, akademik, dan pengampuan. */
export interface JejakObjek {
  /** Kosong untuk data lintas fakultas (perguruan tinggi, periode), yang hanya terjangkau lingkup seluruh data. */
  fakultasId: number | null;
  prodiId: number | null;
  mataKuliahId: number | null;
  periodeId: number | null;
  /** Dosen pengampu kelas yang diminta, atau seluruh kelas mata kuliah itu pada periode yang diminta. */
  pengampuDosenId: readonly number[];
}

/**
 * SDD 9.2 langkah 4: apakah objek berada di dalam lingkup peran aktif. `dosenId` adalah data dosen
 * milik pengguna (kosong bila pengguna bukan dosen).
 */
export function dalamLingkup(lingkup: LingkupPeran, dosenId: number | null, jejak: JejakObjek): boolean {
  switch (lingkup.jenis) {
    case "ADMIN":
    case "PENJAMIN_MUTU":
      return lingkup.fakultasId === null || lingkup.fakultasId === jejak.fakultasId;
    case "KAPRODI":
      return jejak.prodiId === lingkup.prodiId;
    case "KOORDINATOR":
      // CPMK melekat pada mata kuliah tanpa periode; objek berperiode harus pada periode penugasan.
      return (
        jejak.mataKuliahId === lingkup.mataKuliahId && (jejak.periodeId === null || jejak.periodeId === lingkup.periodeId)
      );
    case "DOSEN":
      return dosenId !== null && jejak.periodeId === lingkup.periodeId && jejak.pengampuDosenId.includes(dosenId);
  }
}
