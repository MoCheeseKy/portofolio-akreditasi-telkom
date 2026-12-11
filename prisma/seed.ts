/**
 * Data contoh untuk pengembangan (`npx prisma db seed`).
 *
 * Idempoten: setiap baris dicari lewat kunci alaminya lalu dibuat atau diperbarui, sehingga seed
 * aman dijalankan berulang. Data kurikulum mengikuti contoh SRS 7.4 (CPL-02 pada mata kuliah
 * Sistem Informasi Manajemen). Dosen asli FIF (prisma/data-dosen.ts); mahasiswa fiktif.
 *
 * Setiap pengguna contoh mendapat akun kredensial Better Auth dengan kata sandi KATA_SANDI_CONTOH
 * (hanya di luar produksi). Menjalankan seed mengembalikan kata sandi akun contoh ke nilai itu.
 * Pengguna masuk dengan nama pengguna: kode dosen, ADMIN, atau PMUTU.
 * Nilai mahasiswa belum diisi; ditambahkan saat fitur input nilai dikerjakan (Tahap 2).
 */
import "dotenv/config";
import { hash, verify } from "@node-rs/argon2";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";
import { Decimal, periksaBobotCpmk, periksaBobotKomponen } from "../src/lib/calculations";
import { OPSI_ARGON2 } from "../src/server/security/auth/credentials/argon2-options";
import { DOSEN_CONTOH, KODE_PRODI_CONTOH, PRODI_FIF, periksaDataDosen } from "./lecturer-data";
import { KODE_PRODI_RPL, KURIKULUM_RPL, MATA_KULIAH_RPL, kodeKelasGanjilRpl, periksaDataMataKuliahRpl } from "./rpl-courses-data";
import { AspekCpl, Jenjang, LevelDokumen, PeranGlobal, PeranPengampu, Semester, StatusKeterkaitan } from "../src/generated/prisma/enums";

const urlBasisData = process.env["DATABASE_URL"];
if (!urlBasisData) {
  throw new Error("DATABASE_URL wajib diisi di .env sebelum menjalankan seed (lihat .env.example).");
}

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: urlBasisData }) });

const tanggal = (iso: string) => new Date(`${iso}T00:00:00Z`);

// ---------------------------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------------------------

const DOMAIN_SUREL = "fif.contoh.ac.id";

/**
 * Kata sandi seluruh akun contoh untuk pengembangan. Sengaja tidak memenuhi KNF-05 agar mudah diingat
 * (keputusan pemilik produk, 5 Desember 2026); karena itu akun contoh tidak pernah dibuat di produksi.
 */
const KATA_SANDI_CONTOH = "password";

/** Peran dosen pada mata kuliah contoh; `kaprodi` adalah Kaprodi prodi contoh (lihat data-dosen.ts). */
type KunciDosen = "kaprodi" | keyof typeof DOSEN_CONTOH;

const PROFIL_LULUSAN = [
  { kode: "PL-1", nama: "Pengembang Perangkat Lunak", deskripsi: "Merancang dan membangun perangkat lunak yang andal." },
  { kode: "PL-2", nama: "Analis Sistem Informasi", deskripsi: "Menganalisis kebutuhan organisasi dan merancang sistem informasi." },
  { kode: "PL-3", nama: "Peneliti Bidang Informatika", deskripsi: "Melakukan kajian dan penelitian di bidang informatika." },
] as const;

const CPL = [
  {
    kode: "CPL-01",
    rumusan: "Mampu merancang dan menerapkan algoritma serta struktur data untuk menyelesaikan masalah komputasi.",
    aspek: AspekCpl.KETERAMPILAN_KHUSUS,
    urutan: 1,
    profil: ["PL-1", "PL-3"],
  },
  {
    kode: "CPL-02",
    rumusan: "Mampu menganalisis kebutuhan informasi organisasi dan merancang solusi sistem informasi.",
    aspek: AspekCpl.PENGETAHUAN,
    urutan: 2,
    profil: ["PL-2"],
  },
] as const;

type KodeCpl = (typeof CPL)[number]["kode"];

interface DataCpmk {
  kode: string;
  rumusan: string;
  bobot: string;
  cpl: KodeCpl;
  metode: readonly string[];
}

interface DataKelas {
  kode: string;
  pengampu: KunciDosen;
  /** Indeks mahasiswa (0-based) pada daftar MAHASISWA. */
  peserta: readonly number[];
}

interface DataMataKuliah {
  kode: string;
  nama: string;
  sks: number;
  semesterKe: number;
  koordinator: KunciDosen;
  cpmk: readonly DataCpmk[];
  kelas: readonly DataKelas[];
  /** Bobot terhadap nilai akhir; jumlah per CPMK sama dengan bobot CPMK (AB-01, KF-PMK-05). */
  komponen: readonly { nama: string; cpmk: string; teknik: string; bobot: string }[];
}

const MAHASISWA = Array.from({ length: 12 }, (_, i) => ({
  nim: `1301240${String(i + 1).padStart(3, "0")}`,
  nama: [
    "Andi Pratama",
    "Bunga Lestari",
    "Cahyo Nugroho",
    "Dewi Anggraini",
    "Eko Saputra",
    "Fitri Handayani",
    "Galih Ramadhan",
    "Hana Safitri",
    "Irfan Maulana",
    "Joko Susilo",
    "Kartika Sari",
    "Lukman Hakim",
  ][i]!,
}));

const SEMUA_MAHASISWA = MAHASISWA.map((_, i) => i);

const MATA_KULIAH: readonly DataMataKuliah[] = [
  {
    kode: "IF1101",
    nama: "Algoritma dan Pemrograman",
    sks: 4,
    semesterKe: 1,
    koordinator: "dosen1",
    cpmk: [
      {
        kode: "CPMK-011",
        rumusan: "Mampu menjelaskan konsep dasar algoritma dan notasi pseudokode.",
        bobot: "30",
        cpl: "CPL-01",
        metode: ["Ceramah", "Diskusi"],
      },
      {
        kode: "CPMK-013",
        rumusan: "Mampu mengimplementasikan algoritma ke dalam program terstruktur.",
        bobot: "70",
        cpl: "CPL-01",
        metode: ["Praktikum", "Pembelajaran Berbasis Proyek"],
      },
    ],
    kelas: [{ kode: "IF-48-01", pengampu: "dosen1", peserta: SEMUA_MAHASISWA }],
    komponen: [
      { nama: "Kuis 1", cpmk: "CPMK-011", teknik: "Kuis", bobot: "30" },
      { nama: "Tugas Besar", cpmk: "CPMK-013", teknik: "Proyek", bobot: "30" },
      { nama: "Ujian Akhir Semester", cpmk: "CPMK-013", teknik: "Ujian Tertulis", bobot: "40" },
    ],
  },
  {
    kode: "IF1201",
    nama: "Struktur Data",
    sks: 3,
    semesterKe: 2,
    koordinator: "dosen2",
    cpmk: [
      {
        kode: "CPMK-014",
        rumusan: "Mampu memilih struktur data yang tepat untuk suatu masalah.",
        bobot: "60",
        cpl: "CPL-01",
        metode: ["Ceramah", "Studi Kasus"],
      },
      { kode: "CPMK-015", rumusan: "Mampu menganalisis kompleksitas operasi pada struktur data.", bobot: "40", cpl: "CPL-01", metode: ["Diskusi"] },
    ],
    kelas: [{ kode: "IF-48-01", pengampu: "dosen2", peserta: SEMUA_MAHASISWA }],
    komponen: [
      { nama: "Tugas 1", cpmk: "CPMK-014", teknik: "Tugas", bobot: "25" },
      { nama: "Ujian Tengah Semester", cpmk: "CPMK-014", teknik: "Ujian Tertulis", bobot: "35" },
      { nama: "Ujian Akhir Semester", cpmk: "CPMK-015", teknik: "Ujian Tertulis", bobot: "40" },
    ],
  },
  {
    kode: "IF2301",
    nama: "Sistem Informasi Manajemen",
    sks: 3,
    semesterKe: 3,
    koordinator: "dosen3",
    cpmk: [
      { kode: "CPMK-021", rumusan: "Mampu menjelaskan peran sistem informasi dalam organisasi.", bobot: "40", cpl: "CPL-02", metode: ["Ceramah"] },
      { kode: "CPMK-023", rumusan: "Mampu menganalisis kebutuhan informasi manajemen.", bobot: "30", cpl: "CPL-02", metode: ["Studi Kasus"] },
      {
        kode: "CPMK-024",
        rumusan: "Mampu merancang solusi sistem informasi manajemen sederhana.",
        bobot: "30",
        cpl: "CPL-02",
        metode: ["Pembelajaran Berbasis Proyek"],
      },
    ],
    // Dua kelas paralel dengan dosen berbeda (portofolio digabung per mata kuliah, SRS AB-03).
    kelas: [
      { kode: "IF-48-01", pengampu: "dosen3", peserta: [0, 1, 2, 3, 4, 5] },
      { kode: "IF-48-02", pengampu: "kaprodi", peserta: [6, 7, 8, 9, 10, 11] },
    ],
    komponen: [
      { nama: "Kuis", cpmk: "CPMK-021", teknik: "Kuis", bobot: "40" },
      { nama: "Presentasi Studi Kasus", cpmk: "CPMK-023", teknik: "Presentasi", bobot: "30" },
      { nama: "Proyek Akhir", cpmk: "CPMK-024", teknik: "Proyek", bobot: "30" },
    ],
  },
];

const METODE_PEMBELAJARAN = [
  "Ceramah",
  "Diskusi",
  "Praktikum",
  "Studi Kasus",
  "Pembelajaran Berbasis Proyek",
  "Pembelajaran Berbasis Masalah",
] as const;

const TEKNIK_ASESMEN = ["Kuis", "Tugas", "Ujian Tertulis", "Proyek", "Presentasi", "Praktikum", "Observasi"] as const;

/**
 * Jenis dokumen dari templat portofolio. Status `wajib` masih sementara karena daftar dokumen wajib
 * belum diputuskan (PRD 12, pertanyaan terbuka) dan dapat diubah Admin.
 */
const JENIS_DOKUMEN = [
  { kode: "MK_RPS", nama: "Rencana Pembelajaran Semester (RPS)", level: LevelDokumen.MATA_KULIAH, wajib: true, dibangkitkanSistem: false },
  { kode: "MK_RUBRIK", nama: "Rubrik penilaian", level: LevelDokumen.MATA_KULIAH, wajib: true, dibangkitkanSistem: false },
  { kode: "MK_CONTOH_SOAL", nama: "Contoh soal dan tugas", level: LevelDokumen.MATA_KULIAH, wajib: true, dibangkitkanSistem: false },
  { kode: "MK_DAFTAR_NILAI", nama: "Daftar nilai", level: LevelDokumen.MATA_KULIAH, wajib: false, dibangkitkanSistem: true },
  { kode: "MK_REKAP_CPMK", nama: "Rekap nilai CPMK", level: LevelDokumen.MATA_KULIAH, wajib: false, dibangkitkanSistem: true },
  { kode: "MK_PORTOFOLIO", nama: "Portofolio Mata Kuliah (PDF)", level: LevelDokumen.MATA_KULIAH, wajib: false, dibangkitkanSistem: true },
  { kode: "MK_NOTULEN", nama: "Notulen rapat mata kuliah", level: LevelDokumen.MATA_KULIAH, wajib: false, dibangkitkanSistem: false },
  { kode: "PRODI_REKAP_CPMK", nama: "Rekap nilai CPMK", level: LevelDokumen.PROGRAM_STUDI, wajib: false, dibangkitkanSistem: true },
  { kode: "PRODI_MATRIKS", nama: "Matriks CPL–CPMK–MK", level: LevelDokumen.PROGRAM_STUDI, wajib: false, dibangkitkanSistem: true },
  { kode: "PRODI_PORTOFOLIO", nama: "Portofolio Program Studi (PDF)", level: LevelDokumen.PROGRAM_STUDI, wajib: false, dibangkitkanSistem: true },
  { kode: "PRODI_BUKTI_ASESMEN", nama: "Bukti dokumentasi asesmen", level: LevelDokumen.PROGRAM_STUDI, wajib: false, dibangkitkanSistem: false },
  { kode: "PRODI_NOTULEN_CPL", nama: "Notulensi rapat evaluasi CPL", level: LevelDokumen.PROGRAM_STUDI, wajib: true, dibangkitkanSistem: false },
] as const;

// ---------------------------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------------------------

/** Data contoh harus memenuhi AB-01 (KF-OBE-05, KF-PMK-05); seed dihentikan bila tidak. */
function periksaDataContoh() {
  for (const mk of MATA_KULIAH) {
    const bobotCpmk = periksaBobotCpmk(mk.cpmk.map((c) => new Decimal(c.bobot)));
    if (!bobotCpmk.valid) {
      throw new Error(`Jumlah bobot CPMK ${mk.kode} adalah ${bobotCpmk.jumlah}, seharusnya 100.`);
    }
    const masalah = periksaBobotKomponen(
      mk.cpmk.map((c, i) => ({ id: i, kode: c.kode, bobot: new Decimal(c.bobot) })),
      mk.komponen.map((k) => ({
        cpmkId: mk.cpmk.findIndex((c) => c.kode === k.cpmk),
        bobot: new Decimal(k.bobot),
      })),
    );
    if (masalah.length > 0) {
      throw new Error(
        `Bobot komponen ${mk.kode} tidak sesuai: ` + masalah.map((m) => `${m.kodeCpmk} ${m.jumlahBobotKomponen}/${m.bobotCpmk}`).join(", "),
      );
    }
  }
}

/** Akun kredensial Better Auth (provider `credential`, accountId = id pengguna; SDD 7.16). */
async function seedAkunKredensial() {
  if (process.env.NODE_ENV === "production") {
    console.log("Akun kredensial contoh dilewati di produksi.");
    return;
  }
  const hashSandi = await hash(KATA_SANDI_CONTOH, OPSI_ARGON2);
  const pengguna = await prisma.pengguna.findMany({
    where: { email: { endsWith: `@${DOMAIN_SUREL}` } },
    select: { id: true, akunAuth: { where: { providerId: "credential" }, select: { id: true, password: true } } },
  });
  for (const p of pengguna) {
    const akun = p.akunAuth[0];
    if (akun) {
      const sama = akun.password !== null && (await verify(akun.password, KATA_SANDI_CONTOH));
      if (!sama) await prisma.akunAuth.update({ where: { id: akun.id }, data: { password: hashSandi } });
      continue;
    }
    await prisma.akunAuth.create({
      data: { userId: p.id, accountId: String(p.id), providerId: "credential", password: hashSandi },
    });
  }
}

async function seedOrganisasi() {
  const pt =
    (await prisma.perguruanTinggi.findFirst({ where: { nama: "Telkom University" } })) ??
    (await prisma.perguruanTinggi.create({
      data: { nama: "Telkom University", alamat: "Jl. Telekomunikasi No. 1, Bandung" },
    }));

  const fakultas = await prisma.fakultas.upsert({
    where: { kode: "FIF" },
    update: {},
    create: { perguruanTinggiId: pt.id, kode: "FIF", nama: "Fakultas Informatika" },
  });

  const prodiId = new Map<string, number>();
  for (const p of PRODI_FIF) {
    const baris = await prisma.prodi.upsert({
      where: { kode: p.kode },
      update: { nama: p.nama },
      create: { fakultasId: fakultas.id, kode: p.kode, nama: p.nama, jenjang: Jenjang.S1 },
    });
    prodiId.set(p.kode, baris.id);
  }

  return { fakultas, prodiId, prodiContohId: prodiId.get(KODE_PRODI_CONTOH)! };
}

async function seedPeriode() {
  const lalu = await prisma.periodeAkademik.upsert({
    where: { tahunAjaran_semester: { tahunAjaran: "2025/2026", semester: Semester.GENAP } },
    update: {},
    create: {
      tahunAjaran: "2025/2026",
      semester: Semester.GENAP,
      tanggalMulai: tanggal("2026-02-02"),
      tanggalSelesai: tanggal("2026-06-30"),
      tenggatNilai: tanggal("2026-07-10"),
      aktif: false,
      ditutup: true,
    },
  });

  const aktif = await prisma.periodeAkademik.upsert({
    where: { tahunAjaran_semester: { tahunAjaran: "2026/2027", semester: Semester.GANJIL } },
    update: {},
    create: {
      tahunAjaran: "2026/2027",
      semester: Semester.GANJIL,
      tanggalMulai: tanggal("2026-08-24"),
      tanggalSelesai: tanggal("2027-01-15"),
      tenggatNilai: tanggal("2027-01-29"),
      aktif: true,
    },
  });

  return { lalu, aktif };
}

async function seedPengguna(fakultasId: number, prodiId: Map<string, number>) {
  // Surel hanya kunci internal Better Auth; pengguna masuk dengan nama pengguna (KF-AUT-01 v1.2).
  const buatPengguna = (namaPengguna: string, nama: string) =>
    prisma.pengguna.upsert({
      where: { namaPengguna },
      update: { name: nama },
      create: { namaPengguna, email: `${namaPengguna.toLowerCase()}@${DOMAIN_SUREL}`, name: nama, emailVerified: true },
    });

  const admin = await buatPengguna("ADMIN", "Administrator Sistem");
  const penjaminMutu = await buatPengguna("PMUTU", "Dewi Kartika, S.E., M.M.");

  for (const [pengguna, peran, lingkupFakultas] of [
    [admin, PeranGlobal.ADMIN, null],
    [penjaminMutu, PeranGlobal.PENJAMIN_MUTU, fakultasId],
  ] as const) {
    await prisma.penggunaPeran.upsert({
      where: { penggunaId_peran: { penggunaId: pengguna.id, peran } },
      update: {},
      create: { penggunaId: pengguna.id, peran, fakultasId: lingkupFakultas },
    });
  }

  // NIP opsional dan belum tersedia (lihat data-dosen.ts).
  const dosenPerKode = new Map<string, { id: number; penggunaId: number }>();
  for (const p of PRODI_FIF) {
    for (const d of p.dosen) {
      const pengguna = await buatPengguna(d.kode, d.nama);
      const baris = await prisma.dosen.upsert({
        where: { kode: d.kode },
        update: { nama: d.nama, prodiId: prodiId.get(p.kode)! },
        create: { penggunaId: pengguna.id, kode: d.kode, nama: d.nama, prodiId: prodiId.get(p.kode)! },
      });
      dosenPerKode.set(d.kode, baris);
    }
  }

  // Kaprodi adalah penugasan, bukan peran global (SDD 9.1).
  for (const p of PRODI_FIF) {
    const id = prodiId.get(p.kode)!;
    const kaprodiAktif = await prisma.penugasanKaprodi.findFirst({ where: { prodiId: id, tanggalSelesai: null } });
    if (!kaprodiAktif) {
      await prisma.penugasanKaprodi.create({
        data: { dosenId: dosenPerKode.get(p.kaprodi)!.id, prodiId: id, tanggalMulai: tanggal("2024-01-01") },
      });
    }
  }

  const kaprodiContoh = PRODI_FIF.find((p) => p.kode === KODE_PRODI_CONTOH)!.kaprodi;
  const dosen: Record<KunciDosen, { id: number; penggunaId: number }> = {
    kaprodi: dosenPerKode.get(kaprodiContoh)!,
    dosen1: dosenPerKode.get(DOSEN_CONTOH.dosen1)!,
    dosen2: dosenPerKode.get(DOSEN_CONTOH.dosen2)!,
    dosen3: dosenPerKode.get(DOSEN_CONTOH.dosen3)!,
  };

  return { admin, dosen };
}

async function seedReferensi() {
  for (const nama of METODE_PEMBELAJARAN) {
    await prisma.refMetodePembelajaran.upsert({ where: { nama }, update: {}, create: { nama } });
  }
  for (const nama of TEKNIK_ASESMEN) {
    await prisma.refTeknikAsesmen.upsert({ where: { nama }, update: {}, create: { nama } });
  }
  for (const jenis of JENIS_DOKUMEN) {
    await prisma.refJenisDokumen.upsert({ where: { kode: jenis.kode }, update: {}, create: { ...jenis } });
  }

  const metode = new Map((await prisma.refMetodePembelajaran.findMany()).map((m) => [m.nama, m.id] as const));
  const teknik = new Map((await prisma.refTeknikAsesmen.findMany()).map((t) => [t.nama, t.id] as const));
  return { metode, teknik };
}

async function seedKurikulum(prodiId: number) {
  const lama = await prisma.kurikulum.findFirst({ where: { prodiId, nama: "Kurikulum 2024" } });
  const kurikulum = lama
    ? await prisma.kurikulum.update({ where: { id: lama.id }, data: { kode: "IF-2024" } })
    : await prisma.kurikulum.create({ data: { prodiId, kode: "IF-2024", nama: "Kurikulum 2024", tahunPenerapan: 2024 } });

  // Parameter bawaan SRS 2.5: S = 75, T = 60, nilai terakhir, pembobotan tanpa SKS.
  await prisma.parameterPenilaian.upsert({
    where: { kurikulumId: kurikulum.id },
    update: {},
    create: { kurikulumId: kurikulum.id },
  });

  const profil = new Map<string, number>();
  for (const pl of PROFIL_LULUSAN) {
    const baris = await prisma.profilLulusan.upsert({
      where: { kurikulumId_kode: { kurikulumId: kurikulum.id, kode: pl.kode } },
      update: {},
      create: { kurikulumId: kurikulum.id, ...pl },
    });
    profil.set(pl.kode, baris.id);
  }

  const cpl = new Map<KodeCpl, number>();
  for (const { profil: sumberProfil, ...data } of CPL) {
    const baris = await prisma.cpl.upsert({
      where: { kurikulumId_kode: { kurikulumId: kurikulum.id, kode: data.kode } },
      update: {},
      create: { kurikulumId: kurikulum.id, ...data },
    });
    cpl.set(data.kode, baris.id);

    for (const kodeProfil of sumberProfil) {
      const profilLulusanId = profil.get(kodeProfil)!;
      await prisma.cplProfilLulusan.upsert({
        where: { cplId_profilLulusanId: { cplId: baris.id, profilLulusanId } },
        update: {},
        create: { cplId: baris.id, profilLulusanId },
      });
    }
  }

  return { kurikulum, cpl };
}

async function seedMahasiswa(prodiId: number, kurikulumId: number) {
  const id: number[] = [];
  for (const m of MAHASISWA) {
    const baris = await prisma.mahasiswa.upsert({
      where: { nim: m.nim },
      update: {},
      create: { ...m, prodiId, kurikulumId, angkatan: 2024 },
    });
    id.push(baris.id);
  }
  return id;
}

async function seedMataKuliah(args: {
  kurikulumId: number;
  periodeId: number;
  cpl: Map<KodeCpl, number>;
  dosen: Record<KunciDosen, { id: number; penggunaId: number }>;
  mahasiswaId: number[];
  metode: Map<string, number>;
  teknik: Map<string, number>;
}) {
  const { kurikulumId, periodeId, cpl, dosen, mahasiswaId, metode, teknik } = args;

  for (const mk of MATA_KULIAH) {
    const mataKuliah = await prisma.mataKuliah.upsert({
      where: { kurikulumId_kode: { kurikulumId, kode: mk.kode } },
      update: {},
      create: { kurikulumId, kode: mk.kode, nama: mk.nama, sks: mk.sks, semesterKe: mk.semesterKe },
    });

    const koordinator = dosen[mk.koordinator];
    const kaprodi = dosen.kaprodi;

    const cpmkId = new Map<string, number>();
    for (const [urutan, c] of mk.cpmk.entries()) {
      const cpmk = await prisma.cpmk.upsert({
        where: { mataKuliahId_kode: { mataKuliahId: mataKuliah.id, kode: c.kode } },
        update: {},
        create: {
          mataKuliahId: mataKuliah.id,
          kode: c.kode,
          rumusan: c.rumusan,
          bobot: c.bobot,
          urutan: urutan + 1,
        },
      });
      cpmkId.set(c.kode, cpmk.id);

      // Keterkaitan diusulkan Koordinator dan sudah disetujui Kaprodi, porsi bawaan 100 (SRS AB-10).
      await prisma.cpmkCpl.upsert({
        where: { cpmkId_cplId: { cpmkId: cpmk.id, cplId: cpl.get(c.cpl)! } },
        update: {},
        create: {
          cpmkId: cpmk.id,
          cplId: cpl.get(c.cpl)!,
          porsi: "100",
          status: StatusKeterkaitan.DISETUJUI,
          diusulkanOleh: koordinator.penggunaId,
          divalidasiOleh: kaprodi.penggunaId,
          divalidasiPada: tanggal("2026-08-10"),
        },
      });

      for (const namaMetode of c.metode) {
        const metodePembelajaranId = metode.get(namaMetode)!;
        await prisma.cpmkMetodePembelajaran.upsert({
          where: { cpmkId_metodePembelajaranId: { cpmkId: cpmk.id, metodePembelajaranId } },
          update: {},
          create: { cpmkId: cpmk.id, metodePembelajaranId },
        });
      }
    }

    await prisma.penugasanKoordinator.upsert({
      where: { mataKuliahId_periodeAkademikId: { mataKuliahId: mataKuliah.id, periodeAkademikId: periodeId } },
      update: {},
      create: { mataKuliahId: mataKuliah.id, periodeAkademikId: periodeId, dosenId: koordinator.id },
    });

    for (const k of mk.kelas) {
      const kelas = await prisma.kelas.upsert({
        where: {
          mataKuliahId_periodeAkademikId_kodeKelas: {
            mataKuliahId: mataKuliah.id,
            periodeAkademikId: periodeId,
            kodeKelas: k.kode,
          },
        },
        update: {},
        create: { mataKuliahId: mataKuliah.id, periodeAkademikId: periodeId, kodeKelas: k.kode },
      });

      await prisma.kelasDosen.upsert({
        where: { kelasId_dosenId: { kelasId: kelas.id, dosenId: dosen[k.pengampu].id } },
        update: {},
        create: { kelasId: kelas.id, dosenId: dosen[k.pengampu].id, peran: PeranPengampu.UTAMA },
      });

      for (const indeks of k.peserta) {
        const id = mahasiswaId[indeks]!;
        await prisma.kelasMahasiswa.upsert({
          where: { kelasId_mahasiswaId: { kelasId: kelas.id, mahasiswaId: id } },
          update: {},
          create: { kelasId: kelas.id, mahasiswaId: id },
        });
      }
    }

    const portofolio = await prisma.portofolioMk.upsert({
      where: { mataKuliahId_periodeAkademikId: { mataKuliahId: mataKuliah.id, periodeAkademikId: periodeId } },
      update: {},
      create: { mataKuliahId: mataKuliah.id, periodeAkademikId: periodeId },
    });

    // Komponen penilaian tidak punya UQ; dicocokkan lewat (portofolio, nama) lalu dibuat atau
    // diperbarui agar data contoh selalu sesuai dengan definisi di atas.
    for (const [urutan, komponen] of mk.komponen.entries()) {
      const data = {
        cpmkId: cpmkId.get(komponen.cpmk)!,
        teknikAsesmenId: teknik.get(komponen.teknik)!,
        bobot: komponen.bobot,
        urutan: urutan + 1,
      };
      const ada = await prisma.komponenPenilaian.findFirst({
        where: { portofolioMkId: portofolio.id, nama: komponen.nama },
      });
      if (ada) {
        await prisma.komponenPenilaian.update({ where: { id: ada.id }, data });
      } else {
        await prisma.komponenPenilaian.create({ data: { ...data, portofolioMkId: portofolio.id, nama: komponen.nama } });
      }
    }
  }
}

async function seedMataKuliahRpl(prodiRplId: number, periodeAktifId: number) {
  const kurikulum = await prisma.kurikulum.upsert({
    where: { kode: KURIKULUM_RPL.kode },
    update: { prodiId: prodiRplId, nama: KURIKULUM_RPL.nama, tahunPenerapan: KURIKULUM_RPL.tahunPenerapan },
    create: { prodiId: prodiRplId, ...KURIKULUM_RPL },
  });

  await prisma.parameterPenilaian.upsert({
    where: { kurikulumId: kurikulum.id },
    update: {},
    create: { kurikulumId: kurikulum.id },
  });

  const dataKelas: { mataKuliahId: number; periodeAkademikId: number; kodeKelas: string }[] = [];
  const dataPortofolio: { mataKuliahId: number; periodeAkademikId: number }[] = [];

  for (const mk of MATA_KULIAH_RPL) {
    const barisMk = await prisma.mataKuliah.upsert({
      where: { kurikulumId_kode: { kurikulumId: kurikulum.id, kode: mk.kode } },
      update: { nama: mk.nama, sks: mk.sks, semesterKe: mk.semesterKe, sifat: mk.sifat },
      create: { kurikulumId: kurikulum.id, ...mk },
    });

    // Buat kelas untuk MK semester ganjil (1, 3, 5, 7) beserta Portofolio MK Draf (tanpa Koordinator).
    const kodeKelas = kodeKelasGanjilRpl(mk.semesterKe, mk.sifat);
    if (kodeKelas.length > 0) {
      for (const kode of kodeKelas) {
        dataKelas.push({ mataKuliahId: barisMk.id, periodeAkademikId: periodeAktifId, kodeKelas: kode });
      }
      dataPortofolio.push({ mataKuliahId: barisMk.id, periodeAkademikId: periodeAktifId });
    }
  }

  if (dataKelas.length > 0) {
    await prisma.kelas.createMany({ data: dataKelas, skipDuplicates: true });
  }
  if (dataPortofolio.length > 0) {
    await prisma.portofolioMk.createMany({ data: dataPortofolio, skipDuplicates: true });
  }
}

async function main() {
  periksaDataDosen();
  periksaDataMataKuliahRpl();
  periksaDataContoh();
  const { fakultas, prodiId, prodiContohId } = await seedOrganisasi();
  const periode = await seedPeriode();
  const { dosen } = await seedPengguna(fakultas.id, prodiId);
  const { metode, teknik } = await seedReferensi();
  const { kurikulum, cpl } = await seedKurikulum(prodiContohId);
  const mahasiswaId = await seedMahasiswa(prodiContohId, kurikulum.id);
  await seedMataKuliah({
    kurikulumId: kurikulum.id,
    periodeId: periode.aktif.id,
    cpl,
    dosen,
    mahasiswaId,
    metode,
    teknik,
  });
  await seedMataKuliahRpl(prodiId.get(KODE_PRODI_RPL)!, periode.aktif.id);
  await seedAkunKredensial();

  const jumlah = {
    prodi: await prisma.prodi.count(),
    penugasanKaprodi: await prisma.penugasanKaprodi.count({ where: { tanggalSelesai: null } }),
    pengguna: await prisma.pengguna.count(),
    akunKredensial: await prisma.akunAuth.count({ where: { providerId: "credential" } }),
    dosen: await prisma.dosen.count(),
    mahasiswa: await prisma.mahasiswa.count(),
    mataKuliah: await prisma.mataKuliah.count(),
    cpmk: await prisma.cpmk.count(),
    cpmkCpl: await prisma.cpmkCpl.count(),
    kelas: await prisma.kelas.count(),
    kelasMahasiswa: await prisma.kelasMahasiswa.count(),
    portofolioMk: await prisma.portofolioMk.count(),
    komponenPenilaian: await prisma.komponenPenilaian.count(),
    jenisDokumen: await prisma.refJenisDokumen.count(),
  };
  console.log("Seed selesai:", jumlah);
}

main()
  .catch((galat: unknown) => {
    console.error("Seed gagal:", galat instanceof Error ? galat.message : galat);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
