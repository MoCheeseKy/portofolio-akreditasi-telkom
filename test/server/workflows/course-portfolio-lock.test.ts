import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));
vi.mock("@/server/infra/s3", () => ({
  ambilS3: () => ({}),
  ambilBucket: () => ({ dokumen: "document", sementara: "temporary" }),
}));

const {
  alasanTidakDapatDibuka,
  skemaBukaKunciPortofolioMk,
  syaratKunci,
} = await import("@/server/workflows/course-portfolio-lock");
type Data = Parameters<typeof syaratKunci>[0];

const d = (n: string) => new Decimal(n);
const lengkap: Data = {
  kelas: [
    { kodeKelas: "IF-48-01", statusNilai: "DIVERIFIKASI" },
    { kodeKelas: "IF-48-02", statusNilai: "DIVERIFIKASI" },
  ],
  cpmkAktif: [
    { id: 1, kode: "CPMK-01", bobot: d("60") },
    { id: 2, kode: "CPMK-02", bobot: d("40") },
  ],
  komponen: [
    { id: 11, nama: "Kuis", cpmkId: 1, bobot: d("60") },
    { id: 12, nama: "UTS", cpmkId: 2, bobot: d("40") },
  ],
  cpmkTidakTercapai: [],
  analisisSingkat: null,
  cqiCpmkId: [],
  dokumenWajibBelumAda: [],
};

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };

describe("syaratKunci (SRS 8, KF-PMK-19)", () => {
  it("kosong bila semua syarat terpenuhi; analisis dan CQI tidak wajib bila semua CPMK tercapai", () => {
    expect(syaratKunci(lengkap)).toEqual([]);
  });

  it("menolak kelas yang belum Diverifikasi dan portofolio tanpa kelas", () => {
    const belum = syaratKunci({ ...lengkap, kelas: [lengkap.kelas[0]!, { kodeKelas: "IF-48-02", statusNilai: "DIAJUKAN" }] });
    expect(belum).toEqual(["Nilai semua kelas harus berstatus Diverifikasi. Belum: IF-48-02 (Diajukan)."]);
    expect(syaratKunci({ ...lengkap, kelas: [] })).toEqual(["Portofolio belum memiliki kelas."]);
  });

  it("mewajibkan analisis singkat dan CQI per CPMK tidak tercapai; CQI masalah umum tidak menggantikannya", () => {
    const syarat = syaratKunci({ ...lengkap, cpmkTidakTercapai: [{ id: 2, kode: "CPMK-02" }], analisisSingkat: "  ", cqiCpmkId: [null] });
    expect(syarat).toEqual([
      "Analisis singkat belum diisi, padahal CPMK-02 tidak tercapai (bagian 4).",
      "CPMK-02 tidak tercapai tetapi belum memiliki baris CQI (bagian 5).",
    ]);
    expect(syaratKunci({ ...lengkap, cpmkTidakTercapai: [{ id: 2, kode: "CPMK-02" }], analisisSingkat: "Ada.", cqiCpmkId: [2] })).toEqual([]);
  });

  it("menolak rencana penilaian yang tidak sesuai CPMK aktif (keputusan pemilik produk)", () => {
    const syarat = syaratKunci({ ...lengkap, komponen: [{ id: 11, nama: "Kuis", cpmkId: 1, bobot: d("50") }] });
    expect(syarat).toEqual([
      "Jumlah bobot komponen CPMK-01 50%, seharusnya 60%. Perbaiki rencana penilaian di bagian 3.",
      "CPMK-02 belum diukur komponen mana pun. Perbaiki rencana penilaian di bagian 3.",
    ]);
  });

  it("mendaftar dokumen wajib yang belum diunggah", () => {
    expect(syaratKunci({ ...lengkap, dokumenWajibBelumAda: ["RPS", "Rubrik penilaian"] })).toEqual([
      "Dokumen wajib belum diunggah: RPS, Rubrik penilaian (bagian 6).",
    ]);
  });
});

describe("pembukaan kunci Portofolio Mata Kuliah (KF-PDK-03, SRS 8)", () => {
  it("hanya portofolio Dikunci pada periode terbuka yang dapat dibuka", () => {
    expect(alasanTidakDapatDibuka({ status: "DIKUNCI", periode })).toBeNull();
    expect(alasanTidakDapatDibuka({ status: "DRAF", periode })?.kode).toBe("STATUS_TIDAK_SESUAI");
    expect(alasanTidakDapatDibuka({ status: "DIKUNCI", periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
  });

  it("alasan wajib diisi dan dipangkas", () => {
    expect(skemaBukaKunciPortofolioMk.safeParse({ portofolioMkId: "3", alasan: "   " }).success).toBe(false);
    const hasil = skemaBukaKunciPortofolioMk.safeParse({ portofolioMkId: "3", alasan: "  Nilai IF-48-02 salah input.  " });
    expect(hasil.success && hasil.data).toEqual({ portofolioMkId: 3, alasan: "Nilai IF-48-02 salah input." });
  });
});
