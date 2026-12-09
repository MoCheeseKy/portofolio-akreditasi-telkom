import { describe, expect, it } from "vitest";

import type { LingkupPeran } from "@/lib/constants/roles";
import { dalamLingkup, susunDaftarPeran, type DataPenugasan, type JejakObjek } from "@/server/security/access/scope";

const ganjil2026 = { id: 7, tahunAjaran: "2026/2027", semester: "GANJIL" as const };
const genap2025 = { id: 6, tahunAjaran: "2025/2026", semester: "GENAP" as const };

const tanpaPenugasan: DataPenugasan = { peranGlobal: [], kaprodi: [], koordinator: [], mengajar: [] };

describe("susunDaftarPeran (KF-AUT-04)", () => {
  it("menyusun seluruh peran dosen beserta lingkupnya, Kaprodi lebih dulu", () => {
    const daftar = susunDaftarPeran({
      ...tanpaPenugasan,
      kaprodi: [{ prodi: { id: 1, nama: "S1 Informatika" } }],
      koordinator: [
        { mataKuliah: { id: 12, kode: "IF1201", nama: "Struktur Data" }, periode: genap2025 },
        { mataKuliah: { id: 23, kode: "IF2301", nama: "Sistem Informasi Manajemen" }, periode: ganjil2026 },
      ],
      mengajar: [ganjil2026, genap2025, ganjil2026],
    });

    expect(daftar.map((p) => [p.kunci, `${p.label} — ${p.keterangan}`])).toEqual([
      ["KAPRODI:prodi=1", "Kaprodi — S1 Informatika"],
      ["KOORDINATOR:mk=23;periode=7", "Koordinator Mata Kuliah — Sistem Informasi Manajemen — 2026/2027 Ganjil"],
      ["KOORDINATOR:mk=12;periode=6", "Koordinator Mata Kuliah — Struktur Data — 2025/2026 Genap"],
      ["DOSEN:periode=7", "Dosen Pengampu — 2026/2027 Ganjil"],
      ["DOSEN:periode=6", "Dosen Pengampu — 2025/2026 Genap"],
    ]);
  });

  it("memetakan peran global; Admin seluruh data menggantikan Admin fakultas", () => {
    const fif = { id: 1, nama: "Fakultas Informatika" };
    expect(
      susunDaftarPeran({
        ...tanpaPenugasan,
        peranGlobal: [
          { peran: "PENJAMIN_MUTU", fakultas: fif },
          { peran: "ADMIN_FAKULTAS", fakultas: fif },
          { peran: "ADMIN", fakultas: null },
        ],
      }).map((p) => [p.kunci, p.keterangan]),
    ).toEqual([
      ["ADMIN", "Seluruh data"],
      ["PENJAMIN_MUTU:fakultas=1", "Fakultas Informatika"],
    ]);

    expect(
      susunDaftarPeran({ ...tanpaPenugasan, peranGlobal: [{ peran: "ADMIN_FAKULTAS", fakultas: fif }] })[0]?.kunci,
    ).toBe("ADMIN:fakultas=1");
  });

  it("kosong bila pengguna tidak punya penugasan", () => {
    expect(susunDaftarPeran(tanpaPenugasan)).toEqual([]);
  });
});

/**
 * KNF-08 / KF-AUT-06: setiap peran mencoba data di dalam dan di luar lingkupnya.
 * Struktur: fakultas 1 → prodi 1 → MK 23; fakultas 2 → prodi 5 → MK 90. Periode aktif 7, lalu 6.
 */
const DOSEN_SAYA = 4;
const DOSEN_LAIN = 9;

const jejak = (isi: Partial<JejakObjek> & Pick<JejakObjek, "fakultasId">): JejakObjek => ({
  prodiId: null,
  mataKuliahId: null,
  periodeId: null,
  pengampuDosenId: [],
  ...isi,
});

const OBJEK = {
  seluruhData: jejak({ fakultasId: null }),
  fakultas1: jejak({ fakultasId: 1 }),
  prodi1: jejak({ fakultasId: 1, prodiId: 1 }),
  prodi5: jejak({ fakultasId: 2, prodiId: 5 }),
  cpmkMk23: jejak({ fakultasId: 1, prodiId: 1, mataKuliahId: 23 }),
  mk23Periode7: jejak({ fakultasId: 1, prodiId: 1, mataKuliahId: 23, periodeId: 7, pengampuDosenId: [DOSEN_SAYA, DOSEN_LAIN] }),
  mk23Periode6: jejak({ fakultasId: 1, prodiId: 1, mataKuliahId: 23, periodeId: 6, pengampuDosenId: [DOSEN_LAIN] }),
  kelasSaya: jejak({ fakultasId: 1, prodiId: 1, mataKuliahId: 23, periodeId: 7, pengampuDosenId: [DOSEN_SAYA] }),
  kelasParalel: jejak({ fakultasId: 1, prodiId: 1, mataKuliahId: 23, periodeId: 7, pengampuDosenId: [DOSEN_LAIN] }),
  kelasMk90: jejak({ fakultasId: 2, prodiId: 5, mataKuliahId: 90, periodeId: 7, pengampuDosenId: [DOSEN_LAIN] }),
} as const;

type NamaObjek = keyof typeof OBJEK;

const KASUS: { peran: LingkupPeran; boleh: NamaObjek[] }[] = [
  { peran: { jenis: "ADMIN", fakultasId: null }, boleh: Object.keys(OBJEK) as NamaObjek[] },
  {
    peran: { jenis: "ADMIN", fakultasId: 1 },
    boleh: ["fakultas1", "prodi1", "cpmkMk23", "mk23Periode7", "mk23Periode6", "kelasSaya", "kelasParalel"],
  },
  {
    peran: { jenis: "PENJAMIN_MUTU", fakultasId: 1 },
    boleh: ["fakultas1", "prodi1", "cpmkMk23", "mk23Periode7", "mk23Periode6", "kelasSaya", "kelasParalel"],
  },
  {
    peran: { jenis: "KAPRODI", prodiId: 1 },
    boleh: ["prodi1", "cpmkMk23", "mk23Periode7", "mk23Periode6", "kelasSaya", "kelasParalel"],
  },
  {
    peran: { jenis: "KOORDINATOR", mataKuliahId: 23, periodeId: 7 },
    boleh: ["cpmkMk23", "mk23Periode7", "kelasSaya", "kelasParalel"],
  },
  { peran: { jenis: "DOSEN", periodeId: 7 }, boleh: ["mk23Periode7", "kelasSaya"] },
];

describe("dalamLingkup (KF-AUT-06, KNF-08)", () => {
  for (const { peran, boleh } of KASUS) {
    for (const nama of Object.keys(OBJEK) as NamaObjek[]) {
      const diharapkan = boleh.includes(nama);
      it(`${JSON.stringify(peran)} ${diharapkan ? "boleh" : "ditolak"} mengakses ${nama}`, () => {
        expect(dalamLingkup(peran, DOSEN_SAYA, OBJEK[nama])).toBe(diharapkan);
      });
    }
  }

  it("menolak peran Dosen bila pengguna tidak punya data dosen", () => {
    expect(dalamLingkup({ jenis: "DOSEN", periodeId: 7 }, null, OBJEK.kelasSaya)).toBe(false);
  });
});
