import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/infra/db", () => ({ prisma: {} }));

const { alasanTidakDapatDiajukan, alasanTidakDapatDiputuskan, masalahRencana, nilaiBelumLengkap, skemaKembalikanKelas, syaratAjukan } = await import(
  "@/server/modules/portfolios/course/assessment/class-status"
);

const d = (n: string) => new Decimal(n);
const cpmkAktif = [
  { id: 1, kode: "CPMK-01", bobot: d("60") },
  { id: 2, kode: "CPMK-02", bobot: d("40") },
];
const komponen = [
  { id: 10, nama: "Kuis", cpmkId: 1, bobot: d("60") },
  { id: 11, nama: "UAS", cpmkId: 2, bobot: d("40") },
];
const pesertaAktif = [
  { id: 100, nim: "1301240001" },
  { id: 101, nim: "1301240002" },
];
const lengkap = new Set(["100:10", "100:11", "101:10", "101:11"]);

const periode = { tahunAjaran: "2026/2027", semester: "GANJIL" as const, ditutup: false };
const keadaan = { kodeKelas: "IF-48-01", statusNilai: "DRAF" as const, periode, statusPortofolio: "DRAF" as const };

describe("syaratAjukan (KF-PMK-17, SRS 8)", () => {
  it("terpenuhi bila rencana sesuai dan semua peserta aktif bernilai pada semua komponen", () => {
    expect(syaratAjukan({ cpmkAktif, komponen, pesertaAktif, nilai: lengkap })).toEqual([]);
  });

  it("kelas tanpa peserta aktif boleh diajukan", () => {
    expect(syaratAjukan({ cpmkAktif, komponen, pesertaAktif: [], nilai: new Set() })).toEqual([]);
  });

  it("menyebut peserta dan komponen yang belum bernilai", () => {
    const nilai = new Set(["100:10"]);
    expect(syaratAjukan({ cpmkAktif, komponen, pesertaAktif, nilai })).toEqual([
      "2 mahasiswa aktif belum memiliki nilai pada semua komponen: 1301240001 (UAS); 1301240002 (Kuis, UAS).",
    ]);
  });

  it("meringkas bila lebih dari lima mahasiswa belum lengkap", () => {
    const banyak = Array.from({ length: 7 }, (_, i) => ({ id: 200 + i, nim: `13012400${10 + i}` }));
    expect(nilaiBelumLengkap({ komponen, pesertaAktif: banyak, nilai: new Set() })).toMatch(/^7 mahasiswa aktif .*; dan 2 mahasiswa lain\.$/);
  });

  it("rencana penilaian harus ada dan sesuai CPMK aktif", () => {
    expect(masalahRencana({ cpmkAktif, komponen: [] })).toEqual(["Rencana penilaian belum disusun Koordinator Mata Kuliah."]);
    expect(masalahRencana({ cpmkAktif: [{ ...cpmkAktif[0]!, bobot: d("70") }, cpmkAktif[1]!], komponen })).toEqual([
      "Jumlah bobot komponen CPMK-01 60%, seharusnya 70%. Minta Koordinator Mata Kuliah memperbaiki rencana penilaian.",
    ]);
    const masalah = masalahRencana({ cpmkAktif: [cpmkAktif[0]!, { id: 3, kode: "CPMK-03", bobot: d("40") }], komponen });
    expect(masalah).toEqual([
      "Komponen UAS mengukur CPMK yang sudah nonaktif. Minta Koordinator Mata Kuliah memperbaiki rencana penilaian.",
      "CPMK-03 belum diukur komponen mana pun. Minta Koordinator Mata Kuliah memperbaiki rencana penilaian.",
    ]);
    // Masalah rencana didahulukan; kelengkapan nilai baru diperiksa setelah rencana sesuai.
    expect(syaratAjukan({ cpmkAktif, komponen: [], pesertaAktif, nilai: new Set() })).toHaveLength(1);
  });
});

describe("keadaan untuk transisi", () => {
  it("pengajuan hanya dari Draf atau Dikembalikan, periode terbuka, portofolio Draf", () => {
    expect(alasanTidakDapatDiajukan(keadaan)).toBeNull();
    expect(alasanTidakDapatDiajukan({ ...keadaan, statusNilai: "DIKEMBALIKAN" })).toBeNull();
    expect(alasanTidakDapatDiajukan({ ...keadaan, statusNilai: "DIAJUKAN" })?.kode).toBe("KELAS_SUDAH_DIAJUKAN");
    expect(alasanTidakDapatDiajukan({ ...keadaan, periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
  });

  it("verifikasi dan pengembalian hanya dari Diajukan", () => {
    expect(alasanTidakDapatDiputuskan({ ...keadaan, statusNilai: "DIAJUKAN" })).toBeNull();
    expect(alasanTidakDapatDiputuskan(keadaan)?.kode).toBe("STATUS_TIDAK_SESUAI");
    expect(alasanTidakDapatDiputuskan({ ...keadaan, statusNilai: "DIVERIFIKASI" })?.message).toContain("berstatus Diverifikasi");
    expect(alasanTidakDapatDiputuskan({ ...keadaan, statusNilai: "DIAJUKAN", statusPortofolio: "DIKUNCI" })?.kode).toBe("PORTOFOLIO_DIKUNCI");
    expect(alasanTidakDapatDiputuskan({ ...keadaan, statusNilai: "DIAJUKAN", periode: { ...periode, ditutup: true } })?.kode).toBe("PERIODE_DITUTUP");
  });

  it("catatan pengembalian wajib", () => {
    const hasil = skemaKembalikanKelas.safeParse({ kelasId: 1, catatan: "   " });
    expect(hasil.error?.issues[0]?.message).toBe("Catatan pengembalian wajib diisi.");
  });
});
