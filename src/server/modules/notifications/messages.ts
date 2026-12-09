/*
 * Isi notifikasi KF-PDK-04 (fungsi murni). Keputusan pemilik produk (7 Desember 2026):
 * - tenggat input nilai: dosen pengampu kelas yang nilainya belum diajukan (Draf atau Dikembalikan), H-7 dan H-1;
 * - kelas diajukan: Koordinator Mata Kuliah; kelas dikembalikan: dosen pengampu kelas itu;
 * - portofolio dikunci: seluruh dosen pengampu mata kuliah itu dan Kaprodi program studinya;
 * - CQI jatuh tempo: rencana Direncanakan atau Berjalan dianggap jatuh tempo saat periode sesudah periode
 *   portofolionya menjadi aktif; dikirim sekali ke Koordinator Mata Kuliah atau Kaprodi.
 * Judul juga menjadi kunci agar pengingat terjadwal tidak terkirim dua kali, jadi memuat identitas objeknya.
 */

export interface IsiNotifikasi {
  judul: string;
  isi: string;
  /** Rute antarmuka, diawali "/". */
  tautan: string;
}

export interface KonteksKelas {
  kelasId: number;
  kodeKelas: string;
  kodeMk: string;
  namaMk: string;
  periode: string;
  portofolioMkId: number | null;
}

/** Batas panjang kolom `notifikasi.judul`. */
export const MAKS_JUDUL = 150;
const potong = (teks: string, maks: number) => (teks.length <= maks ? teks : `${teks.slice(0, maks - 1)}…`);
const jadi = (n: IsiNotifikasi): IsiNotifikasi => ({ ...n, judul: potong(n.judul, MAKS_JUDUL) });

/** Halaman nilai kelas, atau daftar portofolio bila portofolionya belum ada. */
export const tautanNilaiKelas = (k: Pick<KonteksKelas, "kelasId" | "portofolioMkId">) =>
  k.portofolioMkId === null ? "/course-portfolios" : `/course-portfolios/${k.portofolioMkId}/classes/${k.kelasId}/grades`;

const labelKelas = (k: KonteksKelas) => `${k.kodeMk} ${k.namaMk} kelas ${k.kodeKelas} (${k.periode})`;

export function pesanKelasDiajukan(k: KonteksKelas, pengaju: string): IsiNotifikasi {
  return jadi({
    judul: `Nilai kelas ${k.kodeKelas} ${k.kodeMk} diajukan`,
    isi: `${pengaju} mengajukan nilai ${labelKelas(k)}. Periksa lalu verifikasi atau kembalikan nilainya.`,
    tautan: tautanNilaiKelas(k),
  });
}

export function pesanKelasDikembalikan(k: KonteksKelas, pengembali: string, catatan: string): IsiNotifikasi {
  return jadi({
    judul: `Nilai kelas ${k.kodeKelas} ${k.kodeMk} dikembalikan`,
    isi: `${pengembali} mengembalikan nilai ${labelKelas(k)} dengan catatan: "${catatan}". Perbaiki nilainya, lalu ajukan kembali.`,
    tautan: tautanNilaiKelas(k),
  });
}

export function pesanPortofolioDikunci(p: { id: number; kodeMk: string; namaMk: string; periode: string }, pengunci: string): IsiNotifikasi {
  return jadi({
    judul: `Portofolio ${p.kodeMk} ${p.periode} dikunci`,
    isi: `${pengunci} mengunci Portofolio Mata Kuliah ${p.kodeMk} ${p.namaMk} (${p.periode}). Nilai dan isi portofolio kini hanya dapat dibaca; PDF dan dokumen bangkitannya sudah tersedia.`,
    tautan: `/course-portfolios/${p.id}`,
  });
}

/** Selisih hari kalender dari `hariIni` ke `tenggat` (keduanya tanggal pukul 00.00 UTC). */
export const sisaHari = (hariIni: Date, tenggat: Date) => Math.round((tenggat.getTime() - hariIni.getTime()) / 86_400_000);

/**
 * Tahap pengingat tenggat untuk sisa hari tertentu: H-7 untuk 2 sampai 7 hari, H-1 untuk 0 atau 1 hari.
 * Rentang (bukan tepat 7 dan 1) agar pengingat tetap terkirim bila penjadwal sempat terlewat sehari.
 */
export function tahapTenggat(sisa: number): "H-7" | "H-1" | null {
  if (sisa >= 2 && sisa <= 7) return "H-7";
  if (sisa >= 0 && sisa <= 1) return "H-1";
  return null;
}

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

export function pesanTenggatNilai(k: KonteksKelas, tahap: "H-7" | "H-1", tenggat: Date, sisa: number): IsiNotifikasi {
  const kapan = sisa === 0 ? "hari ini" : sisa === 1 ? "besok" : `${sisa} hari lagi`;
  return jadi({
    judul: `Tenggat nilai ${k.kodeMk} kelas ${k.kodeKelas} ${k.periode} (${tahap})`,
    isi: `Tenggat input nilai ${labelKelas(k)} jatuh pada ${FORMAT_TANGGAL.format(tenggat)} (${kapan}). Nilai kelas ini belum diajukan.`,
    tautan: tautanNilaiKelas(k),
  });
}

export function pesanCqiMkJatuhTempo(
  p: { kodeMk: string; namaMk: string; periodeLama: string; periodeAktif: string; jumlah: number },
  tautan: string,
): IsiNotifikasi {
  return jadi({
    judul: `Rencana CQI ${p.kodeMk} ${p.periodeLama} jatuh tempo`,
    isi: `${p.jumlah} rencana CQI ${p.kodeMk} ${p.namaMk} dari periode ${p.periodeLama} belum selesai, sedangkan periode ${p.periodeAktif} sudah berjalan. Perbarui status tindak lanjutnya.`,
    tautan,
  });
}

export function pesanCqiProdiJatuhTempo(p: {
  id: number;
  kurikulum: string;
  angkatan: number;
  periodeLama: string;
  periodeAktif: string;
  jumlah: number;
}): IsiNotifikasi {
  return jadi({
    judul: `Rencana perbaikan ${p.kurikulum} angkatan ${p.angkatan} ${p.periodeLama} jatuh tempo`,
    isi: `${p.jumlah} rencana perbaikan Portofolio Program Studi ${p.kurikulum} angkatan ${p.angkatan} (${p.periodeLama}) belum selesai, sedangkan periode ${p.periodeAktif} sudah berjalan.`,
    tautan: `/program-portfolios/${p.id}?bagian=perbaikan`,
  });
}

/** Teks surel: isi notifikasi ditambah tautan absolut ke aplikasi. */
export function teksSurel(n: IsiNotifikasi, urlDasar: string, nama: string): string {
  const url = new URL(n.tautan, urlDasar).toString();
  return `Yth. ${nama},\n\n${n.isi}\n\nBuka: ${url}\n\nSurel ini dikirim otomatis oleh Sistem Portofolio Capaian Pembelajaran.`;
}
