import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

const { skemaFakultas, skemaPerguruanTinggi, skemaProdi } = await import("./organization");
const { skemaPeriode } = await import("./periods");

const galatField = (hasil: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

describe("skema data induk organisasi (KF-DI-01)", () => {
  it("menerima perguruan tinggi; id kosong berarti tambah dan alamat kosong menjadi null", () => {
    expect(skemaPerguruanTinggi.parse({ id: "", nama: "  Telkom University ", alamat: "" })).toEqual({
      id: null,
      nama: "Telkom University",
      alamat: null,
    });
    expect(skemaPerguruanTinggi.parse({ id: "3", nama: "Telkom University" }).id).toBe(3);
  });

  it("menolak nama kosong dengan pesan berbahasa Indonesia", () => {
    expect(galatField(skemaPerguruanTinggi.safeParse({ nama: "  " }))).toEqual({ nama: "Nama perguruan tinggi wajib diisi." });
  });

  it("menormalkan kode fakultas menjadi huruf kapital dan menolak karakter lain", () => {
    expect(skemaFakultas.parse({ perguruanTinggiId: "1", kode: " fif ", nama: "Fakultas Informatika" }).kode).toBe("FIF");
    expect(galatField(skemaFakultas.safeParse({ perguruanTinggiId: "1", kode: "F I F", nama: "X" }))).toEqual({
      kode: "Kode fakultas hanya boleh berisi huruf, angka, dan tanda hubung.",
    });
  });

  it("mewajibkan perguruan tinggi, fakultas, dan jenjang dipilih", () => {
    expect(galatField(skemaFakultas.safeParse({ perguruanTinggiId: "", kode: "FIF", nama: "X" }))).toEqual({
      perguruanTinggiId: "Perguruan tinggi wajib dipilih.",
    });
    expect(galatField(skemaProdi.safeParse({ fakultasId: "1", kode: "S1-IF", nama: "S1 Informatika", jenjang: "" }))).toEqual({
      jenjang: "Jenjang wajib dipilih.",
    });
    expect(skemaProdi.parse({ fakultasId: "1", kode: "s1-if", nama: "S1 Informatika", jenjang: "S1" })).toMatchObject({
      fakultasId: 1,
      kode: "S1-IF",
      jenjang: "S1",
    });
  });
});

describe("skema periode akademik (SDD 5.4)", () => {
  const sah = {
    tahunAjaran: "2027/2028",
    semester: "GANJIL",
    tanggalMulai: "2027-08-23",
    tanggalSelesai: "2028-01-14",
    tenggatNilai: "",
  };

  it("mengubah tanggal menjadi Date UTC dan tenggat kosong menjadi null", () => {
    const hasil = skemaPeriode.parse(sah);
    expect(hasil.tanggalMulai.toISOString()).toBe("2027-08-23T00:00:00.000Z");
    expect(hasil.tenggatNilai).toBeNull();
    expect(hasil.id).toBeNull();
  });

  it("menolak format tahun ajaran dan tahun yang tidak berurutan", () => {
    expect(galatField(skemaPeriode.safeParse({ ...sah, tahunAjaran: "2027-2028" }))).toEqual({
      tahunAjaran: "Tahun ajaran ditulis dengan format 2026/2027.",
    });
    expect(galatField(skemaPeriode.safeParse({ ...sah, tahunAjaran: "2027/2029" }))).toEqual({
      tahunAjaran: "Tahun kedua harus satu tahun setelah tahun pertama, misalnya 2026/2027.",
    });
  });

  it("menolak tanggal selesai sebelum tanggal mulai", () => {
    expect(galatField(skemaPeriode.safeParse({ ...sah, tanggalSelesai: "2027-08-22" }))).toEqual({
      tanggalSelesai: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    });
  });

  it("menolak tanggal kosong atau tidak valid", () => {
    expect(galatField(skemaPeriode.safeParse({ ...sah, tanggalMulai: "" }))).toEqual({
      tanggalMulai: "Tanggal mulai wajib diisi dengan tanggal yang valid.",
    });
    expect(galatField(skemaPeriode.safeParse({ ...sah, tanggalMulai: "2027-02-31" }))).toEqual({
      tanggalMulai: "Tanggal mulai bukan tanggal yang valid.",
    });
  });
});

describe("skema data induk akademik (KF-DI-01)", async () => {
  const { skemaKurikulum, skemaMataKuliah } = await import("./academic");

  it("menerima kurikulum, menormalkan kode, dan mengubah tahun menjadi bilangan", () => {
    expect(skemaKurikulum.parse({ id: "", prodiId: "2", kode: " if-2024 ", nama: " Kurikulum 2024 ", tahunPenerapan: "2024" })).toEqual({
      id: null,
      prodiId: 2,
      kode: "IF-2024",
      nama: "Kurikulum 2024",
      tahunPenerapan: 2024,
    });
  });

  it("menolak tahun penerapan kosong, pecahan, dan di luar rentang", () => {
    const tahun = (nilai: string) => galatField(skemaKurikulum.safeParse({ prodiId: "1", nama: "K", tahunPenerapan: nilai })).tahunPenerapan;
    expect(tahun("")).toBe("Tahun penerapan wajib diisi.");
    expect(tahun("2024.5")).toBe("Tahun penerapan harus berupa bilangan bulat.");
    expect(tahun("1999")).toBe("Tahun penerapan paling kecil 2000.");
  });

  const mk = { kurikulumId: "1", kode: " si-201 ", nama: "Sistem Informasi Manajemen", sks: "3", semesterKe: "4", sifat: "WAJIB" };

  it("menerima mata kuliah dan menormalkan kodenya", () => {
    expect(skemaMataKuliah.parse(mk)).toMatchObject({ id: null, kurikulumId: 1, kode: "SI-201", sks: 3, semesterKe: 4, sifat: "WAJIB" });
  });

  it("menolak SKS dan semester di luar CHECK tabel mata_kuliah serta sifat kosong", () => {
    expect(galatField(skemaMataKuliah.safeParse({ ...mk, sks: "0", semesterKe: "15", sifat: "" }))).toEqual({
      sks: "SKS paling kecil 1.",
      semesterKe: "Semester paling besar 14.",
      sifat: "Sifat mata kuliah wajib dipilih.",
    });
  });
});

describe("skema data induk sivitas (KF-DI-01)", async () => {
  const { skemaDosen, skemaMahasiswa } = await import("./members");
  const dosen = { id: "", nama: "Jati Hiliamsyah Husen", kode: " jti ", nip: "", nidn: "", prodiId: "", kataSandi: "rahasia123" };

  it("menormalkan kode dosen; NIP, NIDN, dan homebase kosong menjadi null", () => {
    expect(skemaDosen.parse(dosen)).toEqual({
      id: null,
      nama: "Jati Hiliamsyah Husen",
      kode: "JTI",
      nip: null,
      nidn: null,
      prodiId: null,
      kataSandi: "rahasia123",
    });
  });

  it("kode dosen wajib dan hanya huruf dan angka", () => {
    expect(galatField(skemaDosen.safeParse({ ...dosen, kode: "" }))).toEqual({ kode: "Kode dosen wajib diisi." });
    expect(galatField(skemaDosen.safeParse({ ...dosen, kode: "J-T" }))).toEqual({
      kode: "Kode dosen berisi 2–10 huruf atau angka, misalnya JTI.",
    });
  });

  it("kata sandi awal wajib dan memenuhi KNF-05 saat menambah, diabaikan saat mengubah", () => {
    expect(galatField(skemaDosen.safeParse({ ...dosen, kataSandi: "" }))).toEqual({ kataSandi: "Kata sandi awal wajib diisi." });
    expect(galatField(skemaDosen.safeParse({ ...dosen, kataSandi: "rahasiaaja" }))).toEqual({
      kataSandi: "Kata sandi harus berisi paling sedikit satu angka.",
    });
    expect(skemaDosen.parse({ ...dosen, id: "5", kataSandi: "" })).toMatchObject({ id: 5, kataSandi: null });
  });

  it("kata sandi baru dari Admin wajib memenuhi KNF-05", async () => {
    const { skemaKataSandiDosen } = await import("./members");
    expect(skemaKataSandiDosen.parse({ id: "3", kataSandi: "rahasia123" })).toEqual({ id: 3, kataSandi: "rahasia123" });
    expect(galatField(skemaKataSandiDosen.safeParse({ id: "3", kataSandi: "" }))).toEqual({ kataSandi: "Kata sandi baru wajib diisi." });
  });

  it("menerima mahasiswa dan menolak status di luar enum", () => {
    const mhs = { nim: " 1301240001 ", nama: "Andi", kurikulumId: "1", angkatan: "2024", status: "AKTIF" };
    expect(skemaMahasiswa.parse(mhs)).toMatchObject({ id: null, nim: "1301240001", angkatan: 2024, status: "AKTIF" });
    expect(galatField(skemaMahasiswa.safeParse({ ...mhs, status: "DO" }))).toEqual({ status: "Status wajib dipilih." });
  });
});

describe("skema kelas dan peserta (KF-DI-01)", async () => {
  const { skemaKelas, skemaPeserta } = await import("./classes");

  it("menormalkan kode kelas", () => {
    expect(skemaKelas.parse({ mataKuliahId: "3", periodeAkademikId: "2", kodeKelas: " si-48-01 " })).toEqual({
      id: null,
      mataKuliahId: 3,
      periodeAkademikId: 2,
      kodeKelas: "SI-48-01",
    });
  });

  it("memecah NIM per baris, spasi, koma, atau titik koma dan membuang duplikat", () => {
    const hasil = skemaPeserta.parse({ kelasId: "1", daftarNim: "1301240001\r\n1301240002, 1301240003;1301240001\t 1301240004\n" });
    expect(hasil.daftarNim).toEqual(["1301240001", "1301240002", "1301240003", "1301240004"]);
  });

  it("menolak daftar NIM kosong", () => {
    expect(galatField(skemaPeserta.safeParse({ kelasId: "1", daftarNim: " \n " }))).toEqual({ daftarNim: "Isi paling sedikit satu NIM." });
  });
});

describe("skema data referensi (KF-DI-07)", async () => {
  const { skemaReferensi, skemaJenisDokumen } = await import("./reference");

  it("memangkas nama metode atau teknik dan menolak nama kosong", () => {
    expect(skemaReferensi.parse({ nama: "  Studi Kasus " })).toEqual({ id: null, nama: "Studi Kasus" });
    expect(galatField(skemaReferensi.safeParse({ nama: "  " }))).toEqual({ nama: "Nama wajib diisi." });
  });

  it("menormalkan kode jenis dokumen dan mengubah status menjadi boolean", () => {
    const jenis = { kode: " mk_rps ", nama: "RPS", level: "MATA_KULIAH", wajib: "WAJIB" };
    expect(skemaJenisDokumen.parse(jenis)).toEqual({ id: null, kode: "MK_RPS", nama: "RPS", level: "MATA_KULIAH", wajib: true });
    expect(skemaJenisDokumen.parse({ ...jenis, wajib: "OPSIONAL" }).wajib).toBe(false);
  });

  it("menolak kode bertanda hubung, tingkat, dan status di luar pilihan", () => {
    const hasil = skemaJenisDokumen.safeParse({ kode: "MK-RPS", nama: "RPS", level: "FAKULTAS", wajib: "YA" });
    expect(galatField(hasil)).toEqual({
      kode: "Kode hanya boleh berisi huruf, angka, dan garis bawah, misalnya MK_RPS.",
      level: "Tingkat dokumen wajib dipilih.",
      wajib: "Status wajib dipilih.",
    });
  });
});
