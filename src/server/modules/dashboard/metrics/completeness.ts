/*
 * Kelengkapan Portofolio Mata Kuliah per program studi (KF-LAP-08) sebagai fungsi murni. Keputusan pemilik
 * produk (6 Desember 2026): portofolio dianggap lengkap bila berstatus Dikunci; portofolio Draf dikelompokkan
 * ke satu tahapan menurut hambatan pertama yang masih ada, berurutan seperti alur pengisiannya.
 */

export const TAHAPAN_DRAF = ["TANPA_KOORDINATOR", "NILAI_DIPROSES", "DOKUMEN_KURANG", "MENUNGGU_KUNCI"] as const;
export type TahapanDraf = (typeof TAHAPAN_DRAF)[number];

export const LABEL_TAHAPAN: Record<TahapanDraf, { label: string; keterangan: string }> = {
  TANPA_KOORDINATOR: { label: "Tanpa Koordinator", keterangan: "Koordinator Mata Kuliah belum ditetapkan." },
  NILAI_DIPROSES: { label: "Nilai diproses", keterangan: "Belum ada kelas, atau ada kelas yang nilainya belum Diverifikasi." },
  DOKUMEN_KURANG: { label: "Dokumen wajib kurang", keterangan: "Semua kelas Diverifikasi, tetapi ada jenis dokumen wajib tanpa berkas." },
  MENUNGGU_KUNCI: {
    label: "Menunggu penguncian",
    keterangan: "Nilai dan dokumen wajib lengkap; Koordinator masih perlu melengkapi syarat lain (analisis, CQI) dan mengunci.",
  },
};

export interface KeadaanPortofolio {
  prodiId: number;
  status: "DRAF" | "DIKUNCI";
  adaKoordinator: boolean;
  /** Status nilai setiap kelas portofolio. */
  statusKelas: readonly string[];
  dokumenWajibLengkap: boolean;
}

/** Tahapan portofolio Draf, atau `null` bila sudah Dikunci. */
export function tahapanPortofolio(p: Omit<KeadaanPortofolio, "prodiId">): TahapanDraf | null {
  if (p.status === "DIKUNCI") return null;
  if (!p.adaKoordinator) return "TANPA_KOORDINATOR";
  if (p.statusKelas.length === 0 || p.statusKelas.some((s) => s !== "DIVERIFIKASI")) return "NILAI_DIPROSES";
  if (!p.dokumenWajibLengkap) return "DOKUMEN_KURANG";
  return "MENUNGGU_KUNCI";
}

export interface KelengkapanProdi {
  prodiId: number;
  jumlah: number;
  dikunci: number;
  /** Persentase dikunci, dibulatkan ke bawah; `null` bila belum ada portofolio. */
  persen: number | null;
  tahapan: Record<TahapanDraf, number>;
}

const tahapanKosong = (): Record<TahapanDraf, number> => ({ TANPA_KOORDINATOR: 0, NILAI_DIPROSES: 0, DOKUMEN_KURANG: 0, MENUNGGU_KUNCI: 0 });

/** Rekap per program studi, berurutan sama dengan `prodiIds`; program studi tanpa portofolio tetap muncul. */
export function susunKelengkapan(prodiIds: readonly number[], portofolio: readonly KeadaanPortofolio[]): KelengkapanProdi[] {
  return prodiIds.map((prodiId) => {
    const milik = portofolio.filter((p) => p.prodiId === prodiId);
    const tahapan = tahapanKosong();
    let dikunci = 0;
    for (const p of milik) {
      const t = tahapanPortofolio(p);
      if (t === null) dikunci++;
      else tahapan[t]++;
    }
    return { prodiId, jumlah: milik.length, dikunci, persen: milik.length === 0 ? null : Math.floor((dikunci * 100) / milik.length), tahapan };
  });
}
