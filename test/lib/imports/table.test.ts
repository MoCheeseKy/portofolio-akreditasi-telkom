import { describe, expect, it } from "vitest";

import { kolomHilang, normalkanNamaKolom, susunTabel, uraiCsv } from "@/lib/imports/table";

describe("uraiCsv", () => {
  it("mengurai koma, kutip ganda, kutip di dalam kutip, dan CRLF", () => {
    expect(uraiCsv('nim,nama\r\n1301240001,"Putri, A."\r\n1301240002,"Budi ""B"""\r\n')).toEqual([
      ["nim", "nama"],
      ["1301240001", "Putri, A."],
      ["1301240002", 'Budi "B"'],
    ]);
  });

  it("memakai titik koma bila baris judul memakai titik koma dan membuang BOM", () => {
    expect(uraiCsv("﻿nim;nama;angkatan\n1301240001;Putri, A.;2024")).toEqual([
      ["nim", "nama", "angkatan"],
      ["1301240001", "Putri, A.", "2024"],
    ]);
  });

  it("mempertahankan baris baru di dalam kutip", () => {
    expect(uraiCsv('a,b\n"baris1\nbaris2",x\n')).toEqual([
      ["a", "b"],
      ["baris1\nbaris2", "x"],
    ]);
  });
});

describe("susunTabel", () => {
  it("menormalkan judul kolom, memangkas sel, dan melewati baris kosong dengan nomor lembar kerja", () => {
    const tabel = susunTabel([
      [" NIM ", "Nama", "Kode Prodi"],
      [" 1301240001 ", "Putri", "IF"],
      ["", " ", ""],
      ["1301240002", "Budi"],
    ]);
    expect(tabel.kolom).toEqual(["nim", "nama", "kode_prodi"]);
    expect(tabel.baris).toEqual([
      { nomor: 2, isi: { nim: "1301240001", nama: "Putri", kode_prodi: "IF" } },
      { nomor: 4, isi: { nim: "1301240002", nama: "Budi", kode_prodi: "" } },
    ]);
  });

  it("menghasilkan tabel kosong untuk berkas kosong", () => {
    expect(susunTabel([])).toEqual({ kolom: [], baris: [] });
  });
});

describe("kolomHilang", () => {
  it("menyebut kolom wajib yang tidak ada", () => {
    expect(kolomHilang(["nim", "nama"], ["nim", "nama", "angkatan"])).toEqual(["angkatan"]);
    expect(normalkanNamaKolom("  Kode   Kurikulum ")).toBe("kode_kurikulum");
  });
});
