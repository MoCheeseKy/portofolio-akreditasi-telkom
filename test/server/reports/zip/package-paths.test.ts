import { describe, expect, it } from "vitest";

import { amankanBagian, susunJalurPaket } from "@/server/reports/zip/package-paths";

describe("susunJalurPaket (KF-LAP-05)", () => {
  it("menaruh PDF di akar dan dokumen dalam folder per jenis, kelas sebagai awalan", () => {
    const hasil = susunJalurPaket("Portofolio Mata Kuliah IF2301 2026-2027 Ganjil (Draf).pdf", [
      { namaBerkas: "RPS.pdf", jenis: "RPS", kelas: null },
      { namaBerkas: "Soal UTS.pdf", jenis: "Soal ujian", kelas: "IF-48-01" },
    ]);
    expect(hasil).toEqual({
      pdf: "Portofolio Mata Kuliah IF2301 2026-2027 Ganjil (Draf).pdf",
      dokumen: ["RPS/RPS.pdf", "Soal ujian/IF-48-01 - Soal UTS.pdf"],
    });
  });

  it("memberi nomor pada nama berkas yang sama dalam satu folder, tanpa membedakan huruf besar", () => {
    const hasil = susunJalurPaket("P.pdf", [
      { namaBerkas: "rps.pdf", jenis: "RPS", kelas: null },
      { namaBerkas: "RPS.pdf", jenis: "RPS", kelas: null },
      { namaBerkas: "RPS.pdf", jenis: "RPS", kelas: null },
      { namaBerkas: "catatan", jenis: "Lain", kelas: null },
      { namaBerkas: "catatan", jenis: "Lain", kelas: null },
    ]);
    expect(hasil.dokumen).toEqual(["RPS/rps.pdf", "RPS/RPS (2).pdf", "RPS/RPS (3).pdf", "Lain/catatan", "Lain/catatan (2)"]);
  });

  it("membersihkan karakter terlarang dan jalur relatif", () => {
    expect(amankanBagian("Rubrik: UTS/UAS?")).toBe("Rubrik- UTS-UAS-");
    expect(amankanBagian("..")).toBe("berkas");
    expect(susunJalurPaket("a.pdf", [{ namaBerkas: "../../x.pdf", jenis: "Bukti/../..", kelas: null }]).dokumen).toEqual(["Bukti-..-/-..-x.pdf"]);
  });
});
