/** Label tampilan log audit (UI-13). Hanya data dan fungsi murni sehingga aman dipakai di klien. */
import type { AksiAudit } from "@/generated/prisma/enums";
import { JENIS_PERAN, LABEL_PERAN, type JenisPeran } from "@/lib/constants/roles";

export const LABEL_AKSI: Record<AksiAudit, string> = {
  TAMBAH: "Tambah",
  UBAH: "Ubah",
  HAPUS: "Hapus",
  MASUK: "Masuk",
  AJUKAN: "Ajukan",
  VERIFIKASI: "Verifikasi",
  KEMBALIKAN: "Kembalikan",
  KUNCI: "Kunci",
  FINALKAN: "Finalkan",
  BUKA_KUNCI: "Buka kunci",
};

/** Nama objek untuk kolom `nama_tabel`; tabel yang belum terdaftar ditampilkan apa adanya. */
const LABEL_TABEL: Record<string, string> = {
  perguruan_tinggi: "Perguruan tinggi",
  fakultas: "Fakultas",
  prodi: "Program studi",
  kurikulum: "Kurikulum",
  parameter_penilaian: "Parameter penilaian",
  periode_akademik: "Periode akademik",
  pengguna: "Akun pengguna",
  dosen: "Dosen",
  mahasiswa: "Mahasiswa",
  mata_kuliah: "Mata kuliah",
  kelas: "Kelas",
  kelas_dosen: "Dosen pengampu",
  kelas_mahasiswa: "Peserta kelas",
  penugasan_kaprodi: "Penugasan Kaprodi",
  penugasan_koordinator: "Penugasan Koordinator",
  profil_lulusan: "Profil Lulusan",
  cpl: "CPL",
  cpmk: "CPMK",
  cpmk_cpl: "Keterkaitan CPMK–CPL",
  ref_metode_pembelajaran: "Metode pembelajaran",
  ref_teknik_asesmen: "Teknik asesmen",
  ref_jenis_dokumen: "Jenis dokumen",
  portofolio_mk: "Portofolio Mata Kuliah",
  portofolio_prodi: "Portofolio Program Studi",
  komponen_penilaian: "Komponen penilaian",
  nilai_komponen: "Nilai komponen",
  cqi_mk: "Rencana CQI mata kuliah",
  cqi_prodi: "Rencana perbaikan program studi",
  dokumen: "Dokumen pendukung",
  catatan_tinjauan: "Catatan tinjauan",
  notifikasi: "Notifikasi",
};

/** Nama tabel yang memiliki label tampilan; dipakai tes agar setiap tabel yang diaudit tidak tampil mentah. */
export const TABEL_BERLABEL: readonly string[] = Object.keys(LABEL_TABEL);

export function labelTabel(namaTabel: string): string {
  return LABEL_TABEL[namaTabel] ?? namaTabel;
}

/** Nama peran dari kunci peran aktif yang tersimpan, misalnya `KAPRODI:prodi=1` menjadi "Kaprodi". */
export function labelKunciPeran(kunci: string | null): string | null {
  if (!kunci) return null;
  const jenis = kunci.split(":")[0];
  return (JENIS_PERAN as readonly string[]).includes(jenis ?? "") ? LABEL_PERAN[jenis as JenisPeran] : kunci;
}
