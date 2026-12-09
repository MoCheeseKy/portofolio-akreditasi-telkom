import { describe, expect, it } from "vitest";

import {
  MAKS_JUDUL,
  pesanCqiMkJatuhTempo,
  pesanKelasDiajukan,
  pesanKelasDikembalikan,
  pesanPortofolioDikunci,
  pesanTenggatNilai,
  sisaHari,
  tahapTenggat,
  tautanNilaiKelas,
  teksSurel,
} from "@/server/modules/notifications/messages";

const kelas = {
  kelasId: 7,
  kodeKelas: "IF-48-01",
  kodeMk: "IF2301",
  namaMk: "Sistem Informasi Manajemen",
  periode: "2026/2027 Ganjil",
  portofolioMkId: 3,
};
const tgl = (t: string) => new Date(`${t}T00:00:00Z`);

describe("tahap pengingat tenggat (KF-PDK-04)", () => {
  it("H-7 untuk 2 sampai 7 hari, H-1 untuk 0 atau 1 hari, selain itu tidak ada", () => {
    expect([8, 7, 2, 1, 0, -1].map(tahapTenggat)).toEqual([null, "H-7", "H-7", "H-1", "H-1", null]);
  });

  it("menghitung sisa hari kalender", () => {
    expect(sisaHari(tgl("2026-12-07"), tgl("2026-12-14"))).toBe(7);
    expect(sisaHari(tgl("2026-12-07"), tgl("2026-12-07"))).toBe(0);
  });

  it("isi tenggat menyebutkan tanggal dan sisa waktu; judul memuat tahap agar tidak terkirim dua kali", () => {
    const n = pesanTenggatNilai(kelas, "H-1", tgl("2026-12-08"), 1);
    expect(n.judul).toBe("Tenggat nilai IF2301 kelas IF-48-01 2026/2027 Ganjil (H-1)");
    expect(n.isi).toContain("8 Desember 2026 (besok)");
    expect(n.tautan).toBe("/course-portfolios/3/classes/7/grades");
  });
});

describe("isi notifikasi peristiwa", () => {
  it("kelas diajukan dan dikembalikan menautkan halaman nilai kelas", () => {
    expect(pesanKelasDiajukan(kelas, "Agus Prasetyo")).toMatchObject({
      judul: "Nilai kelas IF-48-01 IF2301 diajukan",
      tautan: "/course-portfolios/3/classes/7/grades",
    });
    expect(pesanKelasDikembalikan(kelas, "Agus Prasetyo", "Nilai UTS belum lengkap").isi).toContain('catatan: "Nilai UTS belum lengkap"');
  });

  it("tanpa portofolio, tautan menuju daftar portofolio", () => {
    expect(tautanNilaiKelas({ kelasId: 7, portofolioMkId: null })).toBe("/course-portfolios");
  });

  it("portofolio dikunci dan CQI jatuh tempo", () => {
    expect(pesanPortofolioDikunci({ id: 3, kodeMk: "IF2301", namaMk: "SIM", periode: "2026/2027 Ganjil" }, "Agus").tautan).toBe("/course-portfolios/3");
    const cqi = pesanCqiMkJatuhTempo(
      { kodeMk: "IF2301", namaMk: "SIM", periodeLama: "2025/2026 Genap", periodeAktif: "2026/2027 Ganjil", jumlah: 2 },
      "/course-portfolios/3?bagian=cqi",
    );
    expect(cqi.judul).toBe("Rencana CQI IF2301 2025/2026 Genap jatuh tempo");
    expect(cqi.isi).toMatch(/^2 rencana CQI/);
  });

  it("judul dipotong sesuai batas kolom", () => {
    const n = pesanKelasDiajukan({ ...kelas, kodeKelas: "K".repeat(200) }, "A");
    expect(n.judul.length).toBe(MAKS_JUDUL);
    expect(n.judul.endsWith("…")).toBe(true);
  });

  it("surel memuat sapaan, isi, dan tautan absolut", () => {
    const teks = teksSurel(pesanKelasDiajukan(kelas, "Agus"), "https://portofolio.contoh.ac.id", "Ratna");
    expect(teks).toMatch(/^Yth\. Ratna,/);
    expect(teks).toContain("Buka: https://portofolio.contoh.ac.id/course-portfolios/3/classes/7/grades");
  });
});
