import { describe, expect, it } from "vitest";

import { susunKemajuan } from "@/server/modules/dashboard/metrics/progress";

describe("susunKemajuan", () => {
  const peserta = [
    { id: 1, kelasId: 10 },
    { id: 2, kelasId: 10 },
    { id: 3, kelasId: 20 },
  ];

  it("menghitung sel terisi, peserta lengkap, dan persentase per kelas", () => {
    const hasil = susunKemajuan(
      [10, 20],
      peserta,
      [7, 8, 9],
      [
        { kelasMahasiswaId: 1, komponenId: 7 },
        { kelasMahasiswaId: 1, komponenId: 8 },
        { kelasMahasiswaId: 1, komponenId: 9 },
        { kelasMahasiswaId: 2, komponenId: 7 },
      ],
    );
    expect(hasil.get(10)).toEqual({ pesertaAktif: 2, jumlahKomponen: 3, terisi: 4, dibutuhkan: 6, pesertaLengkap: 1, persen: 66 });
    expect(hasil.get(20)).toEqual({ pesertaAktif: 1, jumlahKomponen: 3, terisi: 0, dibutuhkan: 3, pesertaLengkap: 0, persen: 0 });
  });

  it("mengabaikan nilai komponen di luar rencana penilaian", () => {
    const hasil = susunKemajuan(
      [20],
      peserta,
      [7],
      [
        { kelasMahasiswaId: 3, komponenId: 7 },
        { kelasMahasiswaId: 3, komponenId: 99 },
      ],
    );
    expect(hasil.get(20)).toMatchObject({ terisi: 1, dibutuhkan: 1, pesertaLengkap: 1, persen: 100 });
  });

  it("tidak memiliki persentase bila belum ada komponen atau peserta aktif", () => {
    expect(susunKemajuan([10], peserta, [], []).get(10)).toMatchObject({ dibutuhkan: 0, pesertaLengkap: 0, persen: null });
    expect(susunKemajuan([30], peserta, [7], []).get(30)).toMatchObject({ pesertaAktif: 0, persen: null });
  });
});
