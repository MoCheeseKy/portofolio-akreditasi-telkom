import { describe, expect, it } from "vitest";

import { kenaliFormatDokumen, labelUkuran } from "@/lib/validation/documents";

const bita = (...b: number[]) => new Uint8Array(b);
const teks = (t: string) => new TextEncoder().encode(t);
const zip = (entri: string) => new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, ...teks(entri), 0x00]);

describe("kenaliFormatDokumen (KF-PDK-06)", () => {
  it("mengenali PDF, PNG, dan JPG dari isinya", () => {
    expect(kenaliFormatDokumen("RPS.pdf", teks("%PDF-1.7\n"))).toBe("pdf");
    expect(kenaliFormatDokumen("foto.PNG", bita(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("png");
    expect(kenaliFormatDokumen("foto.jpeg", bita(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    expect(kenaliFormatDokumen("foto.jpg", bita(0xff, 0xd8, 0xff, 0xe1))).toBe("jpg");
  });

  it("membedakan DOCX dan XLSX dari entri ZIP-nya", () => {
    expect(kenaliFormatDokumen("rubrik.docx", zip("word/document.xml"))).toBe("docx");
    expect(kenaliFormatDokumen("nilai.xlsx", zip("xl/workbook.xml"))).toBe("xlsx");
    expect(kenaliFormatDokumen("rubrik.docx", zip("xl/workbook.xml"))).toBeNull();
    expect(kenaliFormatDokumen("arsip.zip", zip("word/document.xml"))).toBeNull();
  });

  it("menolak isi yang tidak sesuai ekstensi dan format lain", () => {
    expect(kenaliFormatDokumen("RPS.pdf", bita(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBeNull();
    expect(kenaliFormatDokumen("skrip.exe", bita(0x4d, 0x5a))).toBeNull();
    expect(kenaliFormatDokumen("menyamar.pdf", teks("<html>"))).toBeNull();
    expect(kenaliFormatDokumen("kosong.pdf", bita())).toBeNull();
  });
});

describe("labelUkuran", () => {
  it("menampilkan KB atau MB dengan koma desimal", () => {
    expect(labelUkuran(350 * 1024)).toBe("350 KB");
    expect(labelUkuran(100)).toBe("1 KB");
    expect(labelUkuran(1.25 * 1024 * 1024)).toBe("1,3 MB");
  });
});
