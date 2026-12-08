/*
 * Kelengkapan Portofolio Program Studi per program studi (KF-LAP-08) sebagai fungsi murni. Keputusan pemilik
 * produk (7 Desember 2026):
 * - Portofolio yang seharusnya ada pada satu periode: setiap kurikulum aktif × angkatan yang memiliki mahasiswa
 *   berstatus Aktif atau Cuti, ditambah portofolio yang sudah dibuat pada periode itu meskipun di luar kombinasi itu.
 * - Kombinasi tanpa portofolio dihitung "Belum dibuat"; portofolio dianggap lengkap bila Final.
 * - Portofolio Draf dikelompokkan menurut hambatan pertama dari syarat finalisasi (SRS 8), berurutan seperti alur
 *   pengisiannya. Portofolio Mata Kuliah kontributor yang belum dikunci tetap dihitung sebagai hambatan meskipun
 *   Kaprodi dapat memfinalkan dengan alasan pengecualian.
 */

export const TAHAPAN_PRODI = [
  "BELUM_DIBUAT",
  "MK_BELUM_DIKUNCI",
  "ANALISIS_KURANG",
  "PERBAIKAN_KURANG",
  "KESIMPULAN_KOSONG",
  "DOKUMEN_KURANG",
  "SIAP_FINAL",
] as const;
export type TahapanProdi = (typeof TAHAPAN_PRODI)[number];

export const LABEL_TAHAPAN_PRODI: Record<TahapanProdi, { label: string; keterangan: string }> = {
  BELUM_DIBUAT: { label: "Belum dibuat", keterangan: "Angkatan dengan mahasiswa Aktif atau Cuti belum memiliki portofolio pada periode ini." },
  MK_BELUM_DIKUNCI: {
    label: "MK belum dikunci",
    keterangan: "Ada Portofolio Mata Kuliah kontributor yang belum dikunci (dapat difinalkan dengan alasan pengecualian).",
  },
  ANALISIS_KURANG: { label: "Analisis kurang", keterangan: "Ada CPL belum tercapai, tetapi penyebab utama belum diisi (bagian 5)." },
  PERBAIKAN_KURANG: { label: "Rencana perbaikan kurang", keterangan: "Ada CPL belum tercapai tanpa rencana perbaikan (bagian 6)." },
  KESIMPULAN_KOSONG: { label: "Kesimpulan kosong", keterangan: "Kesimpulan umum belum disimpan (bagian 7)." },
  DOKUMEN_KURANG: { label: "Dokumen wajib kurang", keterangan: "Ada jenis dokumen program studi berstatus wajib tanpa berkas (bagian 8)." },
  SIAP_FINAL: { label: "Siap difinalkan", keterangan: "Semua syarat terpenuhi; Kaprodi tinggal memfinalkan." },
};

/** Keadaan satu kombinasi kurikulum × angkatan; `portofolio` kosong berarti belum dibuat. */
export interface KeadaanPortofolioProdi {
  prodiId: number;
  portofolio: null | {
    status: "DRAF" | "FINAL";
    mkBelumDikunci: boolean;
    penyebabKurang: boolean;
    perbaikanKurang: boolean;
    kesimpulanKosong: boolean;
    dokumenKurang: boolean;
  };
}

/** Tahapan satu kombinasi, atau `null` bila portofolionya sudah Final. */
export function tahapanPortofolioProdi(k: Pick<KeadaanPortofolioProdi, "portofolio">): TahapanProdi | null {
  const p = k.portofolio;
  if (p === null) return "BELUM_DIBUAT";
  if (p.status === "FINAL") return null;
  if (p.mkBelumDikunci) return "MK_BELUM_DIKUNCI";
  if (p.penyebabKurang) return "ANALISIS_KURANG";
  if (p.perbaikanKurang) return "PERBAIKAN_KURANG";
  if (p.kesimpulanKosong) return "KESIMPULAN_KOSONG";
  if (p.dokumenKurang) return "DOKUMEN_KURANG";
  return "SIAP_FINAL";
}

export interface KelengkapanPortofolioProdi {
  prodiId: number;
  /** Jumlah portofolio yang seharusnya ada (termasuk yang belum dibuat). */
  jumlah: number;
  final: number;
  /** Persentase Final, dibulatkan ke bawah; `null` bila tidak ada yang seharusnya ada. */
  persen: number | null;
  tahapan: Record<TahapanProdi, number>;
}

export const tahapanProdiKosong = (): Record<TahapanProdi, number> =>
  Object.fromEntries(TAHAPAN_PRODI.map((t) => [t, 0])) as Record<TahapanProdi, number>;

/** Rekap per program studi, berurutan sama dengan `prodiIds`; program studi tanpa kombinasi tetap muncul. */
export function susunKelengkapanProdi(prodiIds: readonly number[], keadaan: readonly KeadaanPortofolioProdi[]): KelengkapanPortofolioProdi[] {
  return prodiIds.map((prodiId) => {
    const milik = keadaan.filter((k) => k.prodiId === prodiId);
    const tahapan = tahapanProdiKosong();
    let final = 0;
    for (const k of milik) {
      const t = tahapanPortofolioProdi(k);
      if (t === null) final++;
      else tahapan[t]++;
    }
    return { prodiId, jumlah: milik.length, final, persen: milik.length === 0 ? null : Math.floor((final * 100) / milik.length), tahapan };
  });
}

/** Masukan hambatan dari data syarat finalisasi (`syaratFinal`, SRS 8) dan jumlah Portofolio Mata Kuliah belum dikunci. */
export function hambatanDraf(
  data: {
    cplBelumTercapai: readonly { id: number }[];
    penyebabUtama: string | null;
    cqiCplId: readonly number[];
    kesimpulan: string | null;
    dokumenWajibBelumAda: readonly string[];
  },
  jumlahMkBelumDikunci: number,
): NonNullable<KeadaanPortofolioProdi["portofolio"]> {
  const adaCqi = new Set(data.cqiCplId);
  return {
    status: "DRAF",
    mkBelumDikunci: jumlahMkBelumDikunci > 0,
    penyebabKurang: data.cplBelumTercapai.length > 0 && !data.penyebabUtama?.trim(),
    perbaikanKurang: data.cplBelumTercapai.some((c) => !adaCqi.has(c.id)),
    kesimpulanKosong: !data.kesimpulan?.trim(),
    dokumenKurang: data.dokumenWajibBelumAda.length > 0,
  };
}
