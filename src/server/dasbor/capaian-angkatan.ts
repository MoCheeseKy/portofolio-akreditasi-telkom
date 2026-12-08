/*
 * Capaian CPL per angkatan untuk dasbor Kaprodi (KF-LAP-06) sebagai fungsi murni. Keputusan pemilik produk
 * (7 Desember 2026): capaian setiap angkatan diambil dari Portofolio Program Studi terbaru angkatan itu yang
 * periode pelaporannya dimulai paling lambat pada periode yang dipilih; portofolio Final memakai salinan beku,
 * portofolio Draf dihitung dari data terkini. Angkatan tanpa portofolio tetap ditampilkan tanpa angka.
 */

export interface PortofolioAngkatan {
  id: number;
  kurikulumId: number;
  angkatan: number;
  /** Tanggal mulai periode pelaporan, untuk menentukan yang terbaru. */
  mulai: Date;
}

/** Portofolio terbaru untuk setiap pasangan kurikulum dan angkatan; bila periodenya sama, id terbesar. */
export function pilihPortofolioTerbaru<T extends PortofolioAngkatan>(portofolio: readonly T[]): Map<string, T> {
  const hasil = new Map<string, T>();
  for (const p of portofolio) {
    const kunci = kunciAngkatan(p.kurikulumId, p.angkatan);
    const ada = hasil.get(kunci);
    if (!ada || p.mulai > ada.mulai || (p.mulai.getTime() === ada.mulai.getTime() && p.id > ada.id)) hasil.set(kunci, p);
  }
  return hasil;
}

export const kunciAngkatan = (kurikulumId: number, angkatan: number) => `${kurikulumId}:${angkatan}`;

export interface CplKolom {
  id: number;
  kode: string;
  aktif: boolean;
}

/**
 * Kolom CPL satu kurikulum: CPL aktif, ditambah CPL nonaktif yang masih muncul di rekap beku suatu angkatan,
 * dengan urutan rujukan kurikulum.
 */
export function kolomCpl(semua: readonly CplKolom[], muncul: ReadonlySet<number>): CplKolom[] {
  return semua.filter((c) => c.aktif || muncul.has(c.id));
}

/** Daftar angkatan satu kurikulum dari data mahasiswa dan portofolio, terbaru lebih dulu. */
export function daftarAngkatan(dariMahasiswa: readonly number[], dariPortofolio: readonly number[]): number[] {
  return [...new Set([...dariMahasiswa, ...dariPortofolio])].sort((a, b) => b - a);
}
