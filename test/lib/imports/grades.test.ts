import { describe, expect, it } from "vitest";

import { bacaNilaiImpor, GalatBerkasNilai, judulKolomKomponen, petakanKolomNilai } from "@/lib/imports/grades";
import { susunTabel } from "@/lib/imports/table";

const komponen = [
  { id: 10, nama: "Kuis" },
  { id: 11, nama: "Presentasi Studi Kasus" },
];
const peserta = [
  { id: 1, nim: "1301240007", aktif: true },
  { id: 2, nim: "1301240008", aktif: true },
  { id: 3, nim: "1301240009", aktif: false },
];
const JUDUL = ["nim", "nama", "Kuis", "Presentasi Studi Kasus"];

const baca = (baris: string[][], judul = JUDUL) => bacaNilaiImpor(susunTabel([judul, ...baris]), komponen, peserta, "IF-48-02");

describe("petakanKolomNilai (KF-PMK-08)", () => {
  it("memetakan judul kolom templat ke komponen", () => {
    const peta = petakanKolomNilai(["nim", "nama", "kuis", "presentasi_studi_kasus"], komponen);
    expect([...peta].map(([j, k]) => [j, k.id])).toEqual([
      ["kuis", 10],
      ["presentasi_studi_kasus", 11],
    ]);
    expect(judulKolomKomponen("Presentasi Studi Kasus")).toBe("presentasi_studi_kasus");
  });

  it("menolak berkas tanpa nim, tanpa kolom komponen, atau dengan kolom asing", () => {
    const kode = (kolom: string[]) => {
      try {
        petakanKolomNilai(kolom, komponen);
        return null;
      } catch (galat) {
        return galat instanceof GalatBerkasNilai ? galat.kode : "lain";
      }
    };
    expect(kode(["nama", "kuis"])).toBe("KOLOM_TIDAK_LENGKAP");
    expect(kode(["nim", "nama"])).toBe("KOLOM_TIDAK_LENGKAP");
    expect(kode(["nim", "kuis", "uts"])).toBe("KOLOM_TIDAK_DIKENAL");
    expect(kode(["nim", "kuis"])).toBeNull();
  });

  it("menolak dua komponen yang judul kolomnya sama", () => {
    expect(() => petakanKolomNilai(["nim", "tugas_1"], [{ id: 1, nama: "Tugas 1" }, { id: 2, nama: "Tugas  1" }])).toThrow(/judul kolom yang sama/);
  });
});

describe("bacaNilaiImpor", () => {
  it("membaca nilai berkoma atau bertitik dan melewati sel kosong", () => {
    const hasil = baca([
      ["1301240007", "Galih", "80", "75,5"],
      ["1301240008", "Hana", "", "88.25"],
    ]);
    expect(hasil.gagal).toEqual([]);
    expect(hasil.jumlahBaris).toBe(2);
    expect(hasil.sel).toEqual([
      { kelasMahasiswaId: 1, komponenPenilaianId: 10, nilai: "80" },
      { kelasMahasiswaId: 1, komponenPenilaianId: 11, nilai: "75.5" },
      { kelasMahasiswaId: 2, komponenPenilaianId: 11, nilai: "88.25" },
    ]);
  });

  it("boleh memuat sebagian kolom komponen saja", () => {
    const hasil = baca([["1301240007", "90"]], ["nim", "Kuis"]);
    expect(hasil.sel).toEqual([{ kelasMahasiswaId: 1, komponenPenilaianId: 10, nilai: "90" }]);
  });

  it("menolak seluruh berkas bila ada baris bermasalah, dengan alasan per baris", () => {
    const hasil = baca([
      ["1301240007", "Galih", "101", "80,125"],
      ["1301249999", "Asing", "70", ""],
      ["1301240009", "Irfan", "70", ""],
      ["1301240008", "Hana", "70", ""],
      ["1301240008", "Hana lagi", "71", ""],
      ["", "Tanpa NIM", "60", ""],
    ]);
    expect(hasil.sel).toEqual([]);
    expect(hasil.gagal).toEqual([
      {
        baris: 2,
        kunci: "1301240007",
        alasan: [
          "Kuis: Nilai harus di antara 0 dan 100. Isian: 101.",
          "Presentasi Studi Kasus: Nilai harus berupa angka dengan paling banyak 2 angka di belakang koma. Isian: 80,125.",
        ],
      },
      { baris: 3, kunci: "1301249999", alasan: ["NIM 1301249999 bukan peserta kelas IF-48-02. Periksa NIM atau tambahkan pesertanya lebih dulu."] },
      { baris: 4, kunci: "1301240009", alasan: ["Mahasiswa ini mundur dari kelas sehingga tidak dinilai (AB-07). Hapus barisnya."] },
      { baris: 6, kunci: "1301240008", alasan: ["NIM yang sama sudah ada di baris 5. Hapus salah satunya."] },
      { baris: 7, kunci: "", alasan: ["NIM wajib diisi."] },
    ]);
  });
});
