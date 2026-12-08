# Progres Pengerjaan — Sistem Informasi Portofolio Capaian Pembelajaran

Diperbarui: 7 Desember 2026 · Acuan: SRS v1.2, PRD, SDD v1.62

Berkas ini mencatat status setiap kebutuhan SRS, tahap PRD, celah yang tersisa, dan catatan terbuka. Perbarui
berkas ini di akhir setiap langkah pengerjaan bersama riwayat SDD. Rincian rancangan setiap fitur ada di riwayat
SDD bagian 1.3 (kolom "SDD" di bawah merujuk versi riwayat itu).

Keterangan status: **Selesai** = sudah dikerjakan dan diuji; **Sebagian** = dikerjakan dengan catatan;
**Belum** = belum dikerjakan; **Belum diukur** = kode ada tetapi target KNF belum dibuktikan; **Operasional** =
dipenuhi lewat hosting, proses, atau kebijakan, bukan kode aplikasi.

## 1. Ringkasan

| Tahap PRD | Cakupan | Status |
| --- | --- | --- |
| Langkah 0–2 | Setup, skema + migrasi + seed, modul perhitungan + tes | Selesai |
| Tahap 1 — Fondasi | F-01, F-03 s.d. F-07, F-22 | Selesai |
| Tahap 2 — Portofolio Mata Kuliah | F-08 s.d. F-11, F-15, F-16 | Selesai |
| Tahap 3 — Portofolio Program Studi | F-12 s.d. F-14, F-17, F-18, F-20, F-21, F-23 | Selesai |
| Fitur Opsional | F-02 (SSO), F-19 (perbandingan antarangkatan) | Belum (F-19 sebagian tercakup dasbor Kaprodi) |

Kebutuhan fungsional: seluruh KF-* berprioritas Wajib dan Sebaiknya selesai. Yang tersisa adalah dua kebutuhan
Opsional dan pembuktian sebagian kebutuhan nonfungsional (bagian 4).

Pemeriksaan terakhir (7 Desember 2026): `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (57 berkas, 385 tes),
dan `npx next build` lulus.

## 2. Kebutuhan Fungsional

### KF-AUT — Autentikasi dan akses

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-AUT-01 | Selesai | 1.6, 1.10, 1.60 | Masuk dengan kode (kode dosen, ADMIN, PMUTU) dan kata sandi |
| KF-AUT-02 | Selesai | 1.6 | Kunci 15 menit setelah 5 kali gagal |
| KF-AUT-03 | Selesai | 1.6, 1.60 | Admin menetapkan kata sandi awal dan mengatur ulang kata sandi dosen |
| KF-AUT-04, 05 | Selesai | 1.7 | Pengalih peran dan menu sesuai peran aktif |
| KF-AUT-06 | Selesai | 1.7 | `wajibPeran` + `wajibLingkup` di setiap Server Action dan Route Handler |
| KF-AUT-07, 08 | Selesai | 1.17 | Penugasan Kaprodi dan Koordinator |
| KF-AUT-09 | Belum | – | Opsional (F-02); SSO butuh layanan pihak ketiga, perlu persetujuan |
| KF-AUT-10 | Selesai | 1.6 | Sesi 120 menit |
| KF-AUT-11 | Selesai | 1.61 | Ubah kata sandi sendiri di `/akun/kata-sandi` (menu akun); sesi lain dicabut |

### KF-DI — Data induk

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-DI-01, 02 | Selesai | 1.8, 1.9, 1.11 s.d. 1.13 | Tambah, ubah, nonaktifkan seluruh data induk |
| KF-DI-03 s.d. 05 | Selesai | 1.15, 1.16 | Impor XLSX/CSV berkunci alami |
| KF-DI-06 | Selesai | 1.8 | Buka dan tutup periode |
| KF-DI-07 | Selesai | 1.14 | Data referensi |
| KF-DI-08 | Selesai | 1.18 | Parameter penilaian (Admin, Kaprodi) |

### KF-OBE — Kurikulum OBE

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-OBE-01 s.d. 03 | Selesai | 1.19 | Profil Lulusan, CPL, sumber turunan |
| KF-OBE-04, 05, 10 | Selesai | 1.20 | CPMK, bobot 100%, perubahan tidak memengaruhi portofolio dikunci |
| KF-OBE-06 | Selesai | 1.21 | Usulan keterkaitan CPMK–CPL dan porsi |
| KF-OBE-07 s.d. 09 | Selesai | 1.22 | Validasi Kaprodi dan matriks |

### KF-PMK — Portofolio Mata Kuliah

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-PMK-01 s.d. 05 | Selesai | 1.24 | Pembuatan otomatis, identitas, CPMK, rencana penilaian |
| KF-PMK-06, 07 | Selesai | 1.25 | Input nilai dan salin-tempel |
| KF-PMK-08 | Selesai | 1.26 | Impor nilai kelas |
| KF-PMK-09, 10 | Selesai | 1.28 | Capaian CPMK per kelas dan gabungan |
| KF-PMK-11 | Selesai | 1.29 | Catatan analisis |
| KF-PMK-12, 13 | Selesai | 1.30 | Rencana CQI |
| KF-PMK-14 | Selesai | 1.48 | CQI periode sebelumnya dan tindak lanjutnya |
| KF-PMK-15 | Selesai | 1.31 | Dokumen pendukung |
| KF-PMK-16 | Selesai | 1.34 | Dokumen bangkitan XLSX |
| KF-PMK-17, 18 | Selesai | 1.27 | Ajukan, verifikasi, kembalikan |
| KF-PMK-19, 20 | Selesai | 1.32 | Penguncian dan salinan beku |

### KF-PPS — Portofolio Program Studi

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-PPS-01 s.d. 04 | Selesai | 1.38 | Pembuatan, identitas, CPL, matriks |
| KF-PPS-05 s.d. 08 | Selesai | 1.39 | Rekapitulasi CPL dan penelusuran |
| KF-PPS-09, 10 | Selesai | 1.40 | Analisis pemenuhan CPL |
| KF-PPS-11, 12 | Selesai | 1.41, 1.52 | Rencana perbaikan; status dan catatan tindak lanjut (juga setelah Final) |
| KF-PPS-13 | Selesai | 1.42 | Kesimpulan umum AB-13 |
| KF-PPS-14 s.d. 16 | Selesai | 1.43 | Lampiran, RPS, dokumen program studi |
| KF-PPS-17, 18 | Selesai | 1.44 | Finalisasi dan alasan pengecualian |
| KF-PPS-19 | Sebagian | 1.47 | Opsional (F-19); dasbor Kaprodi menampilkan capaian CPL per angkatan, belum ada layar perbandingan khusus |

### KF-HIT — Perhitungan

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-HIT-01 | Selesai | 1.25 | Hitung ulang saat nilai, komponen, atau bobot berubah |
| KF-HIT-02 | Selesai | 1.4 | Seluruh perhitungan di server (`src/lib/perhitungan`) |
| KF-HIT-03 | Selesai | 1.32 | Salinan beku saat penguncian |
| KF-HIT-04, 05 | Selesai | 1.44 | Salinan beku saat finalisasi dan pemakaiannya |
| KF-HIT-06 | Selesai | 1.4 | Tampilan dua desimal, presisi penuh di perhitungan |

### KF-LAP — Laporan dan dasbor

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-LAP-01, 03 | Selesai | 1.35 | PDF Portofolio Mata Kuliah, tanda air DRAF |
| KF-LAP-02, 03 | Selesai | 1.46 | PDF Portofolio Program Studi |
| KF-LAP-04, 05 | Selesai | 1.49 | XLSX dan paket ZIP |
| KF-LAP-06 | Selesai | 1.47 | Dasbor Kaprodi |
| KF-LAP-07 | Selesai | 1.36 | Dasbor Dosen dan Koordinator |
| KF-LAP-08 | Selesai | 1.37, 1.53 | Dasbor Admin dan Penjamin Mutu: kelengkapan Portofolio Mata Kuliah dan Program Studi |

### KF-PDK — Pendukung

| Kode | Status | SDD | Catatan |
| --- | --- | --- | --- |
| KF-PDK-01 | Selesai | 1.23, 1.54 | Log audit; alamat IP dicatat untuk semua perubahan sejak 1.54 (entri lama tanpa IP) |
| KF-PDK-02 | Selesai | 1.23 | Pemicu basis data menolak UPDATE, DELETE, TRUNCATE |
| KF-PDK-03 | Selesai | 1.33, 1.45 | Buka kunci dan buka finalisasi oleh Admin |
| KF-PDK-04 | Selesai | 1.50, 1.60 | Notifikasi aplikasi (surel dimatikan); pengingat lewat rute cron (butuh `CRON_SECRET` di produksi) |
| KF-PDK-05 | Selesai | 1.51 | Catatan tinjauan |
| KF-PDK-06, 07 | Selesai | 1.31 | Validasi unggahan, larangan hapus setelah dikunci |

### UI

| Kode | Status | Catatan |
| --- | --- | --- |
| UI-01 s.d. UI-13 | Selesai | Seluruh layar tersedia; UI-02 mencakup lonceng notifikasi (1.50) |

## 3. Uji ujung ke ujung dan yang belum dilakukan di browser

**Kepala halaman (SDD 1.62, 7 Desember 2026).** Kepala halaman hanya memuat aksi halaman, lonceng, dan profil;
peran aktif dan periode Beranda dipilih dari menu profil; periode akademik aktif tampil di bilah samping di atas
Keluar. Diperiksa di browser sebagai MDS (Kaprodi dan Dosen Pengampu): menu memuat kedua peran dan dua periode,
dan memilih 2025/2026 Genap memuat ulang dasbor dengan `?periode=1`.

**Masuk dengan kode (SDD 1.60, 7 Desember 2026).** Halaman masuk hanya meminta kode dan kata sandi; dosen
memakai kode dosennya, Admin `ADMIN`, Penjamin Mutu `PMUTU`. Lupa kata sandi dan surel notifikasi dihapus; Admin
mengisi kata sandi awal dan mengatur ulang kata sandi dari tabel dosen. NIP opsional (dikosongkan untuk seluruh
dosen seed); impor dosen pengampu memakai kolom `kode_dosen`.

**Seed dosen asli (SDD 1.59, 7 Desember 2026).** Basis data pengembangan dikosongkan dengan
`prisma migrate reset` (atas izin pemilik produk), lalu diisi ulang dengan `npx prisma db seed` dan
`npm run demo:skenario`. Hasil: 4 prodi, 137 dosen (RPL 24, IF 83, TI 16, DS 14), 4 Kaprodi aktif (JTI, MDS,
END, SFY), Portofolio Mata Kuliah IF1101/IF1201/IF2301 Dikunci, dan Portofolio Program Studi IF-2024 Final.
Koordinator contoh kini ADF, DRI, dan DWM; Kaprodi S1-IF adalah MDS. Nama Ratna, Budi, Sari, dan Agus pada
catatan uji di bawah merujuk data contoh lama yang sudah dihapus, termasuk id portofolio dan catatan tinjauan.
Skenario demo sempat gagal sekali karena transaksi interaktif melewati batas 5 detik saat Neon lambat; percobaan
berikutnya lulus.

**Skenario demo (SDD 1.56).** `npm run demo:skenario` dijalankan pada 7 Desember 2026 terhadap basis data
pengembangan. Hasil: 108 nilai komponen; 4 kelas Diverifikasi; Portofolio Mata Kuliah IF1101, IF1201, dan IF2301
Dikunci (1, 1, dan 3 CPMK tidak tercapai beserta CQI-nya); Portofolio Program Studi IF-2024 Angkatan 2024 (id 18)
Final dengan CPL-01 68,82% dan CPL-02 60,9% (keduanya belum tercapai), 2 rencana perbaikan, dan kesimpulan AB-13.
Diperiksa di browser sebagai Admin: bagian 1–6 Portofolio Mata Kuliah, bagian 1–8 dan Catatan Tinjauan Portofolio
Program Studi, serta unduhan PDF, XLSX, dan ZIP keduanya (isi PDF dibaca per bagian). Data ini dibiarkan sebagai
data demo.

Catatan: server dev yang berjalan sejak sebelum migrasi SDD 1.52 masih memegang Prisma Client lama di
`globalThis`, sehingga bagian 6 Portofolio Program Studi sempat gagal (`Unknown field catatanTindakLanjut`).
Setelah server dev dimulai ulang, bagian 6 dan dasbor beranda (Portofolio Mata Kuliah 3/3 Dikunci, Portofolio
Program Studi 1/1 Final) tampil benar. Mulai ulang server dev setiap kali menjalankan `prisma migrate dev`.

**Uji alur lewat antarmuka (7 Desember 2026).** Dijalankan dengan tombol dan formulir di browser:

1. Admin membuka kunci Portofolio Mata Kuliah IF1201 dengan alasan; kelas kembali Diajukan dan dokumen
   bangkitan dihapus.
2. Sari Puspitasari sebagai Koordinator mengembalikan kelas IF-48-01 dengan catatan, lalu menulis catatan tinjauan.
3. Sebagai Dosen Pengampu (ganti peran), catatan pengembalian tampil; satu nilai UAS diubah dan kelas diajukan
   ulang.
4. Sebagai Koordinator, kelas diverifikasi dan portofolio dikunci ulang (dokumen bangkitan dibuat lagi).
5. Admin membuka finalisasi Portofolio Program Studi 18; rekap Draf langsung memakai nilai baru (CPL-01 68,82% →
   68,92%).
6. Ratna Wulandari (masuk dengan kode dosen RWL) memfinalkan ulang, memperbarui tindak lanjut CPL-01 menjadi
   Berjalan beserta catatan pada portofolio Final, dan menulis catatan tinjauan di Portofolio Program Studi dan
   Portofolio Mata Kuliah IF1201.
7. Notifikasi kunci diterima Kaprodi; membuka notifikasi menandainya dibaca. Log audit mencatat setiap langkah
   dengan peran aktif, alamat IP, dan alasan.

Temuan: label objek log audit yang belum lengkap sudah diperbaiki (SDD 1.57).

**Uji notifikasi lintas pengguna (7 Desember 2026).** Portofolio Mata Kuliah IF2301 dibuka kuncinya oleh Admin.
Agus Prasetyo (Koordinator) mengembalikan kelas IF-48-02; Ratna Wulandari (pengampu) menerima notifikasi
"dikembalikan", membukanya ke halaman nilai kelas, berganti ke peran Dosen Pengampu, lalu mengajukan ulang. Agus
menerima notifikasi "diajukan", memverifikasi kedua kelas, dan mengunci kembali; notifikasi kunci diterima Kaprodi
(satu notifikasi untuk Ratna yang juga pengampu) dan tidak dikirim ke pelaku. Membuka notifikasi menandainya
dibaca dan mengarahkan ke tautannya. Log audit mencatat peran aktif setiap aksi (AJUKAN oleh `DOSEN`, KEMBALIKAN,
VERIFIKASI, dan KUNCI oleh `KOORDINATOR`). Portofolio Program Studi 18 tidak berubah karena sudah Final.

Belum diuji di browser:

- Catatan tinjauan dan dasbor sebagai Penjamin Mutu setelah data demo (catatan tinjauan sudah diuji sebelumnya).

## 4. Kebutuhan Nonfungsional

| Kode | Status | Catatan |
| --- | --- | --- |
| KNF-01 s.d. 04 | Belum diukur | Perlu uji beban dan data sintetis (500 mahasiswa × 60 MK), sebaiknya di cabang Neon terpisah |
| KNF-05 | Selesai | Argon2id; minimal 8 karakter berisi huruf dan angka |
| KNF-06 | Operasional | HTTPS dari hosting |
| KNF-07 | Sebagian | Validasi Zod, kueri berparameter, CSRF Server Action bawaan Next.js; pemindaian dan uji penetrasi belum |
| KNF-08 | Selesai | Pemeriksaan peran dan lingkup di setiap titik akhir; uji otorisasi menyeluruh per peran belum dijalankan |
| KNF-09 | Selesai | Tes perhitungan AB-01 s.d. AB-13, termasuk CPL-02 = 70% dan nilai akhir 75,2 |
| KNF-10 | Selesai | Salinan beku dan PDF tersimpan saat dikunci atau difinalkan |
| KNF-11, 12 | Operasional | Ketersediaan dan cadangan harian Neon (SDD 11.4) |
| KNF-13 | Belum diukur | Uji kegunaan dengan 5 dosen |
| KNF-14 | Selesai | Teks antarmuka bahasa Indonesia baku |
| KNF-15 | Sebagian | Tata letak responsif; uji lintas peramban belum |
| KNF-16 | Selesai | `npm run test:cakupan`: cakupan `src/lib/perhitungan` 100% pernyataan, cabang, fungsi, dan baris; perintah gagal bila cakupan turun di bawah 90% (SDD 1.55) |
| KNF-17 | Operasional | Log hanya dapat ditambah; kebijakan retensi 5 tahun di hosting |

## 5. Catatan Terbuka

- **Pembulatan salinan beku:** selesai (SDD 1.58). Rekap Draf dibulatkan ke presisi kolom salinan beku (4 desimal);
  rekap terkini Portofolio Program Studi 18 kini identik dengan salinan bekunya untuk setiap baris.
- **Variabel lingkungan:** tabel variabel di AGENTS.md belum memuat `CRON_SECRET`. Variabel ini sudah ada di
  `src/lib/env.ts` dan `.env.example`.
- **Dependensi:** `npm audit` melaporkan 10 kerentanan (7 sedang, 3 tinggi) yang belum diperiksa. Prisma menawarkan pembaruan mayor
  7.10.1 → 8; jangan diperbarui tanpa keputusan.
- **Log audit:** entri sebelum SDD 1.54 dan entri dari penjadwal tidak memiliki alamat IP. Di produksi,
  `x-forwarded-for` harus diisi ulang oleh platform hosting.
- **Kinerja dasbor:** dasbor Admin menghitung rekap CPL setiap Portofolio Program Studi Draf saat dibuka; perlu
  diukur bila jumlahnya besar.
- **Data dosen:** ejaan nama perlu dikonfirmasi: SSD "Siti Sa'Adah", NFD "S.Kom PGDip.".
- **Kata sandi:** kata sandi Admin dan Penjamin Mutu yang lupa belum dapat diatur ulang dari aplikasi (hanya lewat
  seed); keduanya dapat mengubah kata sandinya sendiri selama masih ingat. Modul SMTP masih ada tetapi tidak dipanggil.
- **Batas waktu transaksi:** transaksi interaktif memakai batas bawaan Prisma 5 detik; saat Neon lambat,
  penguncian bisa gagal. Perlu diukur bersama KNF-01 s.d. 04.
- **Pertanyaan terbuka PRD bagian 12** masih memakai nilai bawaan SRS 2.5 dan menunggu konfirmasi program studi.

## 6. Langkah Berikutnya

1. KNF-01 s.d. 04: skrip uji kinerja dengan data sintetis di cabang Neon terpisah.
2. Fitur Opsional: F-19 (layar perbandingan antarangkatan) dan F-02 (SSO, perlu persetujuan layanan pihak ketiga).
