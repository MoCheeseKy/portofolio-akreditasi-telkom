-- CreateEnum
CREATE TYPE "peran_global" AS ENUM ('ADMIN', 'ADMIN_FAKULTAS', 'PENJAMIN_MUTU');

-- CreateEnum
CREATE TYPE "jenjang" AS ENUM ('D3', 'D4', 'S1', 'S2', 'S3');

-- CreateEnum
CREATE TYPE "semester" AS ENUM ('GANJIL', 'GENAP', 'PENDEK');

-- CreateEnum
CREATE TYPE "status_mahasiswa" AS ENUM ('AKTIF', 'CUTI', 'LULUS', 'KELUAR');

-- CreateEnum
CREATE TYPE "sifat_mk" AS ENUM ('WAJIB', 'PILIHAN');

-- CreateEnum
CREATE TYPE "peran_pengampu" AS ENUM ('UTAMA', 'ANGGOTA');

-- CreateEnum
CREATE TYPE "status_peserta" AS ENUM ('AKTIF', 'MUNDUR');

-- CreateEnum
CREATE TYPE "aspek_cpl" AS ENUM ('SIKAP', 'PENGETAHUAN', 'KETERAMPILAN_UMUM', 'KETERAMPILAN_KHUSUS');

-- CreateEnum
CREATE TYPE "status_keterkaitan" AS ENUM ('DIUSULKAN', 'DISETUJUI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "aturan_mengulang" AS ENUM ('TERAKHIR', 'TERBAIK');

-- CreateEnum
CREATE TYPE "metode_bobot_cpl" AS ENUM ('BOBOT', 'BOBOT_SKS');

-- CreateEnum
CREATE TYPE "status_nilai_kelas" AS ENUM ('DRAF', 'DIAJUKAN', 'DIKEMBALIKAN', 'DIVERIFIKASI');

-- CreateEnum
CREATE TYPE "status_portofolio_mk" AS ENUM ('DRAF', 'DIKUNCI');

-- CreateEnum
CREATE TYPE "status_portofolio_prodi" AS ENUM ('DRAF', 'FINAL');

-- CreateEnum
CREATE TYPE "status_cqi" AS ENUM ('DIRENCANAKAN', 'BERJALAN', 'SELESAI', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "level_dokumen" AS ENUM ('MATA_KULIAH', 'PROGRAM_STUDI');

-- CreateEnum
CREATE TYPE "aksi_audit" AS ENUM ('TAMBAH', 'UBAH', 'HAPUS', 'MASUK', 'AJUKAN', 'VERIFIKASI', 'KEMBALIKAN', 'KUNCI', 'FINALKAN', 'BUKA_KUNCI');

-- CreateTable
CREATE TABLE "perguruan_tinggi" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "alamat" TEXT,
    "logo_path" VARCHAR(255),
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "perguruan_tinggi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fakultas" (
    "id" SERIAL NOT NULL,
    "perguruan_tinggi_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fakultas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prodi" (
    "id" SERIAL NOT NULL,
    "fakultas_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "jenjang" "jenjang" NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prodi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periode_akademik" (
    "id" SERIAL NOT NULL,
    "tahun_ajaran" VARCHAR(9) NOT NULL,
    "semester" "semester" NOT NULL,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE NOT NULL,
    "tenggat_nilai" DATE,
    "aktif" BOOLEAN NOT NULL DEFAULT false,
    "ditutup" BOOLEAN NOT NULL DEFAULT false,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "periode_akademik_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengguna" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "surel" VARCHAR(150) NOT NULL,
    "surel_terverifikasi" BOOLEAN NOT NULL DEFAULT false,
    "foto" VARCHAR(255),
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "gagal_masuk" SMALLINT NOT NULL DEFAULT 0,
    "terkunci_sampai" TIMESTAMPTZ,
    "terakhir_masuk" TIMESTAMPTZ,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengguna_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengguna_peran" (
    "pengguna_id" INTEGER NOT NULL,
    "peran" "peran_global" NOT NULL,
    "fakultas_id" INTEGER,
    "berlaku_sampai" DATE,

    CONSTRAINT "pengguna_peran_pkey" PRIMARY KEY ("pengguna_id","peran")
);

-- CreateTable
CREATE TABLE "dosen" (
    "id" SERIAL NOT NULL,
    "pengguna_id" INTEGER NOT NULL,
    "nip" VARCHAR(30) NOT NULL,
    "nidn" VARCHAR(20),
    "nama" VARCHAR(150) NOT NULL,
    "prodi_id" INTEGER,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dosen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mahasiswa" (
    "id" SERIAL NOT NULL,
    "nim" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "angkatan" SMALLINT NOT NULL,
    "status" "status_mahasiswa" NOT NULL DEFAULT 'AKTIF',
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mahasiswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penugasan_kaprodi" (
    "id" SERIAL NOT NULL,
    "dosen_id" INTEGER NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penugasan_kaprodi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mata_kuliah" (
    "id" SERIAL NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "sks" SMALLINT NOT NULL,
    "semester_ke" SMALLINT NOT NULL,
    "sifat" "sifat_mk" NOT NULL DEFAULT 'WAJIB',
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mata_kuliah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas" (
    "id" SERIAL NOT NULL,
    "mata_kuliah_id" INTEGER NOT NULL,
    "periode_akademik_id" INTEGER NOT NULL,
    "kode_kelas" VARCHAR(20) NOT NULL,
    "status_nilai" "status_nilai_kelas" NOT NULL DEFAULT 'DRAF',
    "catatan_analisis" TEXT,
    "catatan_pengembalian" TEXT,
    "diajukan_pada" TIMESTAMPTZ,
    "diverifikasi_pada" TIMESTAMPTZ,
    "diverifikasi_oleh" INTEGER,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas_dosen" (
    "kelas_id" INTEGER NOT NULL,
    "dosen_id" INTEGER NOT NULL,
    "peran" "peran_pengampu" NOT NULL DEFAULT 'UTAMA',

    CONSTRAINT "kelas_dosen_pkey" PRIMARY KEY ("kelas_id","dosen_id")
);

-- CreateTable
CREATE TABLE "kelas_mahasiswa" (
    "id" SERIAL NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "mahasiswa_id" INTEGER NOT NULL,
    "status" "status_peserta" NOT NULL DEFAULT 'AKTIF',
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kelas_mahasiswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penugasan_koordinator" (
    "id" SERIAL NOT NULL,
    "mata_kuliah_id" INTEGER NOT NULL,
    "periode_akademik_id" INTEGER NOT NULL,
    "dosen_id" INTEGER NOT NULL,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penugasan_koordinator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kurikulum" (
    "id" SERIAL NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "tahun_penerapan" SMALLINT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kurikulum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_penilaian" (
    "id" SERIAL NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "standar_capaian" DECIMAL(5,2) NOT NULL DEFAULT 75,
    "batas_nilai_cpmk" DECIMAL(5,2) NOT NULL DEFAULT 60,
    "aturan_mengulang" "aturan_mengulang" NOT NULL DEFAULT 'TERAKHIR',
    "metode_bobot_cpl" "metode_bobot_cpl" NOT NULL DEFAULT 'BOBOT',
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parameter_penilaian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profil_lulusan" (
    "id" SERIAL NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "deskripsi" TEXT,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profil_lulusan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpl" (
    "id" SERIAL NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "rumusan" TEXT NOT NULL,
    "aspek" "aspek_cpl" NOT NULL,
    "urutan" SMALLINT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cpl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpl_profil_lulusan" (
    "cpl_id" INTEGER NOT NULL,
    "profil_lulusan_id" INTEGER NOT NULL,

    CONSTRAINT "cpl_profil_lulusan_pkey" PRIMARY KEY ("cpl_id","profil_lulusan_id")
);

-- CreateTable
CREATE TABLE "cpmk" (
    "id" SERIAL NOT NULL,
    "mata_kuliah_id" INTEGER NOT NULL,
    "kode" VARCHAR(20) NOT NULL,
    "rumusan" TEXT NOT NULL,
    "bobot" DECIMAL(5,2) NOT NULL,
    "urutan" SMALLINT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cpmk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpmk_cpl" (
    "cpmk_id" INTEGER NOT NULL,
    "cpl_id" INTEGER NOT NULL,
    "porsi" DECIMAL(5,2) NOT NULL DEFAULT 100,
    "status" "status_keterkaitan" NOT NULL DEFAULT 'DIUSULKAN',
    "catatan" TEXT,
    "diusulkan_oleh" INTEGER,
    "divalidasi_oleh" INTEGER,
    "divalidasi_pada" TIMESTAMPTZ,

    CONSTRAINT "cpmk_cpl_pkey" PRIMARY KEY ("cpmk_id","cpl_id")
);

-- CreateTable
CREATE TABLE "ref_metode_pembelajaran" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_metode_pembelajaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cpmk_metode_pembelajaran" (
    "cpmk_id" INTEGER NOT NULL,
    "metode_pembelajaran_id" INTEGER NOT NULL,

    CONSTRAINT "cpmk_metode_pembelajaran_pkey" PRIMARY KEY ("cpmk_id","metode_pembelajaran_id")
);

-- CreateTable
CREATE TABLE "ref_teknik_asesmen" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_teknik_asesmen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portofolio_mk" (
    "id" SERIAL NOT NULL,
    "mata_kuliah_id" INTEGER NOT NULL,
    "periode_akademik_id" INTEGER NOT NULL,
    "status" "status_portofolio_mk" NOT NULL DEFAULT 'DRAF',
    "analisis_singkat" TEXT,
    "standar_capaian" DECIMAL(5,2),
    "batas_nilai_cpmk" DECIMAL(5,2),
    "dikunci_pada" TIMESTAMPTZ,
    "dikunci_oleh" INTEGER,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portofolio_mk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "komponen_penilaian" (
    "id" SERIAL NOT NULL,
    "portofolio_mk_id" INTEGER NOT NULL,
    "cpmk_id" INTEGER NOT NULL,
    "teknik_asesmen_id" INTEGER NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "indikator" TEXT,
    "bobot" DECIMAL(5,2) NOT NULL,
    "urutan" SMALLINT,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "komponen_penilaian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nilai_komponen" (
    "id" SERIAL NOT NULL,
    "komponen_penilaian_id" INTEGER NOT NULL,
    "kelas_mahasiswa_id" INTEGER NOT NULL,
    "nilai" DECIMAL(5,2) NOT NULL,
    "diinput_oleh" INTEGER,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nilai_komponen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nilai_cpmk_mahasiswa" (
    "id" SERIAL NOT NULL,
    "portofolio_mk_id" INTEGER NOT NULL,
    "cpmk_id" INTEGER NOT NULL,
    "kelas_mahasiswa_id" INTEGER NOT NULL,
    "mahasiswa_id" INTEGER NOT NULL,
    "nilai" DECIMAL(10,4),
    "mencapai" BOOLEAN,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nilai_cpmk_mahasiswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekap_cpmk_mk" (
    "portofolio_mk_id" INTEGER NOT NULL,
    "cpmk_id" INTEGER NOT NULL,
    "kode_cpmk" VARCHAR(20),
    "bobot" DECIMAL(5,2),
    "jumlah_mahasiswa" INTEGER,
    "rata_rata" DECIMAL(10,4),
    "persen_capaian" DECIMAL(7,2),
    "tercapai" BOOLEAN,

    CONSTRAINT "rekap_cpmk_mk_pkey" PRIMARY KEY ("portofolio_mk_id","cpmk_id")
);

-- CreateTable
CREATE TABLE "cqi_mk" (
    "id" SERIAL NOT NULL,
    "portofolio_mk_id" INTEGER NOT NULL,
    "cpmk_id" INTEGER,
    "masalah" TEXT NOT NULL,
    "rencana_perbaikan" TEXT NOT NULL,
    "penanggung_jawab" VARCHAR(150) NOT NULL,
    "jadwal_implementasi" VARCHAR(100) NOT NULL,
    "status" "status_cqi" NOT NULL DEFAULT 'DIRENCANAKAN',
    "catatan_tindak_lanjut" TEXT,
    "cqi_asal_id" INTEGER,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cqi_mk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portofolio_prodi" (
    "id" SERIAL NOT NULL,
    "prodi_id" INTEGER NOT NULL,
    "kurikulum_id" INTEGER NOT NULL,
    "angkatan" SMALLINT NOT NULL,
    "periode_akademik_id" INTEGER NOT NULL,
    "status" "status_portofolio_prodi" NOT NULL DEFAULT 'DRAF',
    "penyebab_utama" TEXT,
    "keterangan_tambahan" TEXT,
    "kesimpulan" TEXT,
    "alasan_pengecualian" TEXT,
    "standar_capaian" DECIMAL(5,2),
    "dibuat_oleh" INTEGER,
    "difinalkan_pada" TIMESTAMPTZ,
    "difinalkan_oleh" INTEGER,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portofolio_prodi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekap_cpl_detail" (
    "id" SERIAL NOT NULL,
    "portofolio_prodi_id" INTEGER NOT NULL,
    "cpl_id" INTEGER NOT NULL,
    "cpmk_id" INTEGER NOT NULL,
    "mata_kuliah_id" INTEGER NOT NULL,
    "jumlah_mahasiswa" INTEGER,
    "rata_rata" DECIMAL(10,4),
    "bobot_efektif" DECIMAL(10,4),
    "skor" DECIMAL(10,4),
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rekap_cpl_detail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rekap_cpl" (
    "portofolio_prodi_id" INTEGER NOT NULL,
    "cpl_id" INTEGER NOT NULL,
    "total_skor" DECIMAL(10,4),
    "total_maks" DECIMAL(10,4),
    "persen" DECIMAL(7,2),
    "tercapai" BOOLEAN,

    CONSTRAINT "rekap_cpl_pkey" PRIMARY KEY ("portofolio_prodi_id","cpl_id")
);

-- CreateTable
CREATE TABLE "cqi_prodi" (
    "id" SERIAL NOT NULL,
    "portofolio_prodi_id" INTEGER NOT NULL,
    "cpl_id" INTEGER NOT NULL,
    "masalah_utama" TEXT NOT NULL,
    "rencana_tindakan" TEXT NOT NULL,
    "penanggung_jawab" VARCHAR(150) NOT NULL,
    "waktu_pelaksanaan" VARCHAR(100) NOT NULL,
    "status" "status_cqi" NOT NULL DEFAULT 'DIRENCANAKAN',
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cqi_prodi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ref_jenis_dokumen" (
    "id" SERIAL NOT NULL,
    "kode" VARCHAR(30) NOT NULL,
    "nama" VARCHAR(150) NOT NULL,
    "level" "level_dokumen" NOT NULL,
    "wajib" BOOLEAN NOT NULL DEFAULT false,
    "dibangkitkan_sistem" BOOLEAN NOT NULL DEFAULT false,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ref_jenis_dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumen" (
    "id" SERIAL NOT NULL,
    "jenis_dokumen_id" INTEGER NOT NULL,
    "portofolio_mk_id" INTEGER,
    "portofolio_prodi_id" INTEGER,
    "kelas_id" INTEGER,
    "nama_berkas" VARCHAR(255) NOT NULL,
    "kunci_penyimpanan" VARCHAR(500) NOT NULL,
    "tipe_mime" VARCHAR(100) NOT NULL,
    "ukuran_bita" INTEGER NOT NULL,
    "diunggah_oleh" INTEGER NOT NULL,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dokumen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catatan_tinjauan" (
    "id" SERIAL NOT NULL,
    "portofolio_mk_id" INTEGER,
    "portofolio_prodi_id" INTEGER,
    "pengguna_id" INTEGER NOT NULL,
    "isi" TEXT NOT NULL,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "catatan_tinjauan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id" SERIAL NOT NULL,
    "pengguna_id" INTEGER NOT NULL,
    "judul" VARCHAR(150) NOT NULL,
    "isi" TEXT,
    "tautan" VARCHAR(255),
    "dibaca_pada" TIMESTAMPTZ,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_audit" (
    "id" BIGSERIAL NOT NULL,
    "pengguna_id" INTEGER,
    "peran_aktif" VARCHAR(80),
    "aksi" "aksi_audit" NOT NULL,
    "nama_tabel" VARCHAR(60) NOT NULL,
    "id_rekaman" INTEGER NOT NULL,
    "data_sebelum" JSONB,
    "data_sesudah" JSONB,
    "alasan" TEXT,
    "alamat_ip" INET,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesi" (
    "id" SERIAL NOT NULL,
    "kedaluwarsa_pada" TIMESTAMPTZ NOT NULL,
    "token" TEXT NOT NULL,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "alamat_ip" TEXT,
    "agen_pengguna" TEXT,
    "pengguna_id" INTEGER NOT NULL,

    CONSTRAINT "sesi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "akun_auth" (
    "id" SERIAL NOT NULL,
    "id_akun" TEXT NOT NULL,
    "id_penyedia" TEXT NOT NULL,
    "pengguna_id" INTEGER NOT NULL,
    "token_akses" TEXT,
    "token_penyegaran" TEXT,
    "token_id" TEXT,
    "token_akses_kedaluwarsa_pada" TIMESTAMPTZ,
    "token_penyegaran_kedaluwarsa_pada" TIMESTAMPTZ,
    "cakupan" TEXT,
    "hash_kata_sandi" TEXT,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "akun_auth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifikasi" (
    "id" SERIAL NOT NULL,
    "pengenal" TEXT NOT NULL,
    "nilai" TEXT NOT NULL,
    "kedaluwarsa_pada" TIMESTAMPTZ NOT NULL,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubah_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fakultas_kode_key" ON "fakultas"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "prodi_kode_key" ON "prodi"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "periode_akademik_tahun_ajaran_semester_key" ON "periode_akademik"("tahun_ajaran", "semester");

-- CreateIndex
CREATE UNIQUE INDEX "periode_akademik_satu_aktif_key" ON "periode_akademik"("aktif") WHERE ("aktif" = true);

-- CreateIndex
CREATE UNIQUE INDEX "pengguna_surel_key" ON "pengguna"("surel");

-- CreateIndex
CREATE UNIQUE INDEX "dosen_pengguna_id_key" ON "dosen"("pengguna_id");

-- CreateIndex
CREATE UNIQUE INDEX "dosen_nip_key" ON "dosen"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_nim_key" ON "mahasiswa"("nim");

-- CreateIndex
CREATE INDEX "mahasiswa_kurikulum_id_angkatan_idx" ON "mahasiswa"("kurikulum_id", "angkatan");

-- CreateIndex
CREATE UNIQUE INDEX "penugasan_kaprodi_satu_aktif_key" ON "penugasan_kaprodi"("prodi_id") WHERE (tanggal_selesai IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "mata_kuliah_kurikulum_id_kode_key" ON "mata_kuliah"("kurikulum_id", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "kelas_mata_kuliah_id_periode_akademik_id_kode_kelas_key" ON "kelas"("mata_kuliah_id", "periode_akademik_id", "kode_kelas");

-- CreateIndex
CREATE UNIQUE INDEX "kelas_mahasiswa_kelas_id_mahasiswa_id_key" ON "kelas_mahasiswa"("kelas_id", "mahasiswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "penugasan_koordinator_mata_kuliah_id_periode_akademik_id_key" ON "penugasan_koordinator"("mata_kuliah_id", "periode_akademik_id");

-- CreateIndex
CREATE UNIQUE INDEX "parameter_penilaian_kurikulum_id_key" ON "parameter_penilaian"("kurikulum_id");

-- CreateIndex
CREATE UNIQUE INDEX "profil_lulusan_kurikulum_id_kode_key" ON "profil_lulusan"("kurikulum_id", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "cpl_kurikulum_id_kode_key" ON "cpl"("kurikulum_id", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "cpmk_mata_kuliah_id_kode_key" ON "cpmk"("mata_kuliah_id", "kode");

-- CreateIndex
CREATE UNIQUE INDEX "ref_metode_pembelajaran_nama_key" ON "ref_metode_pembelajaran"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "ref_teknik_asesmen_nama_key" ON "ref_teknik_asesmen"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "portofolio_mk_mata_kuliah_id_periode_akademik_id_key" ON "portofolio_mk"("mata_kuliah_id", "periode_akademik_id");

-- CreateIndex
CREATE UNIQUE INDEX "nilai_komponen_komponen_penilaian_id_kelas_mahasiswa_id_key" ON "nilai_komponen"("komponen_penilaian_id", "kelas_mahasiswa_id");

-- CreateIndex
CREATE INDEX "nilai_cpmk_mahasiswa_cpmk_id_mahasiswa_id_idx" ON "nilai_cpmk_mahasiswa"("cpmk_id", "mahasiswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "nilai_cpmk_mahasiswa_portofolio_mk_id_cpmk_id_mahasiswa_id_key" ON "nilai_cpmk_mahasiswa"("portofolio_mk_id", "cpmk_id", "mahasiswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "portofolio_prodi_kurikulum_id_angkatan_periode_akademik_id_key" ON "portofolio_prodi"("kurikulum_id", "angkatan", "periode_akademik_id");

-- CreateIndex
CREATE UNIQUE INDEX "rekap_cpl_detail_portofolio_prodi_id_cpl_id_cpmk_id_key" ON "rekap_cpl_detail"("portofolio_prodi_id", "cpl_id", "cpmk_id");

-- CreateIndex
CREATE UNIQUE INDEX "ref_jenis_dokumen_kode_key" ON "ref_jenis_dokumen"("kode");

-- CreateIndex
CREATE INDEX "log_audit_nama_tabel_id_rekaman_idx" ON "log_audit"("nama_tabel", "id_rekaman");

-- CreateIndex
CREATE INDEX "log_audit_pengguna_id_dibuat_pada_idx" ON "log_audit"("pengguna_id", "dibuat_pada");

-- CreateIndex
CREATE UNIQUE INDEX "sesi_token_key" ON "sesi"("token");

-- CreateIndex
CREATE INDEX "sesi_pengguna_id_idx" ON "sesi"("pengguna_id");

-- CreateIndex
CREATE INDEX "akun_auth_pengguna_id_idx" ON "akun_auth"("pengguna_id");

-- CreateIndex
CREATE INDEX "verifikasi_pengenal_idx" ON "verifikasi"("pengenal");

-- AddForeignKey
ALTER TABLE "fakultas" ADD CONSTRAINT "fakultas_perguruan_tinggi_id_fkey" FOREIGN KEY ("perguruan_tinggi_id") REFERENCES "perguruan_tinggi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prodi" ADD CONSTRAINT "prodi_fakultas_id_fkey" FOREIGN KEY ("fakultas_id") REFERENCES "fakultas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengguna_peran" ADD CONSTRAINT "pengguna_peran_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengguna_peran" ADD CONSTRAINT "pengguna_peran_fakultas_id_fkey" FOREIGN KEY ("fakultas_id") REFERENCES "fakultas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosen" ADD CONSTRAINT "dosen_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosen" ADD CONSTRAINT "dosen_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa" ADD CONSTRAINT "mahasiswa_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa" ADD CONSTRAINT "mahasiswa_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_kaprodi" ADD CONSTRAINT "penugasan_kaprodi_dosen_id_fkey" FOREIGN KEY ("dosen_id") REFERENCES "dosen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_kaprodi" ADD CONSTRAINT "penugasan_kaprodi_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mata_kuliah" ADD CONSTRAINT "mata_kuliah_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_periode_akademik_id_fkey" FOREIGN KEY ("periode_akademik_id") REFERENCES "periode_akademik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_diverifikasi_oleh_fkey" FOREIGN KEY ("diverifikasi_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_dosen" ADD CONSTRAINT "kelas_dosen_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_dosen" ADD CONSTRAINT "kelas_dosen_dosen_id_fkey" FOREIGN KEY ("dosen_id") REFERENCES "dosen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_mahasiswa" ADD CONSTRAINT "kelas_mahasiswa_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_mahasiswa" ADD CONSTRAINT "kelas_mahasiswa_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_koordinator" ADD CONSTRAINT "penugasan_koordinator_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_koordinator" ADD CONSTRAINT "penugasan_koordinator_periode_akademik_id_fkey" FOREIGN KEY ("periode_akademik_id") REFERENCES "periode_akademik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penugasan_koordinator" ADD CONSTRAINT "penugasan_koordinator_dosen_id_fkey" FOREIGN KEY ("dosen_id") REFERENCES "dosen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kurikulum" ADD CONSTRAINT "kurikulum_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parameter_penilaian" ADD CONSTRAINT "parameter_penilaian_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profil_lulusan" ADD CONSTRAINT "profil_lulusan_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpl" ADD CONSTRAINT "cpl_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpl_profil_lulusan" ADD CONSTRAINT "cpl_profil_lulusan_cpl_id_fkey" FOREIGN KEY ("cpl_id") REFERENCES "cpl"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpl_profil_lulusan" ADD CONSTRAINT "cpl_profil_lulusan_profil_lulusan_id_fkey" FOREIGN KEY ("profil_lulusan_id") REFERENCES "profil_lulusan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk" ADD CONSTRAINT "cpmk_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_cpl" ADD CONSTRAINT "cpmk_cpl_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_cpl" ADD CONSTRAINT "cpmk_cpl_cpl_id_fkey" FOREIGN KEY ("cpl_id") REFERENCES "cpl"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_cpl" ADD CONSTRAINT "cpmk_cpl_diusulkan_oleh_fkey" FOREIGN KEY ("diusulkan_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_cpl" ADD CONSTRAINT "cpmk_cpl_divalidasi_oleh_fkey" FOREIGN KEY ("divalidasi_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_metode_pembelajaran" ADD CONSTRAINT "cpmk_metode_pembelajaran_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cpmk_metode_pembelajaran" ADD CONSTRAINT "cpmk_metode_pembelajaran_metode_pembelajaran_id_fkey" FOREIGN KEY ("metode_pembelajaran_id") REFERENCES "ref_metode_pembelajaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_mk" ADD CONSTRAINT "portofolio_mk_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_mk" ADD CONSTRAINT "portofolio_mk_periode_akademik_id_fkey" FOREIGN KEY ("periode_akademik_id") REFERENCES "periode_akademik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_mk" ADD CONSTRAINT "portofolio_mk_dikunci_oleh_fkey" FOREIGN KEY ("dikunci_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "komponen_penilaian" ADD CONSTRAINT "komponen_penilaian_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "komponen_penilaian" ADD CONSTRAINT "komponen_penilaian_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "komponen_penilaian" ADD CONSTRAINT "komponen_penilaian_teknik_asesmen_id_fkey" FOREIGN KEY ("teknik_asesmen_id") REFERENCES "ref_teknik_asesmen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_komponen" ADD CONSTRAINT "nilai_komponen_komponen_penilaian_id_fkey" FOREIGN KEY ("komponen_penilaian_id") REFERENCES "komponen_penilaian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_komponen" ADD CONSTRAINT "nilai_komponen_kelas_mahasiswa_id_fkey" FOREIGN KEY ("kelas_mahasiswa_id") REFERENCES "kelas_mahasiswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_komponen" ADD CONSTRAINT "nilai_komponen_diinput_oleh_fkey" FOREIGN KEY ("diinput_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_cpmk_mahasiswa" ADD CONSTRAINT "nilai_cpmk_mahasiswa_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_cpmk_mahasiswa" ADD CONSTRAINT "nilai_cpmk_mahasiswa_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_cpmk_mahasiswa" ADD CONSTRAINT "nilai_cpmk_mahasiswa_kelas_mahasiswa_id_fkey" FOREIGN KEY ("kelas_mahasiswa_id") REFERENCES "kelas_mahasiswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_cpmk_mahasiswa" ADD CONSTRAINT "nilai_cpmk_mahasiswa_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpmk_mk" ADD CONSTRAINT "rekap_cpmk_mk_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpmk_mk" ADD CONSTRAINT "rekap_cpmk_mk_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cqi_mk" ADD CONSTRAINT "cqi_mk_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cqi_mk" ADD CONSTRAINT "cqi_mk_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cqi_mk" ADD CONSTRAINT "cqi_mk_cqi_asal_id_fkey" FOREIGN KEY ("cqi_asal_id") REFERENCES "cqi_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_prodi" ADD CONSTRAINT "portofolio_prodi_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_prodi" ADD CONSTRAINT "portofolio_prodi_kurikulum_id_fkey" FOREIGN KEY ("kurikulum_id") REFERENCES "kurikulum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_prodi" ADD CONSTRAINT "portofolio_prodi_periode_akademik_id_fkey" FOREIGN KEY ("periode_akademik_id") REFERENCES "periode_akademik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_prodi" ADD CONSTRAINT "portofolio_prodi_dibuat_oleh_fkey" FOREIGN KEY ("dibuat_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portofolio_prodi" ADD CONSTRAINT "portofolio_prodi_difinalkan_oleh_fkey" FOREIGN KEY ("difinalkan_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl_detail" ADD CONSTRAINT "rekap_cpl_detail_portofolio_prodi_id_fkey" FOREIGN KEY ("portofolio_prodi_id") REFERENCES "portofolio_prodi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl_detail" ADD CONSTRAINT "rekap_cpl_detail_cpl_id_fkey" FOREIGN KEY ("cpl_id") REFERENCES "cpl"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl_detail" ADD CONSTRAINT "rekap_cpl_detail_cpmk_id_fkey" FOREIGN KEY ("cpmk_id") REFERENCES "cpmk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl_detail" ADD CONSTRAINT "rekap_cpl_detail_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl" ADD CONSTRAINT "rekap_cpl_portofolio_prodi_id_fkey" FOREIGN KEY ("portofolio_prodi_id") REFERENCES "portofolio_prodi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rekap_cpl" ADD CONSTRAINT "rekap_cpl_cpl_id_fkey" FOREIGN KEY ("cpl_id") REFERENCES "cpl"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cqi_prodi" ADD CONSTRAINT "cqi_prodi_portofolio_prodi_id_fkey" FOREIGN KEY ("portofolio_prodi_id") REFERENCES "portofolio_prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cqi_prodi" ADD CONSTRAINT "cqi_prodi_cpl_id_fkey" FOREIGN KEY ("cpl_id") REFERENCES "cpl"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_jenis_dokumen_id_fkey" FOREIGN KEY ("jenis_dokumen_id") REFERENCES "ref_jenis_dokumen"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_portofolio_prodi_id_fkey" FOREIGN KEY ("portofolio_prodi_id") REFERENCES "portofolio_prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen" ADD CONSTRAINT "dokumen_diunggah_oleh_fkey" FOREIGN KEY ("diunggah_oleh") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catatan_tinjauan" ADD CONSTRAINT "catatan_tinjauan_portofolio_mk_id_fkey" FOREIGN KEY ("portofolio_mk_id") REFERENCES "portofolio_mk"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catatan_tinjauan" ADD CONSTRAINT "catatan_tinjauan_portofolio_prodi_id_fkey" FOREIGN KEY ("portofolio_prodi_id") REFERENCES "portofolio_prodi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catatan_tinjauan" ADD CONSTRAINT "catatan_tinjauan_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_audit" ADD CONSTRAINT "log_audit_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "akun_auth" ADD CONSTRAINT "akun_auth_pengguna_id_fkey" FOREIGN KEY ("pengguna_id") REFERENCES "pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =====================================================================================
-- SQL manual (SDD 4.1 "Constraint khusus"): CHECK dan pemicu yang tidak dapat
-- dinyatakan di schema.prisma. Indeks unik parsial sudah dibuat di atas dari skema
-- (preview feature `partialIndexes`).
-- =====================================================================================

-- 5.4 periode_akademik
ALTER TABLE "periode_akademik"
  ADD CONSTRAINT "periode_akademik_tanggal_check" CHECK ("tanggal_selesai" >= "tanggal_mulai"),
  ADD CONSTRAINT "periode_akademik_tahun_ajaran_check" CHECK ("tahun_ajaran" ~ '^[0-9]{4}/[0-9]{4}$');

-- 5.5 pengguna: surel disimpan dalam huruf kecil
ALTER TABLE "pengguna"
  ADD CONSTRAINT "pengguna_surel_huruf_kecil_check" CHECK ("surel" = lower("surel"));

-- 5.10 mata_kuliah
ALTER TABLE "mata_kuliah"
  ADD CONSTRAINT "mata_kuliah_sks_check" CHECK ("sks" BETWEEN 1 AND 24),
  ADD CONSTRAINT "mata_kuliah_semester_ke_check" CHECK ("semester_ke" BETWEEN 1 AND 14);

-- 5.11 kelas: catatan pengembalian wajib saat DIKEMBALIKAN (KF-PMK-18)
ALTER TABLE "kelas"
  ADD CONSTRAINT "kelas_catatan_pengembalian_check"
  CHECK ("status_nilai" <> 'DIKEMBALIKAN' OR length(btrim(coalesce("catatan_pengembalian", ''))) > 0);

-- 6.2 parameter_penilaian: rentang S dan T (SRS 2.5)
ALTER TABLE "parameter_penilaian"
  ADD CONSTRAINT "parameter_penilaian_standar_capaian_check" CHECK ("standar_capaian" BETWEEN 0 AND 100),
  ADD CONSTRAINT "parameter_penilaian_batas_nilai_cpmk_check" CHECK ("batas_nilai_cpmk" BETWEEN 0 AND 100);

-- 6.6 cpmk: 0 < bobot <= 100 (jumlah per mata kuliah = 100 diperiksa di modul kurikulum)
ALTER TABLE "cpmk"
  ADD CONSTRAINT "cpmk_bobot_check" CHECK ("bobot" > 0 AND "bobot" <= 100);

-- 6.7 cpmk_cpl: porsi 1–100 (SRS AB-10) dan catatan wajib bila DITOLAK (KF-OBE-07)
ALTER TABLE "cpmk_cpl"
  ADD CONSTRAINT "cpmk_cpl_porsi_check" CHECK ("porsi" BETWEEN 1 AND 100),
  ADD CONSTRAINT "cpmk_cpl_catatan_penolakan_check"
  CHECK ("status" <> 'DITOLAK' OR length(btrim(coalesce("catatan", ''))) > 0);

-- 6.7 cpmk_cpl: CPMK dan CPL harus berasal dari kurikulum yang sama
CREATE FUNCTION "cpmk_cpl_cek_kurikulum"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  kurikulum_cpmk integer;
  kurikulum_cpl integer;
BEGIN
  SELECT mk."kurikulum_id" INTO kurikulum_cpmk
  FROM "cpmk" c
  JOIN "mata_kuliah" mk ON mk."id" = c."mata_kuliah_id"
  WHERE c."id" = NEW."cpmk_id";

  SELECT "kurikulum_id" INTO kurikulum_cpl FROM "cpl" WHERE "id" = NEW."cpl_id";

  IF kurikulum_cpmk IS DISTINCT FROM kurikulum_cpl THEN
    RAISE EXCEPTION
      'CPMK dan CPL harus berasal dari kurikulum yang sama (kurikulum CPMK: %, kurikulum CPL: %).',
      kurikulum_cpmk, kurikulum_cpl
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "cpmk_cpl_cek_kurikulum"
BEFORE INSERT OR UPDATE OF "cpmk_id", "cpl_id" ON "cpmk_cpl"
FOR EACH ROW EXECUTE FUNCTION "cpmk_cpl_cek_kurikulum"();

-- 7.3 nilai_komponen: nilai 0–100 (KF-PMK-07)
ALTER TABLE "nilai_komponen"
  ADD CONSTRAINT "nilai_komponen_nilai_check" CHECK ("nilai" BETWEEN 0 AND 100);

-- 7.12 dokumen: tepat satu pemilik portofolio; ukuran maksimal 20 MB = 20 × 1024 × 1024 bita (SRS 2.4)
ALTER TABLE "dokumen"
  ADD CONSTRAINT "dokumen_satu_portofolio_check"
  CHECK (num_nonnulls("portofolio_mk_id", "portofolio_prodi_id") = 1),
  ADD CONSTRAINT "dokumen_ukuran_bita_check" CHECK ("ukuran_bita" BETWEEN 0 AND 20971520);

-- 7.13 catatan_tinjauan: tepat satu pemilik portofolio
ALTER TABLE "catatan_tinjauan"
  ADD CONSTRAINT "catatan_tinjauan_satu_portofolio_check"
  CHECK (num_nonnulls("portofolio_mk_id", "portofolio_prodi_id") = 1);

-- 7.15 log_audit: alasan wajib untuk KEMBALIKAN dan BUKA_KUNCI
ALTER TABLE "log_audit"
  ADD CONSTRAINT "log_audit_alasan_check"
  CHECK ("aksi" NOT IN ('KEMBALIKAN', 'BUKA_KUNCI') OR length(btrim(coalesce("alasan", ''))) > 0);

-- 7.15 log_audit hanya dapat ditambah (KF-PDK-02). Aplikasi terhubung ke Neon dengan peran pemilik
-- basis data, sehingga pencabutan hak tidak berlaku; larangan ditegakkan dengan pemicu.
CREATE FUNCTION "log_audit_tolak_perubahan"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'log_audit hanya dapat ditambah; operasi % tidak diizinkan (KF-PDK-02).', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "log_audit_tolak_ubah_hapus"
BEFORE UPDATE OR DELETE ON "log_audit"
FOR EACH ROW EXECUTE FUNCTION "log_audit_tolak_perubahan"();

CREATE TRIGGER "log_audit_tolak_truncate"
BEFORE TRUNCATE ON "log_audit"
FOR EACH STATEMENT EXECUTE FUNCTION "log_audit_tolak_perubahan"();
