# SDD — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University

Versi 1.66 · 10 Desember 2026 · Penyusun: Muhammad Rizqie Sufiawan

## 1. Pendahuluan

### 1.1 Tujuan

Dokumen ini menjelaskan rancangan perangkat lunak Sistem Informasi Portofolio Capaian Pembelajaran (selanjutnya disebut "Sistem") untuk memenuhi kebutuhan pada SRS versi 1.0. Rancangan mencakup arsitektur, modul, basis data, perhitungan, otorisasi, antarmuka server, keamanan, dan penyebaran.

### 1.2 Referensi

1. PRD — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University, versi 1.0.
2. SRS — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University, versi 1.0.
3. IEEE 1016-2009 tentang deskripsi rancangan perangkat lunak, sebagai acuan struktur dokumen.

### 1.3 Riwayat Revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 1.0 | 5 Desember 2026 | Draf awal (NestJS + Next.js terpisah) |
| 1.1 | 5 Desember 2026 | Diubah menjadi monolit Next.js; Neon PostgreSQL dan Neon Object Storage; Better Auth; tanpa Redis dan antrean |
| 1.2 | 5 Desember 2026 | Porsi keterkaitan CPMK–CPL dirujuk ke SRS AB-10 (rentang 1–100, diusulkan Koordinator, divalidasi Kaprodi, jumlah tidak dibatasi); presisi `bobot_efektif` dan `total_maks` dinaikkan menjadi numeric(10,4); kasus uji bobot efektif |
| 1.3 | 5 Desember 2026 | Langkah 1 implementasi: kolom waktu hanya pada tabel ber-PK `id`; indeks unik parsial dinyatakan di `schema.prisma` (preview feature `partialIndexes`); larangan ubah `log_audit` memakai pemicu (termasuk TRUNCATE); pemetaan kolom Better Auth (7.16); data contoh (4.4) |
| 1.4 | 5 Desember 2026 | Langkah 2 implementasi: antarmuka fungsi perhitungan 8.1 dilengkapi (nilai kosong untuk keadaan tak terdefinisi, fungsi pemeriksaan bobot AB-01, penggabungan rata-rata, skor per kontributor, konversi dan pembulatan) |
| 1.5 | 5 Desember 2026 | Tahap 1, fondasi antarmuka: design system diadaptasi dari App-SoC dan kerangka tata letak (3.3) |
| 1.6 | 5 Desember 2026 | Tahap 1, autentikasi: rute `/atur-ulang-sandi` (3.2); ketentuan konfigurasi Better Auth dirinci (7.16): parameter Argon2id, perpanjangan sesi lewat klien, penguncian melalui *hook*, titik akhir yang dimatikan, pembatas laju, surel pengembangan; akun masuk pada data contoh (4.4) |
| 1.7 | 5 Desember 2026 | Tahap 1, pengalih peran: peran Dosen pengampu berlingkup satu periode; ketentuan masa berlaku penugasan; bentuk kunci cookie, pemeriksaan lingkup per jenis objek, dan pola pemakaian `cekPeran`/`wajibPeran`/`wajibLingkup` (3.3, 9.1, 9.2) |
| 1.8 | 5 Desember 2026 | Tahap 1, data induk bagian 1 (perguruan tinggi, fakultas, program studi, periode): pola tabel, formulir, dan konfirmasi (3.3); subrute data induk (3.2); aturan buka/tutup periode (5.4, keputusan pemilik produk); hak Admin seluruh data dan Admin fakultas (9.2); `GalatLayanan`, `hasilGalat`, `wajibAktor` (9.2, 10.1); nama Server Action (10.2) |
| 1.9 | 5 Desember 2026 | Kolom `aktif` pada `perguruan_tinggi` (5.1, migrasi `perguruan_tinggi_aktif`) agar perguruan tinggi dapat dinonaktifkan (KF-DI-01); aturan keutuhan induk-turunan perguruan tinggi, fakultas, dan program studi (9.2) |
| 1.10 | 5 Desember 2026 | Masuk dengan kode dosen atau surel (SRS KF-AUT-01 v1.1, keputusan pemilik produk): kolom `kode` pada `dosen` (5.7, migrasi `dosen_kode`), ketentuan 7.16 butir 12; kata sandi data contoh untuk pengembangan dikecualikan dari KNF-05 (4.4) |
| 1.11 | 5 Desember 2026 | Tahap 1, data induk bagian 2 (kurikulum dan mata kuliah): subrute (3.2); aturan keutuhan, parameter bawaan saat kurikulum dibuat, dan objek lingkup `kurikulum` (9.2) |
| 1.12 | 5 Desember 2026 | Tahap 1, data induk bagian 3 (dosen dan mahasiswa): subrute (3.2); pembuatan akun dosen dan tautan kata sandi pertama (7.16 butir 1); aturan dosen dan mahasiswa serta objek lingkup `dosen` dan `mahasiswa` (9.2); nama Server Action `kirimTautanKataSandiDosen` (10.2) |
| 1.13 | 5 Desember 2026 | Tahap 1, data induk bagian 4 (kelas, dosen pengampu, peserta): subrute (3.2); aturan hapus kelas, hanya-baca, dan penambahan peserta (9.2); nama Server Action `hapusKelas`, `hapusDosenPengampu`, `aturStatusPeserta` (10.2) |
| 1.14 | 5 Desember 2026 | Tahap 1, data referensi (KF-DI-07): subrute (3.2); aturan metode pembelajaran, teknik asesmen, dan jenis dokumen (9.2); nama Server Action `hapusJenisDokumen` (10.2) |
| 1.15 | 5 Desember 2026 | Tahap 1, impor bagian 1 (mahasiswa dan mata kuliah, KF-DI-03 s.d. 05): kolom `kode` pada `kurikulum` sebagai kunci impor `kode_kurikulum` (6.1, migrasi `kurikulum_kode`, keputusan pemilik produk); kolom opsional templat dan aturan impor (9.2); perilaku `/api/impor/*` (10.3) |
| 1.16 | 5 Desember 2026 | Tahap 1, impor bagian 2 (kelas, dosen pengampu, peserta kelas, KF-DI-03 s.d. 05): kolom opsional `kode_kurikulum` dan aturan impor kelas (9.2) |
| 1.17 | 5 Desember 2026 | Tahap 1, penugasan Kaprodi dan Koordinator (KF-AUT-07, 08, UI-04): aturan penugasan (9.2) dan Server Action `akhiriKoordinator` (10.2) |
| 1.18 | 5 Desember 2026 | Tahap 1, parameter penilaian (KF-DI-08, UI-05): rute `/admin/parameter` juga untuk Kaprodi sesuai SRS UI-05 (3.2), aturan penyimpanan parameter (9.2) |
| 1.19 | 5 Desember 2026 | Tahap 1, Profil Lulusan dan CPL (KF-OBE-01 s.d. 03, UI-06): pemilih kurikulum `?kurikulum=` (3.2), aturan penyimpanan, penonaktifan, dan penghapusan (9.2); sumber turunan disimpan bersama CPL sehingga `aturSumberTurunanCpl` digabung ke `simpanCpl`, ditambah `hapusProfilLulusan`, `nonaktifkanCpl`, `aktifkanCpl`, `hapusCpl` (10.2) |
| 1.20 | 5 Desember 2026 | Tahap 1, CPMK mata kuliah (KF-OBE-04, 05, 10, UI-07): rute `/mata-kuliah` sebagai tautan menu Koordinator (3.2), aturan susunan CPMK (9.2), masukan terstruktur `simpanDaftarCpmk` (10.2) |
| 1.21 | 6 Desember 2026 | Tahap 1, usulan keterkaitan CPMK–CPL (KF-OBE-06, UI-07): perubahan porsi keterkaitan yang disetujui mengembalikannya ke DIUSULKAN, Koordinator tidak dapat menghapus keterkaitan yang disetujui (keputusan pemilik produk), pencatatan audit `cpmk_cpl` (9.2), masukan terstruktur `usulkanKeterkaitan` (10.2) |
| 1.22 | 6 Desember 2026 | Tahap 1, matriks CPMK–CPL dan validasi Kaprodi (KF-OBE-07 s.d. 09, UI-08): aturan setujui, tolak, dan cabut beserta pemeriksaan konflik, isi matriks dan penanda (9.2), masukan terstruktur `validasiKeterkaitan` (10.2) |
| 1.23 | 6 Desember 2026 | Tahap 1, log audit (KF-PDK-01, 02, UI-13): kolom lingkup `fakultas_id` dan `prodi_id` pada `log_audit` beserta indeks dan CHECK (7.15, keputusan pemilik produk), aturan baca menurut lingkup peran dan penyaring halaman (9.2), pengisian lingkup oleh `catatAudit` (11.3) |
| 1.24 | 6 Desember 2026 | Tahap 2, Portofolio Mata Kuliah dan rencana penilaian (KF-PMK-01 s.d. 05, UI-09): rute daftar `/portofolio-mk` dan bagian `?bagian=`, Admin ikut membaca sesuai 9.3 (3.2); portofolio dibuat saat kelas pertama dibuat dan batas perubahan rencana penilaian (keputusan pemilik produk), objek lingkup `portofolioMk` (9.2); masukan terstruktur `simpanRencanaPenilaian` (10.2) |
| 1.25 | 6 Desember 2026 | Tahap 2, input nilai kelas (KF-PMK-06, 07, KF-HIT-01, UI-10): rute nilai dapat dibaca peran lain sesuai 9.3 (3.2); aturan input nilai dan perhitungan ulang penuh per portofolio beserta pemicunya, menggantikan perhitungan per mahasiswa yang berubah (8.2, 9.2); masukan `simpanNilaiKelas` dengan pemeriksaan konflik (10.2) |
| 1.26 | 6 Desember 2026 | Tahap 2, impor nilai kelas (KF-PMK-08): berkas impor mengisi tabel UI-10 lalu disimpan lewat `simpanNilaiKelas`, sel kosong tidak mengubah nilai, templat berisi peserta aktif dan nilai tersimpan (keputusan pemilik produk, 9.2); templat nilai pindah ke `/api/kelas/[id]/nilai/templat` dan perilaku `/api/kelas/[id]/nilai/impor` (10.3) |
| 1.27 | 6 Desember 2026 | Tahap 2, pengajuan dan verifikasi nilai kelas (KF-PMK-17, 18, UI-10, UI-11): letak tombol (3.2); syarat dan aturan transisi status nilai kelas (keputusan pemilik produk, 9.2); masukan `ajukanKelas`, `verifikasiKelas`, `kembalikanKelas` (10.2) |
| 1.28 | 6 Desember 2026 | Tahap 2, capaian CPMK per kelas dan gabungan (KF-PMK-09, 10): bagian `?bagian=analisis` (3.2); sumber angka tampilan capaian, T dan S yang dipakai, serta penanda tidak tercapai (8.2) |
| 1.29 | 6 Desember 2026 | Tahap 2, catatan analisis (KF-PMK-11): letak penyunting di bagian 4 (3.2); batas ubah, penulis, dan pemeriksaan konflik catatan analisis kelas dan analisis singkat (keputusan pemilik produk, 9.2); masukan `simpanCatatanKelas` dan `simpanAnalisisMk` (10.2) |
| 1.30 | 6 Desember 2026 | Tahap 2, rencana CQI mata kuliah (KF-PMK-12, 13): bagian `?bagian=cqi` (3.2); draf baris untuk CPMK tidak tercapai, batas ubah, dan baris untuk CPMK yang kemudian tercapai (keputusan pemilik produk, 9.2); masukan `simpanCqiMk` dan `hapusCqiMk` (10.2). KF-PMK-14 ditunda ke Tahap 3 sesuai PRD (F-20) |
| 1.31 | 6 Desember 2026 | Tahap 2, dokumen pendukung mata kuliah (KF-PMK-15, KF-PDK-06, 07): bagian `?bagian=dokumen` (3.2); pengunggah, syarat jenis wajib, dan hak hapus (keputusan pemilik produk, 9.2, 9.3); perilaku `POST /api/dokumen`, `GET` dan `DELETE /api/dokumen/[id]` (10.3); pemeriksaan header `Origin` lewat `tolakAsalAsing` (11.1); presigned URL dibuat dengan `@aws-sdk/s3-request-presigner` (11.2) |
| 1.32 | 6 Desember 2026 | Tahap 2, penguncian Portofolio Mata Kuliah (KF-PMK-19, 20, KF-HIT-03): syarat tambahan rencana penilaian sesuai CPMK aktif (keputusan pemilik produk), urutan hitung ulang sebelum pemeriksaan syarat, dan pembangkitan dokumen otomatis yang menyusul bersama KF-PMK-16 (8.3); panel syarat dan tombol Kunci, isi log audit KUNCI (9.2); masukan `kunciPortofolioMk` (10.2) |
| 1.33 | 6 Desember 2026 | Tahap 2, pembukaan kunci Portofolio Mata Kuliah (KF-PDK-03): kolom yang dikosongkan, penguncian baris kelas, larangan selama periode ditutup, dan isi log audit BUKA_KUNCI (8.5); tombol Buka kunci untuk Admin (9.2); masukan `bukaKunciPortofolioMk` (10.2) |
| 1.34 | 6 Desember 2026 | Tahap 2, dokumen bangkitan Portofolio Mata Kuliah (KF-PMK-16): daftar nilai dan rekap nilai per CPMK berformat XLSX dibangkitkan di dalam transaksi penguncian, penguncian gagal bila pembangkitan gagal, dan batas waktu transaksi (8.3 langkah 6, keputusan pemilik produk); dokumen bangkitan dihapus saat kunci dibuka (8.5); isi kedua berkas (9.2) |
| 1.35 | 6 Desember 2026 | Tahap 2, ekspor PDF Portofolio Mata Kuliah (KF-LAP-01, 03): PDF dibangkitkan dan disimpan saat penguncian sebagai jenis bangkitan `MK_PORTOFOLIO` agar tidak berubah (KNF-10), sedangkan Draf dibangkitkan saat diunduh dengan tanda air (8.3 langkah 6, keputusan pemilik produk); tata letak A4 tegak dan isi setiap bagian (9.2); perilaku `/api/laporan/portofolio-mk/[id]/pdf` (10.3) |
| 1.36 | 6 Desember 2026 | Tahap 3, dasbor Dosen dan Koordinator Mata Kuliah (KF-LAP-07): lingkup menurut peran aktif, rumus kemajuan input nilai, dan sumber status CPMK di beranda (9.2) |
| 1.37 | 6 Desember 2026 | Tahap 3, dasbor Admin dan Penjamin Mutu (KF-LAP-08): kelengkapan Portofolio Mata Kuliah per program studi dengan definisi lengkap = Dikunci dan tahapan Draf (keputusan pemilik produk), pemilihan periode, dan lingkup fakultas (9.2) |
| 1.38 | 6 Desember 2026 | Tahap 3, Portofolio Program Studi bagian 1–3 (KF-PPS-01 s.d. 04): pembuatan oleh Kaprodi dengan angkatan yang memiliki mahasiswa pada kurikulum dan periode pelaporan yang belum ditutup (keputusan pemilik produk), objek lingkup `portofolioProdi` (9.2), menu Portofolio Program Studi untuk Admin, Penjamin Mutu, dan Kaprodi, serta komponen matriks CPMK–CPL bersama (hanya baca) |
| 1.39 | 6 Desember 2026 | Tahap 3, rekapitulasi capaian CPL (KF-PPS-05 s.d. 08): data dibatasi pada Portofolio Mata Kuliah yang periodenya dimulai paling lambat pada periode pelaporan, daftar portofolio belum dikunci memuat portofolio Draf kontributor yang memiliki peserta aktif angkatan ini, penelusuran hingga nilai mahasiswa, dan penyesuaian kueri 8.4 (keputusan pemilik produk) |
| 1.40 | 6 Desember 2026 | Tahap 3, analisis pemenuhan CPL (KF-PPS-09, 10): pengelompokan CPL menurut AB-12 dari rekapitulasi bagian 4, Server Action `simpanAnalisisProdi` per isian dengan pemeriksaan KONFLIK, isian hanya dapat diubah selama Draf dan periode pelaporan belum ditutup, kewajiban penyebab utama diperiksa saat finalisasi (10.2) |
| 1.41 | 6 Desember 2026 | Tahap 3, tindak lanjut dan rencana perbaikan (KF-PPS-11, 12): `simpanCqiProdi` dan `hapusCqiProdi` per baris; draf satu baris per CPL belum tercapai dengan masalah utama "Capaian CPL kurang dari S%" disiapkan di layar dan baru tersimpan setelah dilengkapi, baris untuk CPL yang kemudian tercapai ditandai tanpa dihapus (mengikuti keputusan pemilik produk untuk CQI Portofolio Mata Kuliah) (10.2) |
| 1.42 | 6 Desember 2026 | Tahap 3, kesimpulan umum (KF-PPS-13, AB-13): kalimat dibangkitkan dari rekapitulasi bagian 4 setiap kali dibaca (CPL belum diukur tidak dihitung), diisikan ke penyunting tanpa disimpan otomatis bila kesimpulan masih kosong, dan disimpan lewat `simpanKesimpulanProdi` dengan pemeriksaan KONFLIK (10.2) |
| 1.43 | 6 Desember 2026 | Tahap 3, lampiran Portofolio Program Studi (KF-PPS-14 s.d. 16): rekap nilai CPMK (mahasiswa × CPMK kontributor, nilai yang sama dengan rekapitulasi) dan matriks CPL–CPMK–MK berformat XLSX, dibangkitkan dari data terkini selama Draf dan disimpan beku sebagai `PRODI_REKAP_CPMK` dan `PRODI_MATRIKS` saat finalisasi; RPS ditautkan dari Portofolio Mata Kuliah Dikunci terbaru hingga periode pelaporan (keputusan pemilik produk, 8.4); Kaprodi mengunggah dan menghapus dokumen pendukung program studi selama Draf (9.3); `POST /api/dokumen` dan `/api/dokumen/[id]` melayani dokumen program studi, rute baru `/api/laporan/portofolio-prodi/[id]/lampiran/[jenis]` (10.3) |
| 1.44 | 6 Desember 2026 | Tahap 3, finalisasi Portofolio Program Studi (KF-PPS-17, 18, KF-HIT-04, 05): syarat SRS 8 ditambah dokumen program studi berstatus wajib (keputusan pemilik produk), alasan pengecualian 1–1.000 karakter hanya bila ada Portofolio Mata Kuliah kontributor belum dikunci, urutan langkah transaksi termasuk lampiran beku, dan pembacaan rekap dari salinan beku setelah FINAL dengan metode pembobotan dan aturan mengulang dari log audit FINALKAN (8.4); perilaku `finalkanPortofolioProdi` (10.2) |
| 1.45 | 6 Desember 2026 | Tahap 3, pembukaan finalisasi Portofolio Program Studi (KF-PDK-03): kolom yang dikosongkan, larangan selama periode pelaporan ditutup, penghapusan lampiran bangkitan, dan isi log audit BUKA_KUNCI (8.5); Server Action bernama `bukaFinalPortofolioProdi` dengan tombol Buka finalisasi untuk Admin di halaman portofolio (10.2) |
| 1.46 | 6 Desember 2026 | Tahap 3, ekspor PDF Portofolio Program Studi (KF-LAP-02, 03): PDF dibangkitkan dan disimpan saat finalisasi sebagai jenis bangkitan `PRODI_PORTOFOLIO` setelah kedua lampiran XLSX (8.4 langkah 4, mengikuti preseden PDF Portofolio Mata Kuliah), sedangkan Draf dibangkitkan saat diunduh dengan tanda air; tata letak A4 tegak, isi bagian 1–8, dan modul bersama `pdf-dasar.tsx` (9.2); perilaku `/api/laporan/portofolio-prodi/[id]/pdf` (10.3) |
| 1.47 | 7 Desember 2026 | Tahap 3, dasbor Kaprodi (KF-LAP-06): capaian CPL per angkatan dari Portofolio Program Studi terbaru hingga periode yang dipilih, jumlah Portofolio Mata Kuliah per status dengan tahapan yang sama dengan KF-LAP-08, serta rencana CQI mata kuliah dan program studi berstatus Direncanakan atau Berjalan dari seluruh periode (keputusan pemilik produk, 9.2) |
| 1.48 | 7 Desember 2026 | Tahap 3, tindak lanjut CQI periode sebelumnya (KF-PMK-14): sumber rencana = Portofolio Mata Kuliah Dikunci terbaru sebelumnya, status dan catatan dicatat pada baris lama dari portofolio baru, rencana dapat dilanjutkan sebagai baris baru dengan `cqi_asal_id`, dan tidak menjadi syarat penguncian (keputusan pemilik produk, 9.2); tabel tindak lanjut di bagian 5 PDF Portofolio Mata Kuliah (9.2); Server Action `perbaruiTindakLanjutCqi` dan `lanjutkanCqi` (10.2) |
| 1.49 | 7 Desember 2026 | Tahap 3, ekspor XLSX dan paket bukti ZIP (KF-LAP-04, 05): satu buku kerja per portofolio (Portofolio Mata Kuliah: "Nilai CPMK per Mahasiswa" dan "Rekap CPMK"; Portofolio Program Studi: "Rekap CPL", "Nilai CPMK per Mahasiswa", dan "Matriks CPMK–CPL"), Draf dari data terkini dengan nama bertanda "(Draf)", Dikunci dari salinan beku, Final dari rekap CPL beku dan salinan lembar lampiran XLSX tersimpan; paket ZIP berisi PDF portofolio di akar dan seluruh dokumen milik portofolio itu dalam satu folder per jenis, tersedia juga selama Draf (keputusan pemilik produk); pustaka `archiver` (2); rute `/api/laporan/portofolio-mk/[id]/xlsx`, `/api/laporan/portofolio-prodi/[id]/xlsx`, `/api/laporan/portofolio-mk/[id]/zip`, dan `/api/laporan/portofolio-prodi/[id]/zip` (10.3) |
| 1.50 | 7 Desember 2026 | Tahap 3, notifikasi (KF-PDK-04): penerima setiap peristiwa, CQI jatuh tempo saat periode sesudah periode portofolionya aktif, notifikasi aplikasi di transaksi aksinya dan surel setelah commit sebagai upaya terbaik, pengingat terjadwal idempoten lewat rute cron harian dengan `CRON_SECRET` (keputusan pemilik produk, 7.14); lonceng notifikasi di kepala halaman (UI-02); `tandaiDibaca` (10.2) dan `GET /api/cron/notifikasi` (10.3); variabel `CRON_SECRET` dan Vercel Cron (11.3) |
| 1.51 | 7 Desember 2026 | Tahap 3, catatan tinjauan (KF-PDK-05): boleh ditulis pada semua status portofolio dan periode, hanya tambah tanpa ubah atau hapus, dibaca semua peran yang dapat membuka portofolio pada bagian "Catatan Tinjauan" di luar templat, tidak dicetak, tanpa notifikasi; peran penulis ditampilkan dari log audit TAMBAH (7.13, 10.2) |
| 1.52 | 7 Desember 2026 | Tahap 3, tindak lanjut rencana perbaikan program studi: kolom baru `cqi_prodi.catatan_tindak_lanjut` (migrasi `cqi_prodi_catatan_tindak_lanjut`); Kaprodi memperbarui status dan catatan per baris pada portofolio itu sendiri, baik Draf maupun Final dan baik periode terbuka maupun ditutup, lewat `perbaruiTindakLanjutCqiProdi` (keputusan pemilik produk; 7.10, 10.2) |
| 1.53 | 7 Desember 2026 | Tahap 3, kelengkapan Portofolio Program Studi di dasbor Admin dan Penjamin Mutu (KF-LAP-08): penyebut kurikulum aktif × angkatan bermahasiswa Aktif atau Cuti ditambah portofolio yang sudah dibuat, lengkap = Final, tahapan Draf dari syarat finalisasi, tabel terpisah di bawah kelengkapan Portofolio Mata Kuliah (keputusan pemilik produk, 9.2) |
| 1.54 | 7 Desember 2026 | Perbaikan KF-PDK-01: alamat IP dicatat pada setiap entri log audit perubahan lewat `Aktor.alamatIp` yang diisi `wajibAktor` dari header permintaan; sebelumnya hanya entri MASUK yang memuat alamat IP (11.3) |
| 1.55 | 7 Desember 2026 | KNF-16: pengukur cakupan `@vitest/coverage-v8` (dev dependency, disetujui pemilik produk), konfigurasi cakupan `src/lib/perhitungan` dengan ambang 90% di `vitest.config.mts` dan skrip `test:cakupan`; hasil awal 100% pernyataan, cabang, fungsi, dan baris (1.4) |
| 1.56 | 7 Desember 2026 | Skenario demo ujung ke ujung `prisma/skenario-demo.ts` (`npm run demo:skenario`, konfigurasi `vitest.demo.config.mts` yang memuat `.env`): memanggil modul layanan yang sama dengan Server Action untuk mengisi nilai, mengajukan dan memverifikasi kelas, analisis, CQI, dokumen wajib (PDF contoh diunggah ke bucket `document`), mengunci setiap Portofolio Mata Kuliah Draf periode aktif, lalu membuat dan memfinalkan satu Portofolio Program Studi; langkah yang sudah selesai dilewati, surel tidak dikirim, dan skrip menolak berjalan di produksi. Hanya untuk basis data pengembangan (1.4) |
| 1.57 | 7 Desember 2026 | Perbaikan UI-13: label objek log audit untuk `komponen_penilaian`, `nilai_komponen`, `cqi_mk`, `cqi_prodi`, `dokumen`, `catatan_tinjauan`, dan `notifikasi` (sebelumnya tampil sebagai nama tabel mentah, juga di penyaring Objek); tes memastikan setiap `namaTabel` yang ditulis modul layanan memiliki label |
| 1.58 | 7 Desember 2026 | Rekap Draf mengikuti presisi salinan beku (keputusan pemilik produk): rata-rata, bobot efektif, skor, dan total skor setiap CPL dibulatkan ke 4 desimal setengah ke atas (`bulatkanPresisiSimpan`) sehingga angka Draf dan FINAL tidak lagi berbeda 0,01 akibat pembulatan ganda; persen dan status tercapai tetap dari presisi penuh (8.4) |
| 1.59 | 7 Desember 2026 | Seed memakai data dosen asli Fakultas Informatika (`prisma/data-dosen.ts`): empat prodi (S1-RPL, S1-IF, S1-TI, S1-DS), 137 dosen, dan Kaprodi aktif masing-masing. Dosen yang tercantum di dua prodi ber-homebase di prodi pertama (DJN di RPL; GKL dan SFY di IF, SFY tetap Kaprodi S1-DS). NIP dan surel asli belum tersedia sehingga sementara memakai kode dosen dan `<kode>@fif.contoh.ac.id`. Data demo (kurikulum, mata kuliah, mahasiswa) tetap di S1-IF dengan peran dipegang dosen asli (keputusan pemilik produk) |
| 1.60 | 7 Desember 2026 | Masuk hanya dengan nama pengguna dan kata sandi (SRS KF-AUT-01, 03 v1.2, keputusan pemilik produk): kolom `nama_pengguna` pada `pengguna` (5.5, migrasi `nama_pengguna`), `dosen.kode` wajib dan `dosen.nip` opsional (5.7, migrasi `dosen_kode_wajib`); surel hanya kunci internal Better Auth; rute `/lupa-sandi` dan `/atur-ulang-sandi` dihapus, Admin menetapkan kata sandi awal dan mengatur ulang kata sandi dosen (`aturKataSandiDosen`, 7.16 butir 1, 6–9, 12; 10.2); surel notifikasi dimatikan (7.14); impor dosen pengampu memakai kolom `kode_dosen` |
| 1.61 | 7 Desember 2026 | Ubah kata sandi sendiri (SRS KF-AUT-11): rute `/akun/kata-sandi` (3.2) dari menu akun; Server Action `ubahKataSandi` (10.2); modul `src/server/auth/kata-sandi.ts` memverifikasi kata sandi saat ini, menulis hash baru, mencabut sesi lain, dan mencatat log audit tanpa nilai kata sandi (7.16 butir 13) |
| 1.62 | 7 Desember 2026 | Kepala halaman dirapikan (keputusan pemilik produk): kepala hanya memuat aksi halaman, lonceng notifikasi, dan profil pengguna; pengalih peran aktif dan penyaring periode Beranda pindah ke menu profil (`ProfilPengguna`, properti `pilihanPeriode` pada `Halaman`); periode akademik aktif tampil di kaki bilah samping di atas tombol Keluar (`InfoPeriodeAktif`); teks banner halaman masuk rata tengah vertikal (3.3) |
| 1.63 | 8 Desember 2026 | Penataan ulang struktur folder, penamaan folder, dan nama berkas ke bahasa Inggris mengikuti standar `telu-knowledge` (`src/components/{ui,_layouts,_shared,_views}`, `src/lib/calculations/`, `src/server/*`, `src/app/(auth)/login`, `src/app/(main)/*`, `/api/*`, `public/images/`, dan error boundaries App Router) tanpa mengubah skema basis data atau teks UI bahasa Indonesia (2, 3, 10.3, 11, 12) |
| 1.64 | 8 Desember 2026 | Standarisasi `src/lib/` (100% client-safe: `calculations/`, `constants/`, `format/`, `imports/`, `types/`, `validation/`) dan penataan arsitektur berlapis bebas siklus di `src/server/` (`core/` untuk `env`, `db`, `s3`, `email`, `errors`, `audit`, `http`, `portfolio-guards`; pemisahan `reports/{pdf,xlsx,zip,freeze}` dan `workflows/`; serta penyeragaman nama modul `queries`, `lifecycle`, `service`, `schemas`, `runner`) tanpa mengubah skema basis data atau perilaku fitur (3.1, 3.3, 9.2, 11) |
| 1.65 | 9 Desember 2026 | Pengurangan kepadatan file per folder (maksimal 2–7 item per level): seluruh 57 unit test dipindahkan ke folder `test/` terpusat (mirror `src/`); `src/server/` ditata ke 6 folder arsitektur (`infra/`, `shared/`, `security/{auth,access}`, `modules/{master-data,curriculum,portfolios,imports,notifications,audit,dashboard}`, `reports/`, `workflows/`); penamaan kontrak tipe mengikuti `[feat].interface.ts` (3.1, 7.16, 9.2, 11) |
| 1.66 | 10 Desember 2026 | Redesign menyeluruh antarmuka & UX (6 fase, tanpa perubahan fitur/aturan bisnis): tipografi diganti ke **Plus Jakarta Sans** (body) + **Manrope** (judul & angka KPI); dukungan tema **Terang / Gelap / Sistem** (`ThemeProvider`, skrip anti-FOUC, kunci `tema-portofolio`); pengalih peran (`PengalihPeran`) & info periode aktif (`InfoPeriodeAktif`) dipindahkan tepat di bawah logo bilah samping; penyaring periode Beranda (`PilihPeriode`) dipindahkan ke slot aksi kepala halaman; menu profil (`ProfilPengguna`) disederhanakan; penambahan `loading.tsx` + skeleton (`src/components/_shared/Skeletons/`) & bilah progres navigasi (`BilahProgresNavigasi`, `useLinkStatus`); penyaring Log Audit dipindah ke modal + chip aktif + dialog perbandingan perubahan; dasbor Beranda dikelompokkan dalam tab + dialog keterangan tahapan; tautan unduhan laporan portofolio (PDF/XLSX/ZIP) digabung ke menu `MenuUnduhLaporan` (3.3) |

### 1.4 Keputusan Teknologi

| Lapisan | Teknologi | Alasan |
| --- | --- | --- |
| Aplikasi | Next.js App Router, TypeScript strict | Satu repo untuk antarmuka dan logika server; tipe ketat membantu pengembangan berbantuan AI |
| Akses data | Prisma ORM + `@prisma/adapter-neon` | Skema sebagai kode, migrasi terkendali, tipe data aman |
| Basis data | Neon PostgreSQL, region `aws-ap-southeast-1` (Singapura) | Serverless, dekat dengan pengguna di Indonesia |
| Penyimpanan berkas | Neon Object Storage (kompatibel S3) melalui `@aws-sdk/client-s3` | Satu penyedia dengan basis data; bucket privat `document` dan `temporary` |
| Autentikasi | Better Auth (library) dengan adapter Prisma | Sesi, atur ulang kata sandi, pembatasan laju; pendaftaran mandiri dimatikan |
| Validasi | Zod | Validasi input Server Action dan Route Handler |
| Angka desimal | `decimal.js` | Menghindari galat pembulatan bilangan pecahan |
| Antarmuka | Tailwind CSS, shadcn/ui, TanStack Table | Tabel data dan tabel input nilai interaktif |
| PDF | `@react-pdf/renderer` | PDF dibangkitkan di server tanpa peramban tanpa tampilan |
| Excel | `exceljs` | Impor dan ekspor XLSX |
| Arsip ZIP | `archiver` | Paket bukti ZIP yang dialirkan langsung ke respons (KF-LAP-05) |
| Surel | Nodemailer melalui SMTP | Notifikasi dan atur ulang kata sandi |
| Tes | Vitest + `@vitest/coverage-v8` | Tes unit modul perhitungan dan layanan; `npm run test:coverage` mengukur cakupan `src/lib/calculations` dengan ambang 90% untuk pernyataan, cabang, fungsi, dan baris (KNF-16); `npm run demo:scenario` mengisi data demo ujung ke ujung di basis data pengembangan |

### 1.5 Istilah Teknis

| Istilah | Pengertian |
| --- | --- |
| Server Action | Fungsi server Next.js yang dipanggil langsung dari formulir atau komponen |
| Route Handler | Titik akhir HTTP di `src/app/api/**` untuk unduhan, impor, dan ekspor |
| Salinan beku | Hasil perhitungan yang disimpan saat portofolio dikunci atau difinalkan dan tidak berubah lagi |
| Transaksi | Rangkaian operasi basis data yang berhasil seluruhnya atau dibatalkan seluruhnya |

## 2. Arsitektur Sistem

Sistem berbentuk monolit Next.js dengan tiga lapis: antarmuka (React Server Components dan Client Components), logika server (Server Actions, Route Handlers, dan modul layanan), serta lapisan data (Neon PostgreSQL dan Neon Object Storage). Semua perhitungan capaian berjalan di server, bukan di peramban.

```mermaid
flowchart TD
    B[Peramban<br/>lima peran pengguna] -->|HTTPS| N

    subgraph N[Aplikasi Next.js]
        UI[Server & Client Components<br/>layar UI-01 s.d. UI-13]
        SA[Server Actions<br/>mutasi formulir]
        RH[Route Handlers /api<br/>unduh, impor, ekspor]
        AK[src/server/security/access<br/>wajibSesi, wajibPeran, wajibLingkup]
        SV[src/server/* modul layanan]
        HT[src/lib/calculations<br/>fungsi murni AB-01 s.d. AB-13]
        UI --> SA
        UI --> RH
        SA --> AK --> SV
        RH --> AK
        SV --> HT
    end

    SV -->|Prisma + PrismaNeon| PG[(Neon PostgreSQL<br/>42 tabel, salinan beku)]
    SV -->|S3 SDK, presigned URL| OS[(Neon Object Storage<br/>bucket document, temporary)]
    SV -->|Nodemailer| SM[SMTP]
```

| Lapisan | Komponen | Tanggung jawab |
| --- | --- | --- |
| Presentasi | Server dan Client Components | Menampilkan layar UI-01 sampai UI-13 sesuai peran aktif, validasi awal formulir |
| Aplikasi | Server Actions dan Route Handlers | Titik masuk permintaan; memanggil pemeriksaan akses lalu modul layanan |
| Aplikasi | `src/server/*` | Aturan bisnis, transisi status, transaksi, log audit |
| Aplikasi | `src/lib/calculations` | Rumus capaian, tanpa akses basis data |
| Data | Neon PostgreSQL | Data transaksi dan salinan beku hasil perhitungan |
| Data | Neon Object Storage | Dokumen unggahan dan berkas hasil ekspor |

Pekerjaan berat (impor berkas, ekspor PDF/ZIP) dijalankan sinkron di Route Handler. Antrean pekerjaan tidak digunakan pada versi ini; bila suatu proses melampaui batas waktu platform, proses tersebut dipecah per bagian atau dijalankan bertahap oleh klien.

## 3. Rancangan Modul

### 3.1 Modul Layanan

Setiap modul server berada di `src/server/` dalam 6 kelompok arsitektur searah (tanpa siklus antar-modul), sementara seluruh unit test berada terpusat di `test/` (mirror `src/`). Modul `calculations` dan seluruh modul di `src/lib/` bersifat murni/client-safe dan tidak mengakses basis data atau jaringan (SRS KNF-16).

| Lapisan / Modul | Tanggung jawab | Bergantung pada | Kebutuhan SRS |
| --- | --- | --- | --- |
| `infra/` | Koneksi dan konfigurasi eksternal: `env.ts`, `db.ts`, `s3.ts` (*lazy*), `email.ts` | `src/lib/*` | – |
| `shared/` | Primitif lintas modul: `errors.ts`, `audit.ts` (`catatAudit`, `keJson`), `http.ts` (`tolakAsalAsing`, `lampiran`), `portfolio-guards.ts` | `infra/`, `src/lib/*` | KNF-07, KF-PDK-01 |
| `security/auth/` | Better Auth (`auth.ts`), `credentials/` (`argon2-options`, `hash`, `password`), `login/` (`identity`, `lockout`, `messages`) | `infra/`, `shared/` | KF-AUT-01 s.d. 03, 09, 10, 11 |
| `security/access/` | Daftar peran dan lingkup pengguna, peran aktif, `wajibSesi`, `wajibPeran`, `wajibLingkup`, `wajibAktor` | `infra/`, `shared/`, `security/auth/` | KF-AUT-04 s.d. 08 |
| `modules/master-data/` | `schemas.ts`, `academic/` (`organization`, `periods`, `academic`, `members`, `classes`), `config/` (`reference`, `parameters`, `assignments`) | `infra/`, `shared/`, `security/auth/`, `modules/portfolios/` | KF-AUT-07, 08, KF-DI-01, 02, 06 s.d. 08 |
| `modules/curriculum/` | Profil Lulusan, CPL, CPMK, keterkaitan CPMK–CPL, validasi Kaprodi, matriks (`obe`, `cpmk`, `mapping`) | `infra/`, `shared/`, `modules/portfolios/grades/` | KF-OBE-01 s.d. 10 |
| `modules/portfolios/` | `course/` (`queries`, `lifecycle`, `assessment/`, `evaluation/`), `program/`, `grades/`, `documents/` | `infra/`, `shared/`, `security/access/`, `modules/curriculum/`, `modules/notifications/` | KF-PMK-01 s.d. 18, KF-PPS-01 s.d. 16, KF-PDK-06, 07 |
| `modules/imports/` | Templat impor, `runner.ts`, pencocokan kunci alami, laporan kesalahan (`files`, `master-data`, `classes`, `grades`) | `infra/`, `shared/`, `modules/master-data/`, `modules/portfolios/` | KF-DI-03 s.d. 05, KF-PMK-08 |
| `modules/notifications/` | `queries.ts`, `service.ts`, `messages.ts`, `recipients.ts`, `scheduled.ts` | `infra/`, `shared/` | KF-PDK-04 |
| `modules/audit/` | Pembacaan log audit (`log.ts`) dan catatan tinjauan (`review.ts`) | `infra/`, `shared/` | KF-PDK-01, 02, 05 |
| `modules/dashboard/` | `queries/` (`admin-quality`, `lecturer-coordinator`, `program-head`) dan `metrics/` (`cohort-attainment`, `completeness`, `program-completeness`, `progress`) | `infra/`, `shared/`, `modules/portfolios/`, `workflows/` | KF-LAP-06 s.d. 08 |
| `reports/` | Generator laporan (`pdf/`, `xlsx/`, `zip/`) dan pembekuan dokumen (`freeze/`) | `infra/`, `shared/`, `modules/portfolios/` | KF-PMK-16, KF-PPS-14 s.d. 17, KF-LAP-01 s.d. 05 |
| `workflows/` | Orkestrasi penguncian/pembukaan kunci Portofolio MK (`course-portfolio-lock.ts`) dan finalisasi/pembukaan Portofolio Prodi (`program-portfolio-finalize.ts`) | `infra/`, `shared/`, `modules/portfolios/`, `modules/notifications/`, `reports/` | KF-PMK-19, 20, KF-PPS-17, 18, KF-PDK-03 |

Modul di `src/lib/` bersifat murni dan aman dipakai di klien (`calculations/`, `constants/`, `format/`, `imports/`, `types/`, `validation/`). Berkas infrastruktur server berada di `src/server/infra/` dan primitif bersama di `src/server/shared/`.

### 3.2 Struktur Rute

Peran aktif disimpan pada cookie `peran_aktif` (`HttpOnly`, `SameSite=Lax`, 30 hari, dihapus saat keluar) dan divalidasi ulang di server pada setiap permintaan (bagian 9). Mengganti peran membawa pengguna ke `/home`.

| Rute | Layar SRS | Peran |
| --- | --- | --- |
| `/login` | UI-01 | Semua (tanpa sesi) |
| `/account/password` | UI-01 | Semua pengguna yang masuk |
| `/home` | UI-02 | Semua |
| `/admin/master-data/*`, `/admin/assignments` | UI-03, UI-04 | Admin |
| `/admin/parameters` | UI-05 | Admin, Kaprodi (kurikulum program studinya) |
| `/admin/master-data/universities`, `…/faculties`, `…/study-programs`, `…/curricula`, `…/courses`, `…/classes` (penyaring `?periode=`), `…/classes/[id]` (pengampu dan peserta), `…/lecturers`, `…/students`, `…/periods`, `…/learning-methods`, `…/assessment-techniques`, `…/document-types` (`/admin/master-data` mengalihkan ke tab pertama) | UI-03 | Admin |
| `/curriculum/cpl` (penyaring `?kurikulum=`, bawaan kurikulum aktif terbaru program studinya), `/curriculum/matrix` | UI-06, UI-08 | Kaprodi |
| `/courses/[id]/cpmk` (hanya mata kuliah pada peran Koordinator aktif); `/courses` mengalihkan ke sana dan menjadi tautan menu "CPMK Mata Kuliah" | UI-07 | Koordinator Mata Kuliah |
| `/course-portfolios` (daftar menurut lingkup peran, penyaring `?periode=` bawaan periode aktif; Koordinator dialihkan ke portofolio pada peran aktifnya, Dosen melihat periode perannya) | UI-09 | Admin, Dosen, Koordinator, Kaprodi, Penjamin Mutu |
| `/course-portfolios/[id]` (bagian templat lewat `?bagian=identitas`, `cpmk`, `penilaian`, `analisis`, `cqi`, `dokumen`; UI-11 berada pada tabel kelas di bagian Identitas, dengan tombol Verifikasi dan Kembalikan untuk Koordinator pada kelas berstatus Diajukan; bagian Analisis memuat penyunting analisis singkat untuk Koordinator dan catatan analisis kelas untuk dosen pengampunya) | UI-09, UI-11 | Admin (baca, 9.3), Dosen, Koordinator, Kaprodi, Penjamin Mutu |
| `/course-portfolios/[id]/classes/[classId]/grades` (dibuka dari tabel kelas di bagian Identitas; Dosen hanya melihat tautan kelas yang diampunya; memuat tombol Ajukan untuk Dosen dan tombol Verifikasi serta Kembalikan untuk Koordinator) | UI-10 | Dosen pengampu (ubah); Admin, Koordinator, Kaprodi, Penjamin Mutu (baca sesuai lingkup, 9.3) |
| `/program-portfolios/[id]` | UI-12 | Kaprodi, Penjamin Mutu |
| `/audit` | UI-13 | Admin, Penjamin Mutu, Kaprodi |

### 3.3 Rancangan Antarmuka

Design system diadaptasi dari App-SoC (repositori `Apps-SOC/frontend`, cabang `dev`); yang diambil adalah tampilannya, bukan infrastruktur Vite/TanStack Router-nya.

| Aspek | Ketentuan |
| --- | --- |
| Komponen | shadcn/ui gaya `base-nova` (Base UI), ikon `lucide-react`, utilitas kelas `cn` (paket resmi shadcn). Komponen di `src/components/ui/`; teks bawaan berbahasa Inggris diterjemahkan |
| Warna & tema | Satu warna utama merah Telkom `#b6252a` (hover `#9e1a1e`; mode gelap `#e0484d`), skala `maroon-50…900`, abu-abu netral; status `success`, `warning`, `info`, `destructive`. Mendukung tema **Terang / Gelap / Sistem** (bawaan Terang) lewat `ThemeProvider` (`src/components/_shared/Theme/`, kunci `localStorage` `tema-portofolio`, skrip inline anti-FOUC di `<head>`, dan `@custom-variant dark` pada `globals.css`) |
| Huruf | **Plus Jakarta Sans** (`--font-sans`) untuk teks isi dan **Manrope** (`--font-heading`) untuk judul (`h1`–`h3`) serta angka KPI/sorotan, dipasangkan dengan `Geist Mono` untuk kode; dimuat lewat `next/font` dengan utilitas `type-*` di `globals.css` |
| Tombol | Tinggi bawaan 40px, varian `outline-primary` untuk aksi sekunder, properti `isLoading` |
| Tata letak | `src/app/(main)/layout.tsx` + `src/components/_layouts/MainLayout/`: bilah samping 256px yang dapat diciutkan menjadi rel 48px dan terbentang saat kursor diam di atasnya (layar ≥ 1024px); di bawah 1024px diganti bilah atas dengan laci menu (KNF-15). Tepat di bawah logo terdapat blok konteks: pengalih peran (`PengalihPeran` dengan dialog pilihan & pencarian otomatis bila peran > 4; KF-AUT-04) dan strip periode akademik aktif (`InfoPeriodeAktif`) |
| Halaman | Komponen server `Halaman` (`src/components/_shared/PageContainer/index.tsx`): judul Manrope merah `text-2xl` tebal dengan subjudul; di kanan terdapat slot aksi kontekstual halaman (termasuk `PilihPeriode` pada Beranda & daftar terkait lewat `?periode=`), pemisah vertikal tipis, lonceng notifikasi (`size-10`), dan profil pengguna (`h-10`); isi di dalam kartu `rounded-2xl border shadow-card`. Dirender per permintaan (`connection()`) |
| Menu | `src/components/_layouts/MainLayout/navigation/menu.ts`: menu dikelompokkan dan disaring menurut peran aktif (`menuUntukPeran`); menu **Data Induk** menggunakan *accordion* bertingkat di bilah samping (`SUBMENU_DATA_INDUK`: Organisasi, Akademik, Sivitas, Referensi) sehingga tiap halaman Data Induk tampil bersih dengan judul spesifik tanpa bar 12 tab horizontal; tautan memakai `useLinkStatus` untuk indikator pemuatan halus; menyembunyikan menu tidak menggantikan pemeriksaan di server (9.2) |
| Peran | Jenis peran aktif dan labelnya di `src/lib/constants/roles.ts`: ADMIN (termasuk ADMIN_FAKULTAS), PENJAMIN_MUTU, KAPRODI, KOORDINATOR, DOSEN |
| Menu profil | `ProfilPengguna` di kepala setiap halaman menampilkan avatar dan nama. Menunya difokuskan pada utilitas akun: info nama & nama pengguna, pemilih tampilan tema (`PemilihTemaMenu`: Terang/Gelap/Sistem), Ubah kata sandi, dan Keluar |
| Transisi & pemuatan | Setiap rute utama dan rincian memiliki `loading.tsx` berbasis kerangka reusable (`src/components/_shared/Skeletons/`: `KerangkaHalaman`, `KerangkaTabel`, `KerangkaBeranda`, `KerangkaDetail`, `KerangkaFormulir`) ditambah bilah progres tipis `BilahProgresNavigasi` di tepi atas layar dan status transisi pada `PilihParameterUrl` agar tidak muncul layar kosong saat berpindah halaman |
| Dasbor & rincian portofolio | Beranda memakai kartu KPI seragam (`DeretMetrik`), panel bertab (`TabDasbor`) untuk Admin/Penjamin Mutu (`DasborMutu`) dan Kaprodi (`DasborKaprodi`), serta dialog `TombolKeteranganTahapan` agar keterangan tahapan tidak memenuhi layar. Rincian Portofolio MK & Prodi mengelompokkan unduhan PDF, XLSX, dan ZIP dalam dropdown `MenuUnduhLaporan` serta tab bagian `NavigasiBagianPortofolio` (`src/components/_shared/PortfolioHeader/`) |
| Log audit | Halaman `/audit` (`UI-13`) menampilkan seluruh 6 penyaring di dalam dialog `BilahPenyaringAudit` (`src/components/_views/Audit/`) dengan lencana jumlah penyaring aktif dan chip penyaring yang dapat dilepas satu per satu (tetap mempertahankan query GET `?pelaku=&objek=&aksi=&idRekaman=&dari=&sampai=`), serta dialog perbandingan sebelum → sesudah (`TombolRincianPerubahan`) |
| Akses ditolak | Halaman yang perannya tidak sesuai menampilkan `AksesDitolak` (ikon perisai, penyebab, dan petunjuk memilih peran lain) di dalam kerangka `Halaman` |
| Tabel data | `TabelData` (`src/components/_shared/DataTable/index.tsx`, TanStack Table v9 dengan fitur pengurutan, pencarian global dengan tombol bersihkan, dan halaman 20 baris di klien). Kolom didefinisikan di komponen klien per entitas dengan `createColumnHelper<FiturTabel, Baris>()`; aksi baris berupa tombol ikon berlabel (`aria-label` dan tooltip) |
| Formulir | `DialogFormulir` (`src/components/_shared/FormDialog/index.tsx`): formulir tambah/ubah di dalam dialog dengan area isi bergulir, memanggil Server Action lewat `useActionState`, menampilkan pesan dan galat per field, dan setelah gagal memasang ulang bidang dengan isian terakhir (React mengosongkan formulir setelah aksi). Bidang: `BidangIsian` (mendukung penanda wajib `*` dan `ikonAwal`), `BidangKataSandi` (dengan tombol tampilkan/sembunyikan kata sandi di sisi kiri/kanan), dan `BidangPilihan` (`src/components/_shared/FormFields/`, Select Base UI dengan isian tersembunyi `name`). Tata letak masuk `AuthLayout` memakai layar terpisah App-SoC: banner kampus buram bertepi lengkung di kiri (`Portofolio Capaian` merah Telkom + subjudul putih) dan kanvas formulir bersih di kanan |
| Konfirmasi | `KonfirmasiAksi` (`src/components/_shared/ConfirmAction/index.tsx`): dialog peringatan untuk aksi satu klik (nonaktifkan, aktifkan, tutup periode); aksi yang tidak dapat dibatalkan menyebutkannya dengan huruf tebal |

## 4. Rancangan Basis Data

Basis data terdiri dari 42 tabel: 39 tabel domain dalam lima kelompok (organisasi dan akademik 14, kurikulum OBE 10, Portofolio Mata Kuliah 6, Portofolio Program Studi 4, pendukung 5) dan 3 tabel autentikasi Better Auth. Tabel berawalan `rekap_` dan tabel `nilai_cpmk_mahasiswa` menyimpan hasil perhitungan; isinya menjadi salinan beku ketika portofolio dikunci atau difinalkan.

### 4.1 Konvensi

| Aspek | Ketentuan |
| --- | --- |
| Nama tabel dan kolom | Bahasa Indonesia, huruf kecil, dipisah garis bawah, bentuk tunggal (misalnya `mata_kuliah`, `kelas_mahasiswa`) |
| Model Prisma | PascalCase dengan `@@map("nama_tabel")`; field camelCase dengan `@map("nama_kolom")`. Contoh: model `PeriodeAkademik`, field `tanggalMulai @map("tanggal_mulai")` |
| Kunci primer | Kolom `id` bertipe `integer` yang dibangkitkan otomatis, kecuali tabel penghubung yang memakai kunci gabungan |
| Kunci asing | Nama `<tabel_rujukan>_id`; aksi hapus `RESTRICT` kecuali disebutkan lain |
| Kolom waktu | `dibuat_pada` dan `diubah_pada` bertipe `timestamptz` pada setiap tabel ber-PK `id`. Tabel berkunci gabungan (`pengguna_peran`, `kelas_dosen`, `cpl_profil_lulusan`, `cpmk_cpl`, `cpmk_metode_pembelajaran`, `rekap_cpmk_mk`, `rekap_cpl`) diperlakukan sebagai tabel penghubung tanpa kolom waktu; waktu yang relevan dicatat di kolom khusus (misalnya `divalidasi_pada`) atau di `log_audit`. `log_audit` hanya memiliki `dibuat_pada` karena tidak pernah diubah |
| Penghapusan | Data induk tidak dihapus fisik; kolom `aktif boolean` diubah menjadi `false` (SRS KF-DI-02) |
| Angka | Nilai dan bobot `numeric(5,2)`; persentase dan skor `numeric(7,2)`; hasil antara `numeric(10,4)` |
| Teks panjang | Bertipe `text`; kode dan nama bertipe `varchar` dengan panjang yang dicantumkan |
| Constraint khusus | Indeks unik parsial (`periode_akademik` satu aktif, `penugasan_kaprodi` satu aktif) dinyatakan di `schema.prisma` dengan preview feature `partialIndexes`, agar migrasi berikutnya tidak menghapusnya. CHECK dan pemicu yang tidak dapat dinyatakan di Prisma ditulis sebagai SQL manual di akhir migrasi awal (`prisma/migrations/*_awal/migration.sql`); bila constraint baru ditambahkan kemudian, tulis di migrasi baru yang dibuat dengan `prisma migrate dev --create-only` |

### 4.2 Tipe Enum

| Tipe | Nilai |
| --- | --- |
| `peran_global` | ADMIN, ADMIN_FAKULTAS, PENJAMIN_MUTU |
| `jenjang` | D3, D4, S1, S2, S3 |
| `semester` | GANJIL, GENAP, PENDEK |
| `status_mahasiswa` | AKTIF, CUTI, LULUS, KELUAR |
| `sifat_mk` | WAJIB, PILIHAN |
| `peran_pengampu` | UTAMA, ANGGOTA |
| `status_peserta` | AKTIF, MUNDUR |
| `aspek_cpl` | SIKAP, PENGETAHUAN, KETERAMPILAN_UMUM, KETERAMPILAN_KHUSUS |
| `status_keterkaitan` | DIUSULKAN, DISETUJUI, DITOLAK |
| `aturan_mengulang` | TERAKHIR, TERBAIK |
| `metode_bobot_cpl` | BOBOT, BOBOT_SKS |
| `status_nilai_kelas` | DRAF, DIAJUKAN, DIKEMBALIKAN, DIVERIFIKASI |
| `status_portofolio_mk` | DRAF, DIKUNCI |
| `status_portofolio_prodi` | DRAF, FINAL |
| `status_cqi` | DIRENCANAKAN, BERJALAN, SELESAI, DIBATALKAN |
| `level_dokumen` | MATA_KULIAH, PROGRAM_STUDI |
| `aksi_audit` | TAMBAH, UBAH, HAPUS, MASUK, AJUKAN, VERIFIKASI, KEMBALIKAN, KUNCI, FINALKAN, BUKA_KUNCI |

### 4.3 Diagram Relasi Entitas

Diagram berikut memuat entitas inti dan relasinya. Tabel referensi, pendukung, dan autentikasi tidak digambar; rinciannya ada di bagian 5–7.

```mermaid
erDiagram
    FAKULTAS ||--o{ PRODI : memiliki
    PRODI ||--o{ KURIKULUM : memiliki
    KURIKULUM ||--|| PARAMETER_PENILAIAN : memakai
    KURIKULUM ||--o{ PROFIL_LULUSAN : memiliki
    KURIKULUM ||--o{ CPL : memiliki
    KURIKULUM ||--o{ MATA_KULIAH : memiliki
    KURIKULUM ||--o{ MAHASISWA : diikuti
    CPL }o--o{ PROFIL_LULUSAN : "diturunkan dari"
    MATA_KULIAH ||--o{ CPMK : memiliki
    CPMK ||--o{ CPMK_CPL : ""
    CPL ||--o{ CPMK_CPL : ""
    MATA_KULIAH ||--o{ KELAS : dibuka
    PERIODE_AKADEMIK ||--o{ KELAS : ""
    KELAS ||--o{ KELAS_DOSEN : diampu
    DOSEN ||--o{ KELAS_DOSEN : ""
    KELAS ||--o{ KELAS_MAHASISWA : diikuti
    MAHASISWA ||--o{ KELAS_MAHASISWA : ""
    PENGGUNA ||--o| DOSEN : ""
    MATA_KULIAH ||--o{ PORTOFOLIO_MK : "per periode"
    PERIODE_AKADEMIK ||--o{ PORTOFOLIO_MK : ""
    PORTOFOLIO_MK ||--o{ KOMPONEN_PENILAIAN : memiliki
    CPMK ||--o{ KOMPONEN_PENILAIAN : "diukur oleh"
    KOMPONEN_PENILAIAN ||--o{ NILAI_KOMPONEN : ""
    KELAS_MAHASISWA ||--o{ NILAI_KOMPONEN : ""
    PORTOFOLIO_MK ||--o{ NILAI_CPMK_MAHASISWA : menghasilkan
    PORTOFOLIO_MK ||--o{ REKAP_CPMK_MK : menghasilkan
    PORTOFOLIO_MK ||--o{ CQI_MK : memiliki
    KURIKULUM ||--o{ PORTOFOLIO_PRODI : "per angkatan"
    PORTOFOLIO_PRODI ||--o{ REKAP_CPL_DETAIL : menghasilkan
    PORTOFOLIO_PRODI ||--o{ REKAP_CPL : menghasilkan
    PORTOFOLIO_PRODI ||--o{ CQI_PRODI : memiliki
    CPL ||--o{ REKAP_CPL : ""
```

Portofolio Program Studi tidak memiliki tabel nilai sendiri. Angka capaian CPL dibaca dari `nilai_cpmk_mahasiswa` dan `rekap_cpmk_mk` milik Portofolio Mata Kuliah berstatus DIKUNCI, lalu disaring per angkatan.

### 4.4 Data Contoh

`prisma/seed.ts` (`npx prisma db seed`) mengisi data untuk pengembangan dan bersifat idempoten (setiap baris dicari lewat kunci alaminya sebelum dibuat). Isinya: Telkom University, Fakultas Informatika, empat prodi (S1 Rekayasa Perangkat Lunak, S1 Informatika, S1 Teknologi Informasi, S1 Sains Data); periode 2025/2026 Genap (ditutup) dan 2026/2027 Ganjil (aktif); Admin (nama pengguna `ADMIN`) dan Penjamin Mutu (`PMUTU`) fiktif; 137 dosen asli dari `prisma/data-dosen.ts` beserta Kaprodi aktif setiap prodi (nama pengguna sama dengan kode dosen, NIP kosong; dosen yang tercantum di dua prodi ber-homebase di prodi pertama). Data akademik contoh berikut berada di S1 Informatika dan perannya dipegang dosen asli (Kaprodi MDS, koordinator ADF, DRI, DWM): Kurikulum 2024 (kode `IF-2024`) dengan parameter bawaan; PL-1 s.d. PL-3; CPL-01 dan CPL-02; tiga mata kuliah dengan CPMK sesuai contoh SRS 7.4 (keterkaitan DISETUJUI, porsi 100); 12 mahasiswa angkatan 2024; kelas (dua kelas paralel pada Sistem Informasi Manajemen), pengampu, peserta, koordinator; Portofolio Mata Kuliah berstatus DRAF beserta komponen penilaian; serta tabel referensi metode pembelajaran, teknik asesmen, dan jenis dokumen. Status `wajib` jenis dokumen bersifat sementara (PRD 12). Seluruh pengguna contoh masuk dengan nama penggunanya. Setiap pengguna contoh mendapat akun `credential` dengan satu kata sandi uji yang tercantum di `prisma/seed.ts`. Kata sandi uji ini sengaja tidak memenuhi KNF-05 agar mudah diingat (keputusan pemilik produk, 5 Desember 2026); karena itu akun contoh tidak pernah dibuat di produksi, dan menjalankan seed mengembalikan kata sandi akun contoh ke nilai tersebut. Nilai mahasiswa belum diisi.

## 5. Kamus Data: Organisasi, Akses, dan Akademik

Kolom `dibuat_pada` dan `diubah_pada` ada pada setiap tabel non-penghubung dan tidak diulang di bawah. Singkatan: PK = kunci primer, FK = kunci asing, UQ = unik, NN = wajib diisi.

### 5.1 `perguruan_tinggi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| nama | varchar(150) | NN |
| alamat | text | – |
| logo_path | varchar(255) | Lokasi berkas logo (folder `public/` atau bucket `document`) |
| aktif | boolean | NN, bawaan `true`; perguruan tinggi nonaktif tidak dapat dipilih untuk fakultas baru (KF-DI-01) |

### 5.2 `fakultas`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| perguruan_tinggi_id | integer | FK → perguruan_tinggi, NN |
| kode | varchar(20) | UQ, NN |
| nama | varchar(150) | NN |
| aktif | boolean | Bawaan `true` |

### 5.3 `prodi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| fakultas_id | integer | FK → fakultas, NN |
| kode | varchar(20) | UQ, NN |
| nama | varchar(150) | NN |
| jenjang | jenjang | NN |
| aktif | boolean | Bawaan `true` |

### 5.4 `periode_akademik`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| tahun_ajaran | varchar(9) | NN, format `2026/2027` |
| semester | semester | NN |
| tanggal_mulai | date | NN |
| tanggal_selesai | date | NN, ≥ tanggal_mulai |
| tenggat_nilai | date | Dipakai notifikasi tenggat (KF-PDK-04) |
| aktif | boolean | Paling banyak satu periode aktif |
| ditutup | boolean | Bawaan `false`; `true` membuat data periode hanya dapat dibaca |

Ketentuan periode (KF-DI-06, keputusan pemilik produk 5 Desember 2026): "membuka" periode berarti menjadikannya periode aktif; periode aktif sebelumnya otomatis berhenti aktif dalam transaksi yang sama. "Menutup" bersifat permanen: periode yang ditutup tidak dapat dibuka kembali, diubah, atau dijadikan aktif. Periode yang sedang aktif tidak dapat ditutup; periode lain harus dijadikan aktif lebih dulu. Tahun ajaran ditulis `AAAA/AAAA` dengan tahun kedua satu tahun setelah tahun pertama.

UQ(tahun_ajaran, semester).

### 5.5 `pengguna`

Tabel ini juga berfungsi sebagai model *user* Better Auth (bagian 7.16). Hash kata sandi disimpan Better Auth di tabel `akun_auth`, bukan di tabel ini.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| nama | varchar(150) | NN (field `name` Better Auth) |
| nama_pengguna | varchar(20) | UQ, NN; huruf kapital dan angka 2–20 karakter; kode dosen bagi dosen, nama khusus (misalnya ADMIN) bagi akun lain; dipakai untuk masuk (KF-AUT-01) |
| surel | varchar(150) | UQ, NN, huruf kecil (field `email` Better Auth); hanya kunci internal, tidak ditampilkan dan tidak dipakai untuk masuk atau mengirim surel |
| surel_terverifikasi | boolean | Bawaan `false` (field `emailVerified` Better Auth) |
| foto | varchar(255) | Opsional (field `image` Better Auth) |
| aktif | boolean | Bawaan `true`; pengguna nonaktif tidak dapat masuk |
| gagal_masuk | smallint | Bawaan 0; direset setelah berhasil masuk |
| terkunci_sampai | timestamptz | Diisi setelah 5 kali gagal masuk (KF-AUT-02) |
| terakhir_masuk | timestamptz | – |

### 5.6 `pengguna_peran`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| pengguna_id | integer | PK, FK → pengguna |
| peran | peran_global | PK |
| fakultas_id | integer | FK → fakultas; diisi untuk ADMIN_FAKULTAS dan PENJAMIN_MUTU berlingkup fakultas |
| berlaku_sampai | date | Untuk asesor tamu dengan akses terbatas |

### 5.7 `dosen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| pengguna_id | integer | FK → pengguna, UQ, NN |
| kode | varchar(10) | UQ, NN; kode dosen (misalnya JTI), huruf kapital dan angka 2–10 karakter; sama dengan `pengguna.nama_pengguna` dan menjadi kunci impor dosen pengampu |
| nip | varchar(30) | UQ; opsional |
| nidn | varchar(20) | – |
| nama | varchar(150) | NN |
| prodi_id | integer | FK → prodi (homebase) |
| aktif | boolean | Bawaan `true` |

### 5.8 `mahasiswa`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| nim | varchar(20) | UQ, NN, kunci impor |
| nama | varchar(150) | NN |
| prodi_id | integer | FK → prodi, NN |
| kurikulum_id | integer | FK → kurikulum, NN |
| angkatan | smallint | NN, misalnya 2024 |
| status | status_mahasiswa | Bawaan AKTIF |

Indeks (kurikulum_id, angkatan) untuk rekapitulasi CPL.

### 5.9 `penugasan_kaprodi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| dosen_id | integer | FK → dosen, NN |
| prodi_id | integer | FK → prodi, NN |
| tanggal_mulai | date | NN |
| tanggal_selesai | date | Kosong berarti masih menjabat |

Indeks unik parsial pada prodi_id untuk baris dengan tanggal_selesai kosong (KF-AUT-08), ditulis sebagai SQL manual di migrasi.

### 5.10 `mata_kuliah`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kurikulum_id | integer | FK → kurikulum, NN |
| kode | varchar(20) | NN |
| nama | varchar(150) | NN |
| sks | smallint | NN, 1–24 |
| semester_ke | smallint | NN, 1–14 |
| sifat | sifat_mk | Bawaan WAJIB |
| aktif | boolean | Bawaan `true` |

UQ(kurikulum_id, kode).

### 5.11 `kelas`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| mata_kuliah_id | integer | FK → mata_kuliah, NN |
| periode_akademik_id | integer | FK → periode_akademik, NN |
| kode_kelas | varchar(20) | NN, misalnya `SE-48-01` |
| status_nilai | status_nilai_kelas | Bawaan DRAF |
| catatan_analisis | text | Catatan dosen pengampu (KF-PMK-11) |
| catatan_pengembalian | text | Wajib saat status DIKEMBALIKAN |
| diajukan_pada | timestamptz | – |
| diverifikasi_pada | timestamptz | – |
| diverifikasi_oleh | integer | FK → pengguna |

UQ(mata_kuliah_id, periode_akademik_id, kode_kelas).

### 5.12 `kelas_dosen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| kelas_id | integer | PK, FK → kelas (hapus berantai) |
| dosen_id | integer | PK, FK → dosen |
| peran | peran_pengampu | Bawaan UTAMA |

### 5.13 `kelas_mahasiswa`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kelas_id | integer | FK → kelas, NN |
| mahasiswa_id | integer | FK → mahasiswa, NN |
| status | status_peserta | Bawaan AKTIF |

UQ(kelas_id, mahasiswa_id).

### 5.14 `penugasan_koordinator`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| mata_kuliah_id | integer | FK → mata_kuliah, NN |
| periode_akademik_id | integer | FK → periode_akademik, NN |
| dosen_id | integer | FK → dosen, NN |

UQ(mata_kuliah_id, periode_akademik_id).

## 6. Kamus Data: Kurikulum OBE

### 6.1 `kurikulum`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| prodi_id | integer | FK → prodi, NN |
| kode | varchar(20) | UQ, NN, misalnya `IF-2024`; kunci impor `kode_kurikulum` (SRS 9.2) |
| nama | varchar(100) | NN, misalnya "Kurikulum 2024" |
| tahun_penerapan | smallint | NN |
| aktif | boolean | Bawaan `true` |

### 6.2 `parameter_penilaian`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kurikulum_id | integer | FK → kurikulum, UQ, NN |
| standar_capaian | numeric(5,2) | Nilai S, bawaan 75 |
| batas_nilai_cpmk | numeric(5,2) | Nilai T, bawaan 60 |
| aturan_mengulang | aturan_mengulang | Bawaan TERAKHIR |
| metode_bobot_cpl | metode_bobot_cpl | Bawaan BOBOT |

### 6.3 `profil_lulusan`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kurikulum_id | integer | FK → kurikulum, NN |
| kode | varchar(20) | NN, misalnya `PL-1` |
| nama | varchar(150) | NN |
| deskripsi | text | – |

UQ(kurikulum_id, kode).

### 6.4 `cpl`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kurikulum_id | integer | FK → kurikulum, NN |
| kode | varchar(20) | NN, misalnya `CPL-01` |
| rumusan | text | NN |
| aspek | aspek_cpl | NN |
| urutan | smallint | Urutan tampil |
| aktif | boolean | Bawaan `true` |

UQ(kurikulum_id, kode).

### 6.5 `cpl_profil_lulusan`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| cpl_id | integer | PK, FK → cpl (hapus berantai) |
| profil_lulusan_id | integer | PK, FK → profil_lulusan |

### 6.6 `cpmk`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| mata_kuliah_id | integer | FK → mata_kuliah, NN |
| kode | varchar(20) | NN, misalnya `CPMK-011` |
| rumusan | text | NN |
| bobot | numeric(5,2) | NN, 0 < bobot ≤ 100; jumlah per mata kuliah = 100 diperiksa di modul `kurikulum` |
| urutan | smallint | Urutan tampil |
| aktif | boolean | Bawaan `true` |

UQ(mata_kuliah_id, kode).

### 6.7 `cpmk_cpl`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| cpmk_id | integer | PK, FK → cpmk |
| cpl_id | integer | PK, FK → cpl |
| porsi | numeric(5,2) | p(c,j) pada SRS AB-10, dalam persen; bawaan 100; CHECK 1–100; diisi Koordinator saat mengusulkan; jumlah porsi satu CPMK tidak dibatasi |
| status | status_keterkaitan | Bawaan DIUSULKAN |
| catatan | text | Wajib bila DITOLAK |
| diusulkan_oleh | integer | FK → pengguna |
| divalidasi_oleh | integer | FK → pengguna |
| divalidasi_pada | timestamptz | – |

Pemicu basis data (SQL manual di migrasi) memastikan `cpl.kurikulum_id` sama dengan `mata_kuliah.kurikulum_id` milik CPMK. Batasan `CHECK (porsi BETWEEN 1 AND 100)` juga ditulis sebagai SQL manual di migrasi.

### 6.8 `ref_metode_pembelajaran`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| nama | varchar(100) | UQ, NN, misalnya Ceramah, Praktikum, Studi kasus |
| aktif | boolean | Bawaan `true` |

### 6.9 `cpmk_metode_pembelajaran`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| cpmk_id | integer | PK, FK → cpmk (hapus berantai) |
| metode_pembelajaran_id | integer | PK, FK → ref_metode_pembelajaran |

### 6.10 `ref_teknik_asesmen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| nama | varchar(100) | UQ, NN, misalnya Tugas individu, Kuis, UTS, UAS |
| aktif | boolean | Bawaan `true` |

## 7. Kamus Data: Portofolio, Pendukung, dan Autentikasi

### 7.1 `portofolio_mk`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| mata_kuliah_id | integer | FK → mata_kuliah, NN |
| periode_akademik_id | integer | FK → periode_akademik, NN |
| status | status_portofolio_mk | Bawaan DRAF |
| analisis_singkat | text | Bagian 4 templat |
| standar_capaian | numeric(5,2) | Salinan S saat dikunci |
| batas_nilai_cpmk | numeric(5,2) | Salinan T saat dikunci |
| dikunci_pada | timestamptz | – |
| dikunci_oleh | integer | FK → pengguna |

UQ(mata_kuliah_id, periode_akademik_id).

### 7.2 `komponen_penilaian`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_mk_id | integer | FK → portofolio_mk, NN |
| cpmk_id | integer | FK → cpmk, NN |
| teknik_asesmen_id | integer | FK → ref_teknik_asesmen, NN |
| nama | varchar(100) | NN, misalnya "Tugas Individu 1" |
| indikator | text | Indikator penilaian |
| bobot | numeric(5,2) | NN, bobot terhadap nilai akhir; jumlah per CPMK = bobot CPMK (KF-PMK-05) |
| urutan | smallint | Urutan kolom pada tabel nilai |

### 7.3 `nilai_komponen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| komponen_penilaian_id | integer | FK → komponen_penilaian (hapus berantai), NN |
| kelas_mahasiswa_id | integer | FK → kelas_mahasiswa, NN |
| nilai | numeric(5,2) | NN, CHECK 0–100 |
| diinput_oleh | integer | FK → pengguna |

UQ(komponen_penilaian_id, kelas_mahasiswa_id).

### 7.4 `nilai_cpmk_mahasiswa`

Hasil AB-02. Kolom mahasiswa_id disalin dari kelas_mahasiswa agar kueri per angkatan tidak perlu menggabungkan tabel kelas.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_mk_id | integer | FK → portofolio_mk, NN |
| cpmk_id | integer | FK → cpmk, NN |
| kelas_mahasiswa_id | integer | FK → kelas_mahasiswa, NN |
| mahasiswa_id | integer | FK → mahasiswa, NN |
| nilai | numeric(10,4) | Nilai CPMK mahasiswa |
| mencapai | boolean | nilai ≥ T |

UQ(portofolio_mk_id, cpmk_id, mahasiswa_id); indeks (cpmk_id, mahasiswa_id).

### 7.5 `rekap_cpmk_mk`

Hasil AB-03 sampai AB-05 untuk gabungan seluruh kelas. Tampilan per kelas dihitung langsung dari `nilai_cpmk_mahasiswa`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| portofolio_mk_id | integer | PK, FK → portofolio_mk |
| cpmk_id | integer | PK, FK → cpmk |
| kode_cpmk | varchar(20) | Salinan saat dikunci |
| bobot | numeric(5,2) | Salinan bobot CPMK saat dikunci; dipakai AB-10 |
| jumlah_mahasiswa | integer | M |
| rata_rata | numeric(10,4) | AB-03 |
| persen_capaian | numeric(7,2) | AB-04 |
| tercapai | boolean | AB-05 |

### 7.6 `cqi_mk`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_mk_id | integer | FK → portofolio_mk, NN |
| cpmk_id | integer | FK → cpmk; kosong untuk masalah umum |
| masalah | text | NN |
| rencana_perbaikan | text | NN |
| penanggung_jawab | varchar(150) | NN |
| jadwal_implementasi | varchar(100) | NN, misalnya "Semester depan" |
| status | status_cqi | Bawaan DIRENCANAKAN |
| catatan_tindak_lanjut | text | Diisi pada periode berikutnya |
| cqi_asal_id | integer | FK → cqi_mk; rencana periode sebelumnya yang ditindaklanjuti (KF-PMK-14) |

### 7.7 `portofolio_prodi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| prodi_id | integer | FK → prodi, NN |
| kurikulum_id | integer | FK → kurikulum, NN |
| angkatan | smallint | NN |
| periode_akademik_id | integer | FK → periode_akademik (periode pelaporan), NN |
| status | status_portofolio_prodi | Bawaan DRAF |
| penyebab_utama | text | Bagian 5 templat |
| keterangan_tambahan | text | Bagian 5 templat |
| kesimpulan | text | Bagian 7, dibangkitkan AB-13 lalu dapat disunting |
| alasan_pengecualian | text | Wajib bila difinalkan dengan mata kuliah kontributor belum dikunci |
| standar_capaian | numeric(5,2) | Salinan S saat difinalkan |
| dibuat_oleh | integer | FK → pengguna |
| difinalkan_pada | timestamptz | – |
| difinalkan_oleh | integer | FK → pengguna |

UQ(kurikulum_id, angkatan, periode_akademik_id).

### 7.8 `rekap_cpl_detail`

Satu baris per CPMK kontributor pada bagian 4 templat (AB-09 dan AB-10).

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_prodi_id | integer | FK → portofolio_prodi (hapus berantai), NN |
| cpl_id | integer | FK → cpl, NN |
| cpmk_id | integer | FK → cpmk, NN |
| mata_kuliah_id | integer | FK → mata_kuliah, NN |
| jumlah_mahasiswa | integer | \|I(A)\| |
| rata_rata | numeric(10,4) | AB-09 |
| bobot_efektif | numeric(10,4) | e(c,j) = skor maksimum (AB-10, termasuk porsi) |
| skor | numeric(10,4) | AB-10 |

UQ(portofolio_prodi_id, cpl_id, cpmk_id).

### 7.9 `rekap_cpl`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| portofolio_prodi_id | integer | PK, FK → portofolio_prodi (hapus berantai) |
| cpl_id | integer | PK, FK → cpl |
| total_skor | numeric(10,4) | Jumlah skor |
| total_maks | numeric(10,4) | Jumlah bobot efektif |
| persen | numeric(7,2) | AB-11 |
| tercapai | boolean | AB-12; kosong berarti belum diukur |

### 7.10 `cqi_prodi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_prodi_id | integer | FK → portofolio_prodi, NN |
| cpl_id | integer | FK → cpl, NN |
| masalah_utama | text | NN |
| rencana_tindakan | text | NN |
| penanggung_jawab | varchar(150) | NN |
| waktu_pelaksanaan | varchar(100) | NN |
| status | status_cqi | Bawaan DIRENCANAKAN |
| catatan_tindak_lanjut | text | Catatan pelaksanaan rencana perbaikan |

Tindak lanjut rencana perbaikan program studi (keputusan pemilik produk, 7 Desember 2026): Kaprodi memperbarui `status` dan `catatan_tindak_lanjut` satu baris pada portofolio pemiliknya sendiri, baik Draf maupun Final dan baik periode pelaporan terbuka maupun ditutup. Kolom lain tetap hanya dapat diubah selama Draf dan periode terbuka. Pembaruan memakai pemeriksaan KONFLIK `diubah_pada` dan dicatat sebagai UBAH `cqi_prodi`. Status inilah yang dibaca dasbor Kaprodi (CQI belum selesai) dan pengingat CQI jatuh tempo (7.14); PDF Final yang sudah tersimpan tidak ikut berubah.

### 7.11 `ref_jenis_dokumen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| kode | varchar(30) | UQ, NN, misalnya `RPS`, `RUBRIK`, `NOTULEN_CPL` |
| nama | varchar(150) | NN |
| level | level_dokumen | NN |
| wajib | boolean | Bawaan `false` |
| dibangkitkan_sistem | boolean | `true` untuk daftar nilai, rekap nilai CPMK, matriks CPL–CPMK–MK |

### 7.12 `dokumen`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| jenis_dokumen_id | integer | FK → ref_jenis_dokumen, NN |
| portofolio_mk_id | integer | FK → portofolio_mk |
| portofolio_prodi_id | integer | FK → portofolio_prodi |
| kelas_id | integer | FK → kelas; diisi bila dokumen milik satu kelas |
| nama_berkas | varchar(255) | NN, nama asli |
| kunci_penyimpanan | varchar(500) | NN, kunci objek di bucket `document` |
| tipe_mime | varchar(100) | NN |
| ukuran_bita | integer | NN, ≤ 20 MB |
| diunggah_oleh | integer | FK → pengguna, NN |

CHECK tepat satu dari portofolio_mk_id dan portofolio_prodi_id terisi (SQL manual di migrasi).

### 7.13 `catatan_tinjauan`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| portofolio_mk_id | integer | FK → portofolio_mk |
| portofolio_prodi_id | integer | FK → portofolio_prodi |
| pengguna_id | integer | FK → pengguna, NN |
| isi | text | NN |

CHECK tepat satu dari portofolio_mk_id dan portofolio_prodi_id terisi (SQL manual di migrasi).

Ketentuan catatan tinjauan (KF-PDK-05, keputusan pemilik produk 7 Desember 2026; `src/server/modules/audit/review.ts`):

1. Penulis sesuai matriks 9.3 dan lingkup perannya: Koordinator Mata Kuliah, Kaprodi, dan Penjamin Mutu pada Portofolio Mata Kuliah; Kaprodi dan Penjamin Mutu pada Portofolio Program Studi.
2. Catatan boleh ditulis pada semua status portofolio (Draf, Dikunci, Final) dan pada periode yang ditutup, karena catatan bukan isi portofolio.
3. Catatan hanya dapat ditambah (maksimal 5.000 karakter); tidak dapat diubah atau dihapus. Ralat ditulis sebagai catatan baru. Penambahan dicatat sebagai TAMBAH `catatan_tinjauan` di log audit, dan peran penulis yang ditampilkan diambil dari `peran_aktif` entri itu (kolom peran tidak ditambahkan ke tabel).
4. Semua peran yang dapat membuka portofolio dapat membaca catatannya pada bagian "Catatan Tinjauan" (di luar bagian templat SRS 4), terbaru lebih dulu. Catatan tidak dicetak di PDF, XLSX, maupun ZIP dan tidak memicu notifikasi.

### 7.14 `notifikasi`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | integer | PK |
| pengguna_id | integer | FK → pengguna, NN |
| judul | varchar(150) | NN |
| isi | text | – |
| tautan | varchar(255) | Rute tujuan pada antarmuka |
| dibaca_pada | timestamptz | Kosong berarti belum dibaca |

Ketentuan notifikasi (KF-PDK-04, keputusan pemilik produk 7 Desember 2026; modul `src/server/modules/notifications/`):

| Peristiwa | Penerima | Kapan |
| --- | --- | --- |
| Tenggat input nilai | Dosen pengampu kelas periode aktif yang nilainya Draf atau Dikembalikan | H-7 (sisa 2–7 hari) dan H-1 (sisa 0–1 hari) sebelum `periode_akademik.tenggat_nilai` |
| Kelas diajukan | Koordinator Mata Kuliah | Saat `ajukanKelas` |
| Kelas dikembalikan | Dosen pengampu kelas itu, beserta catatannya | Saat `kembalikanKelas` |
| Portofolio dikunci | Seluruh dosen pengampu mata kuliah itu pada periodenya dan Kaprodi aktif program studinya | Saat penguncian |
| CQI jatuh tempo | Koordinator Mata Kuliah periode aktif (atau periode portofolio bila belum ditugaskan); Kaprodi aktif untuk rencana perbaikan program studi | Sekali, saat periode tepat sesudah periode portofolio menjadi aktif dan rencananya masih Direncanakan atau Berjalan. Kolom jadwal CQI berupa teks bebas sehingga tidak dipakai sebagai tanggal |

1. Pelaku aksi tidak menerima notifikasi atas aksinya sendiri; pengguna nonaktif dilewati.
2. Notifikasi peristiwa ditulis di transaksi yang sama dengan aksinya. Surel notifikasi dimatikan sejak SDD 1.60 karena akun tidak memiliki surel: `catatNotifikasi` selalu mengembalikan daftar surel kosong, sehingga jalur pengiriman setelah transaksi (`after()` Next.js) tidak mengirim apa pun. Pembuatan notifikasi tidak dicatat terpisah di log audit karena merupakan keluaran Sistem dari aksi yang sudah tercatat (atau dari proses terjadwal); penandaan dibaca dicatat sebagai UBAH `notifikasi`.
3. Pengingat terjadwal dijalankan sekali sehari oleh `GET /api/cron/notifikasi` (10.3) dan idempoten: judul memuat identitas objek dan tahapnya, dan judul yang sama tidak dibuat ulang untuk penerima yang sama. Rentang sisa hari membuat pengingat tetap terkirim bila penjadwal terlewat sehari.
4. Surel berisi isi notifikasi dan tautan absolut dari `BETTER_AUTH_URL`.
5. UI-02: lonceng di kepala setiap halaman menampilkan 20 notifikasi terbaru dan jumlah belum dibaca; membuka notifikasi menandainya dibaca lalu menuju tautannya, dan tersedia "Tandai semua dibaca".

### 7.15 `log_audit`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | bigint | PK |
| pengguna_id | integer | FK → pengguna; kosong untuk proses sistem |
| peran_aktif | varchar(80) | Peran dan lingkup saat aksi dilakukan |
| aksi | aksi_audit | NN |
| nama_tabel | varchar(60) | NN |
| id_rekaman | integer | NN |
| data_sebelum | jsonb | – |
| data_sesudah | jsonb | – |
| alasan | text | Wajib untuk KEMBALIKAN dan BUKA_KUNCI |
| alamat_ip | inet | – |
| fakultas_id | integer | Lingkup objek yang diubah; tanpa FK agar log tetap utuh bila fakultas dihapus |
| prodi_id | integer | Lingkup objek yang diubah; tanpa FK. CHECK: bila terisi, `fakultas_id` juga terisi |
| dibuat_pada | timestamptz | NN |

Indeks (nama_tabel, id_rekaman), (pengguna_id, dibuat_pada), (fakultas_id, dibuat_pada), (prodi_id, dibuat_pada), dan (dibuat_pada). Kolom lingkup ditambahkan pada migrasi `log_audit_lingkup` (keputusan pemilik produk, 6 Desember 2026) agar Kaprodi serta Admin dan Penjamin Mutu fakultas dapat membaca log sesuai lingkupnya (9.3); entri yang dibuat sebelum migrasi itu tidak berlingkup dan tidak dapat diisi ulang karena tabel ini hanya dapat ditambah. Tabel ini hanya dapat ditambah (KF-PDK-02). Aplikasi terhubung ke Neon dengan peran pemilik basis data, sehingga pencabutan hak tidak berlaku; larangan ditegakkan dengan pemicu `log_audit_tolak_ubah_hapus` (BEFORE UPDATE OR DELETE, per baris) dan `log_audit_tolak_truncate` (BEFORE TRUNCATE) yang memanggil fungsi `log_audit_tolak_perubahan()` dan menghasilkan galat SQLSTATE 42501. Pemicu ini juga berlaku bagi pemilik, sehingga pembersihan log hanya dapat dilakukan dengan menonaktifkan pemicu secara sadar oleh pengelola basis data.

### 7.16 Tabel Autentikasi Better Auth

Better Auth dikonfigurasi dengan adapter Prisma, ID numerik, dan pemetaan nama model berikut. Nama field mengikuti skema bawaan Better Auth versi yang terpasang; kolom basis data dipetakan ke nama Indonesia dengan `@map`.

| Model Better Auth | Tabel | Isi |
| --- | --- | --- |
| user | `pengguna` (bagian 5.5) | Identitas pengguna |
| session | `sesi` | Token sesi, waktu kedaluwarsa, alamat IP, agen pengguna, pengguna_id |
| account | `akun_auth` | Penyedia (`credential`), hash kata sandi (Argon2id), pengguna_id |
| verification | `verifikasi` | Token atur ulang kata sandi beserta waktu kedaluwarsa |

Pemetaan field Better Auth 1.7 ke kolom (semua waktu bertipe `timestamptz`):

| Tabel | Field → kolom |
| --- | --- |
| `pengguna` | `name` → `nama`, `email` → `surel`, `emailVerified` → `surel_terverifikasi`, `image` → `foto`, `createdAt` → `dibuat_pada`, `updatedAt` → `diubah_pada` |
| `sesi` | `token` → `token` (UQ), `expiresAt` → `kedaluwarsa_pada`, `ipAddress` → `alamat_ip`, `userAgent` → `agen_pengguna`, `userId` → `pengguna_id`, `createdAt`/`updatedAt` → `dibuat_pada`/`diubah_pada` |
| `akun_auth` | `accountId` → `id_akun`, `providerId` → `id_penyedia`, `userId` → `pengguna_id`, `accessToken` → `token_akses`, `refreshToken` → `token_penyegaran`, `idToken` → `token_id`, `accessTokenExpiresAt` → `token_akses_kedaluwarsa_pada`, `refreshTokenExpiresAt` → `token_penyegaran_kedaluwarsa_pada`, `scope` → `cakupan`, `password` → `hash_kata_sandi`, `createdAt`/`updatedAt` → `dibuat_pada`/`diubah_pada` |
| `verifikasi` | `identifier` → `pengenal` (indeks), `value` → `nilai`, `expiresAt` → `kedaluwarsa_pada`, `createdAt`/`updatedAt` → `dibuat_pada`/`diubah_pada` |

Kunci asing `pengguna_id` pada `sesi` dan `akun_auth` memakai aksi hapus `CASCADE` sesuai skema bawaan Better Auth; ini tidak berdampak karena pengguna tidak pernah dihapus fisik, hanya dinonaktifkan. Indeks `pengguna_id` pada kedua tabel mengikuti indeks bawaan Better Auth.

Ketentuan konfigurasi:

1. Pendaftaran mandiri dimatikan; akun dibuat oleh Admin. Admin mengisi kata sandi awal saat menambah dosen dan dapat menetapkan kata sandi baru dari tabel dosen (`aturKataSandiDosen`); modul layanan menulis hash Argon2id ke akun `credential` (accountId = id pengguna), mencabut seluruh sesi dosen itu, membuka penguncian, dan mencatat log audit tanpa nilai kata sandi. Surel akun baru diisi acak berdomain `.invalid` (keputusan pemilik produk, 7 Desember 2026).
2. Hash dan verifikasi kata sandi memakai Argon2id (`@node-rs/argon2`) melalui opsi hash kustom Better Auth, dengan parameter OWASP: memori 19 MiB, 2 iterasi, paralelisme 1 (`src/server/security/auth/credentials/argon2-options.ts`). Hash yang rusak diperlakukan sebagai kata sandi salah.
3. Masa sesi berakhir setelah 120 menit tanpa aktivitas (KF-AUT-10) dan diperpanjang paling cepat tiap 60 detik. Server Component tidak dapat menulis cookie, sehingga perpanjangan dilakukan komponen klien `PenjagaSesi` yang memanggil `/api/auth/get-session` saat pindah halaman dan saat tab kembali aktif (dibatasi tiap 60 detik); bila sesi sudah berakhir, pengguna dialihkan ke `/masuk`.
4. Penguncian akun (KF-AUT-02) memakai *hook* Better Auth: *hook* sebelum `/sign-in/email` menolak akun yang `terkunci_sampai`-nya belum lewat sebelum kata sandi diperiksa; *hook* sesudahnya menambah `gagal_masuk` secara atomik pada galat `INVALID_EMAIL_OR_PASSWORD` dan mengunci 15 menit pada kegagalan ke-5 (penghitung kembali ke 0). Masuk yang berhasil mengosongkan penghitung, mengisi `terakhir_masuk`, dan mencatat `log_audit` aksi MASUK dalam satu transaksi. Aturannya berupa fungsi murni di `src/server/security/auth/login/lockout.ts`.
5. Pengguna nonaktif ditolak oleh *hook* basis data `session.create.before` (setelah kata sandi benar) dan oleh `wajibSesi()` pada setiap permintaan.
6. Kebijakan kata sandi KNF-05 (8–128 karakter, berisi huruf dan angka, `src/lib/validation/password.ts`) diperiksa di formulir Admin (skema Zod) dan di *hook* sebelum `/change-password`.
7. Atur ulang kata sandi lewat surel tidak dipakai (KF-AUT-03 v1.2): pengguna yang lupa kata sandi menghubungi Admin (butir 1).
8. Titik akhir `/update-user`, `/change-email`, `/delete-user`, `/request-password-reset`, dan `/reset-password` dimatikan karena nama, nama pengguna, dan kata sandi dikelola Admin.
9. Pembatas laju bawaan Better Auth (memori proses) dengan aturan khusus: `/sign-in/email` 10 permintaan per 60 detik.
10. Modul surel SMTP (`src/server/infra/email.ts`) tetap ada tetapi tidak dipanggil sejak SDD 1.60.
11. Aksi formulir (`src/app/(auth)/actions.ts`) mengembalikan bentuk hasil 10.1; galat Better Auth diterjemahkan ke pesan berbahasa Indonesia di `src/server/security/auth/login/messages.ts`.
12. Isian masuk hanya menerima nama pengguna (KF-AUT-01 v1.2): isian dibesarkan hurufnya lalu dicari pada `pengguna.nama_pengguna`, dan surel internal pengguna itu yang dikirim ke `/sign-in/email` (`src/server/security/auth/login/identity.ts`). Nama yang tidak dikenal diganti surel berdomain `.invalid` sehingga pesan galat dan lama prosesnya sama dengan kata sandi salah. Penguncian, pembatas laju, dan log audit tetap berlaku karena seluruhnya melewati `/sign-in/email`. `nama_pengguna` juga dibawa ke sesi sebagai *additional field* Better Auth dan ditampilkan di menu akun.
13. Pengguna yang sudah masuk mengubah kata sandinya sendiri di `/akun/kata-sandi` (KF-AUT-11) tanpa melalui `/change-password` Better Auth: `ubahKataSandiSendiri` memverifikasi kata sandi saat ini dengan Argon2id di luar transaksi, lalu dalam satu transaksi menulis hash baru (`simpanKataSandi`, dipakai juga oleh butir 1), menghapus sesi lain milik pengguna kecuali sesi yang sedang dipakai, dan mencatat log audit. Kata sandi saat ini yang salah tidak menambah penghitung penguncian KF-AUT-02 karena pengguna sudah terautentikasi.

## 8. Rancangan Perhitungan dan Pembekuan Hasil

Rumus AB-01 sampai AB-13 diimplementasikan sebagai fungsi murni di `src/lib/calculations/` menggunakan pustaka `decimal.js`. Nilai `Decimal` dari Prisma dikonversi ke `decimal.js` sebelum dihitung. Modul layanan mengambil data dari basis data, memanggil fungsi tersebut, lalu menyimpan hasilnya dalam satu transaksi interaktif Prisma (`prisma.$transaction(async (tx) => …)`).

### 8.1 Antarmuka Fungsi Perhitungan

Berkas: `desimal.ts` (konversi dan pembulatan), `mata-kuliah.ts` (AB-01 s.d. AB-06), `program-studi.ts` (AB-09 s.d. AB-12), `kesimpulan.ts` (AB-13), diekspor ulang lewat `index.ts`. Tipe `Decimal` adalah kelas `decimal.js`.

```typescript
// Konversi Prisma.Decimal/number/string → Decimal (lewat toString agar presisi utuh)
keDesimal(nilai: Decimal.Value | { toString(): string }): Decimal
// KF-HIT-06: pembulatan tampilan 2 desimal, ROUND_HALF_UP; tidak dipakai untuk hasil antara
bulatkan(nilai: Decimal, digit = 2): Decimal

// AB-01 / KF-OBE-05: jumlah bobot CPMK satu mata kuliah = 100
periksaBobotCpmk(bobotCpmk: Decimal[]): { valid: boolean; jumlah: Decimal }
// AB-01 / KF-PMK-05: setiap CPMK punya komponen dan Σ bobot komponen = bobot CPMK; [] berarti valid
periksaBobotKomponen(cpmk: { id: number; kode: string; bobot: Decimal }[], komponen: { cpmkId: number; bobot: Decimal }[]):
  { cpmkId; kodeCpmk; bobotCpmk; jumlahBobotKomponen; jenis: 'TANPA_KOMPONEN' | 'JUMLAH_TIDAK_SAMA' }[]

// AB-02: nilai CPMK satu mahasiswa dari komponen yang sudah dinilai; null bila tanpa komponen atau Σ bobot = 0
hitungNilaiCpmk(komponen: { nilai: Decimal; bobot: Decimal }[]): Decimal | null

// AB-03 s.d. AB-05: rekap satu CPMK; nilai null (belum ada nilai CPMK) diabaikan sehingga M hanya
// menghitung mahasiswa yang memiliki nilai; bila M = 0 seluruh hasil null
hitungRekapCpmk(nilaiCpmk: (Decimal | null)[], batasNilai: Decimal, standar: Decimal):
  { jumlahMahasiswa: number; rataRata: Decimal | null; persenCapaian: Decimal | null; tercapai: boolean | null }
// AB-04: N ≥ T
mencapaiCpmk(nilaiCpmk: Decimal, batasNilai: Decimal): boolean

// AB-06: pemeriksaan silang nilai akhir
hitungNilaiAkhir(nilaiCpmk: { nilai: Decimal; bobot: Decimal }[]): Decimal

// AB-09 / 8.4: gabungan rata-rata beberapa portofolio, tertimbang jumlah mahasiswa
gabungRataRata(bagian: { jumlahMahasiswa: number; rataRata: Decimal }[]): { jumlahMahasiswa: number; rataRata: Decimal | null }

// AB-10: bobot efektif e(c,j) = bobotCpmk [× sks bila BOBOT_SKS] × porsi / 100
hitungBobotEfektif(bobotCpmk: Decimal, sks: number, metode: 'BOBOT' | 'BOBOT_SKS', porsi: Decimal): Decimal
// AB-10: Skor(c,j) = rataRata × e / 100 (disimpan ke rekap_cpl_detail.skor)
hitungSkorKontributor(rataRata: Decimal, bobotEfektif: Decimal): Decimal

// AB-10 s.d. AB-12: capaian satu CPL; kontributor dengan rataRata null (tanpa data) tidak dihitung;
// bila tidak ada kontributor berdata, persen dan tercapai null ("belum diukur")
hitungCapaianCpl(kontributor: { rataRata: Decimal | null; bobotEfektif: Decimal }[], standar: Decimal):
  { skor: (Decimal | null)[]; totalSkor: Decimal; totalMaks: Decimal; persen: Decimal | null; tercapai: boolean | null }

// AB-13: kalimat kesimpulan; standar ditulis dengan koma desimal; RangeError bila jumlah tidak masuk akal
susunKesimpulan(jumlahDiukur: number, jumlahTercapai: number, standar: Decimal): string
```

Kasus uji wajib:

| Kasus | Masukan | Hasil yang diharapkan |
| --- | --- | --- |
| CPL-02 (SRS 7.4) | (bobot 40, rata-rata 87,5), (30; 66,67), (30; 50), S = 75 | skor 35; 20; 15, total 70 dari 100, persen 70, belum tercapai |
| Nilai akhir MK | CPMK-1 bobot 30 nilai 78, CPMK-2 bobot 70 nilai 74 | 75,2 |
| Bobot efektif dengan porsi | bobot 40, SKS 3, porsi 50 | metode BOBOT: 20; metode BOBOT_SKS: 60 |
| Bobot efektif porsi bawaan | bobot 40, SKS 3, porsi 100 | metode BOBOT: 40; metode BOBOT_SKS: 120 |
| Nilai CPMK mahasiswa | Tugas 1 (w 15) = 80, Tugas 2 (w 15) = 70 | 75 |
| Tanpa mahasiswa | M = 0 | rata-rata dan persen kosong, tidak membagi dengan nol |
| CPL tanpa kontributor | daftar kontributor kosong | persen `null`, status `null` ("belum diukur") |
| Nilai tepat batas | N = T | dihitung mencapai |

### 8.2 Perhitungan Saat Nilai Disimpan

Berlaku selama Portofolio Mata Kuliah berstatus DRAF (KF-HIT-01).

1. Modul `nilai` memeriksa bahwa pengguna adalah dosen pengampu kelas dan status kelas DRAF atau DIKEMBALIKAN.
2. Dalam satu transaksi, nilai disimpan ke `nilai_komponen` dengan operasi *upsert*.
3. `hitungUlangPortofolioMk` menjalankan `hitungNilaiCpmk` untuk seluruh peserta AKTIF pada semua kelas portofolio, lalu mengganti isi `nilai_cpmk_mahasiswa` portofolio itu. Mahasiswa tanpa nilai pada komponen CPMK tersebut (M = 0) tidak mendapat baris.
4. `hitungRekapCpmk` dijalankan per CPMK aktif atas hasil langkah 3, lalu isi `rekap_cpmk_mk` portofolio itu diganti. `kode_cpmk` dan `bobot` dibiarkan kosong sampai penguncian (8.3).
5. Log audit dicatat di transaksi yang sama, kemudian transaksi disahkan.

Langkah 3–4 dijalankan ulang penuh per portofolio, bukan hanya untuk mahasiswa yang nilainya berubah. Ukuran satu portofolio kecil (ratusan mahasiswa), dan cara ini menjamin hasil selalu sama dengan perhitungan dari awal. Pemicunya: penyimpanan nilai, perubahan rencana penilaian, perubahan status peserta (AKTIF atau MUNDUR), perubahan S atau T pada parameter kurikulum, dan perubahan susunan CPMK. Tiga pemicu terakhir menghitung ulang semua portofolio DRAF terdampak pada periode yang belum ditutup. Portofolio yang tidak DRAF tidak disentuh. Bila kurikulum belum memiliki baris `parameter_penilaian`, dipakai nilai bawaan SRS 2.5 (T = 60, S = 75).

Tampilan capaian CPMK (KF-PMK-09, 10; `ambilCapaianPortofolio`) tidak menulis apa pun. Angka gabungan seluruh kelas dibaca dari `rekap_cpmk_mk`, sedangkan angka per kelas dihitung saat dibaca dengan `hitungRekapCpmk` atas `nilai_cpmk_mahasiswa` kelas itu (7.5), sehingga M per kelas adalah jumlah mahasiswa kelas yang memiliki nilai CPMK. Selama DRAF, baris mengikuti CPMK aktif dan T serta S diambil dari parameter kurikulum saat ini (atau nilai bawaan); setelah DIKUNCI, baris, kode, dan bobot diambil dari salinan beku `rekap_cpmk_mk`, serta T dan S dari `portofolio_mk` (8.3). Angka dihitung dari nilai tersimpan semua kelas, termasuk yang belum diverifikasi, dan halaman menyatakan bahwa angka masih dapat berubah sampai semua kelas diverifikasi. Bagian 3 (Rencana Penilaian) memuat tabel realisasi M, R̄, dan P per kelas dan gabungan; bagian 4 (Analisis Capaian) memuat T, S, bobot, angka gabungan, dan status Tercapai, Tidak tercapai, atau Belum ada nilai (M = 0). Tampilan dibulatkan dua desimal dengan `bulatkan`, dan P di bawah S diberi warna sekaligus teks "tidak tercapai" (SRS 9.1).

### 8.3 Penguncian Portofolio Mata Kuliah

1. Di dalam transaksi, baris `portofolio_mk` dikunci dengan `SELECT … FOR UPDATE` (melalui `tx.$queryRaw`) untuk mencegah penguncian ganda. Portofolio harus DRAF dan periodenya belum ditutup (SRS 8).
2. Langkah 3–4 pada bagian 8.2 dijalankan ulang untuk seluruh data, lebih dulu dari pemeriksaan syarat, agar status tercapai CPMK yang diperiksa adalah hasil hitung terbaru.
3. Syarat penguncian diperiksa (`syaratKunci`): syarat SRS bagian 8, ditambah rencana penilaian sesuai CPMK aktif, yaitu pemeriksaan `masalahRencana` yang sama dengan saat kelas diajukan (keputusan pemilik produk, 6 Desember 2026). Bila ada yang belum terpenuhi, transaksi dibatalkan dan galat `SYARAT_BELUM_TERPENUHI` membawa daftar syaratnya.
4. Kolom `kode_cpmk` dan `bobot` pada `rekap_cpmk_mk`, serta `standar_capaian` dan `batas_nilai_cpmk` pada `portofolio_mk`, diisi dengan nilai saat ini sebagai salinan beku.
5. Status diubah menjadi DIKUNCI, `dikunci_pada` dan `dikunci_oleh` diisi, log audit KUNCI dicatat.
6. Masih di dalam transaksi yang sama, dokumen bangkitan Sistem (KF-PMK-16) disusun dari salinan beku langkah 4–5, yaitu daftar nilai (`MK_DAFTAR_NILAI`) dan rekap nilai per CPMK (`MK_REKAP_CPMK`) berformat XLSX (keputusan pemilik produk, 6 Desember 2026); setiap berkas diunggah ke bucket `document` dengan kunci `portofolio-mk/{id}/{kode_jenis}/{uuid}.xlsx`, lalu dicatat di `dokumen` (`kelas_id` kosong, `diunggah_oleh` = Koordinator yang mengunci) dengan log audit TAMBAH. Sesudahnya PDF Portofolio Mata Kuliah (KF-LAP-01, jenis `MK_PORTOFOLIO`, kunci objek `portofolio-mk/{id}/MK_PORTOFOLIO/{uuid}.pdf`) disusun dari isi portofolio saat itu dan disimpan dengan cara yang sama, sehingga bagian 6-nya mencantumkan kedua berkas XLSX. Karena bagian 1–2 (identitas, rumusan CPMK, keterkaitan CPL, metode, pengampu) tidak memiliki salinan beku, PDF yang tersimpan inilah bukti yang tidak berubah setelah penguncian (KNF-10; keputusan pemilik produk, 6 Desember 2026). Bila pembangkitan atau unggahan gagal, seluruh penguncian gagal (keputusan pemilik produk, 6 Desember 2026) dan objek yang sempat diunggah dihapus kembali. Karena langkah ini mengunggah berkas, transaksi penguncian memakai batas waktu 60 detik (`BATAS_WAKTU_PENGUNCIAN_MS`).

### 8.4 Rekapitulasi dan Finalisasi Portofolio Program Studi

Rekapitulasi dihitung setiap kali halaman Portofolio Program Studi berstatus DRAF dibuka, menggunakan kueri berikut (melalui `$queryRaw`), kemudian `hitungCapaianCpl` dijalankan per CPL.

```sql
WITH nilai_dipakai AS (
  SELECT DISTINCT ON (n.mahasiswa_id, n.cpmk_id)
         n.mahasiswa_id, n.cpmk_id, n.nilai, n.portofolio_mk_id
  FROM nilai_cpmk_mahasiswa n
  JOIN portofolio_mk p     ON p.id = n.portofolio_mk_id AND p.status = 'DIKUNCI'
  JOIN periode_akademik pa ON pa.id = p.periode_akademik_id
  JOIN kelas_mahasiswa km  ON km.id = n.kelas_mahasiswa_id AND km.status = 'AKTIF'
  JOIN mahasiswa m         ON m.id = n.mahasiswa_id
  WHERE m.kurikulum_id = $1
    AND m.angkatan     = $2
    AND pa.tanggal_mulai <= $3          -- tanggal mulai periode pelaporan
    AND n.nilai IS NOT NULL
  ORDER BY n.mahasiswa_id, n.cpmk_id,
           pa.tanggal_mulai DESC          -- aturan TERAKHIR
           -- untuk aturan TERBAIK: n.nilai DESC, pa.tanggal_mulai DESC
),
rata_cpmk AS (
  SELECT cpmk_id, portofolio_mk_id,
         COUNT(*) AS jumlah_mahasiswa, AVG(nilai) AS rata_rata
  FROM nilai_dipakai
  GROUP BY cpmk_id, portofolio_mk_id
)
SELECT cc.cpl_id, r.cpmk_id, c.mata_kuliah_id, mk.sks, cc.porsi,
       rk.bobot AS bobot_beku, r.jumlah_mahasiswa, r.rata_rata
FROM rata_cpmk r
JOIN rekap_cpmk_mk rk ON rk.portofolio_mk_id = r.portofolio_mk_id AND rk.cpmk_id = r.cpmk_id
JOIN cpmk c           ON c.id = r.cpmk_id
JOIN mata_kuliah mk   ON mk.id = c.mata_kuliah_id
JOIN cpmk_cpl cc      ON cc.cpmk_id = r.cpmk_id AND cc.status = 'DISETUJUI';
```

Implementasi (`server/portofolio-prodi/rekap.ts`) menjalankan bagian `nilai_dipakai` di atas, dengan `rekap_cpmk_mk` (bobot dan kode beku tidak kosong) digabung di dalamnya, lalu menghitung rata-rata, penggabungan, dan capaian dengan `decimal.js` pada fungsi murni `susunRekapCpl` agar presisi penuh dan dapat diuji tanpa basis data. Keputusan pemilik produk (6 Desember 2026): hanya Portofolio Mata Kuliah yang periodenya dimulai paling lambat pada periode pelaporan yang dihitung, sehingga rekap suatu periode pelaporan tidak berubah oleh data periode sesudahnya. Kontributor CPL adalah keterkaitan DISETUJUI ke CPL aktif; CPMK aktif tanpa data tetap ditampilkan sebagai "belum ada nilai" tanpa ikut dihitung, CPMK nonaktif tanpa data tidak ditampilkan, dan kode CPMK yang ditampilkan adalah kode beku portofolio terbaru. Bila kurikulum belum memiliki `parameter_penilaian`, dipakai nilai bawaan SRS 2.5 (S = 75, BOBOT, TERAKHIR).

Daftar Portofolio Mata Kuliah belum dikunci (KF-PPS-07; keputusan pemilik produk, 6 Desember 2026) memuat portofolio DRAF dari mata kuliah yang memiliki CPMK dengan keterkaitan DISETUJUI ke CPL kurikulum ini, pada periode yang dimulai paling lambat pada periode pelaporan, dan yang kelasnya memiliki peserta AKTIF dari angkatan dan kurikulum ini, beserta Koordinator Mata Kuliah dari `penugasan_koordinator`. Daftar yang sama menjadi syarat finalisasi (KF-PPS-17, 18). Penelusuran (KF-PPS-08) menampilkan nilai setiap mahasiswa untuk satu CPMK kontributor dari kueri yang sama dengan saringan `cpmk_id`, beserta tautan ke Portofolio Mata Kuliah sumbernya.

Apabila satu CPMK muncul dari beberapa portofolio (mahasiswa angkatan yang sama mengambil mata kuliah pada periode berbeda), rata-rata digabung tertimbang jumlah mahasiswa, dan bobot yang dipakai adalah bobot beku portofolio terbaru, sebelum dipanggil ke `hitungBobotEfektif` dan `hitungCapaianCpl`.

Presisi rekap Draf (keputusan pemilik produk, 7 Desember 2026): setelah dihitung dengan presisi penuh, rata-rata, bobot efektif, dan skor setiap kontributor serta total skor dan total skor maksimum setiap CPL dibulatkan ke 4 desimal setengah ke atas (`bulatkanPresisiSimpan`, sama dengan kolom numeric(10,4) salinan beku). Dengan begitu angka yang tampil selama Draf sama dengan angka setelah FINAL; tanpa langkah ini skor 43,2249… tampil 43,22 saat Draf tetapi 43,23 setelah disimpan 43,2250. Persen capaian dan status tercapai tetap dihitung dari presisi penuh, sesuai langkah finalisasi di bawah.

Saat difinalkan (`server/portofolio-prodi/finalisasi.ts`), langkah berikut dijalankan dalam satu transaksi interaktif (batas waktu 60 detik):

1. Baris `portofolio_prodi` dikunci dengan `SELECT … FOR UPDATE`; portofolio harus DRAF dan periode pelaporan belum ditutup. Rekap dihitung ulang dari data terkini, lalu syarat finalisasi diperiksa: syarat SRS 8 (penyebab utama terisi bila ada CPL belum tercapai, paling sedikit satu rencana perbaikan untuk setiap CPL belum tercapai, kesimpulan terisi) ditambah setiap jenis dokumen program studi berstatus wajib yang bukan bangkitan Sistem memiliki paling sedikit satu berkas (keputusan pemilik produk, 6 Desember 2026). Bila daftar Portofolio Mata Kuliah belum dikunci (KF-PPS-07) tidak kosong, alasan pengecualian (1–1.000 karakter) wajib diisi (KF-PPS-18); bila kosong, alasan yang dikirim diabaikan dan `alasan_pengecualian` tetap kosong. CPL yang belum diukur tidak menghalangi finalisasi.
2. Hasil rekapitulasi ditulis ke `rekap_cpl_detail` (satu baris per CPL dan CPMK kontributor, termasuk kontributor tanpa data dengan kolom angka kosong) dan `rekap_cpl` (persen dibulatkan dua desimal sesuai tipe kolom; status tercapai ditentukan dari presisi penuh) sebagai salinan beku.
3. `standar_capaian`, `alasan_pengecualian`, `difinalkan_pada`, dan `difinalkan_oleh` diisi, status diubah menjadi FINAL, dan log audit FINALKAN dicatat dengan `data_sesudah` berisi S, `metodeBobotCpl`, `aturanMengulang`, alasan pengecualian, daftar Portofolio Mata Kuliah yang dikecualikan, dan ringkasan capaian per CPL.
4. Kedua lampiran XLSX (butir lampiran 1–2 di bawah) dibangkitkan dari salinan beku, diunggah, dan dicatat sebagai dokumen bangkitan. Sesudahnya PDF Portofolio Program Studi (KF-LAP-02, jenis `PRODI_PORTOFOLIO`, kunci objek `portofolio-prodi/{id}/PRODI_PORTOFOLIO/{uuid}.pdf`) disusun di transaksi yang sama dari salinan beku dan isi portofolio saat itu, lalu disimpan dengan cara yang sama, sehingga bagian 8-nya mencantumkan kedua berkas XLSX; waktu pembangkitannya sama dengan `difinalkan_pada`. Karena bagian 1–3 (identitas, CPL, matriks) tidak memiliki salinan beku, PDF yang tersimpan inilah bukti yang tidak berubah setelah finalisasi (KNF-10), mengikuti preseden PDF Portofolio Mata Kuliah (8.3 langkah 6). Bila pembangkitan atau unggahan gagal, finalisasi batal dan objek yang sudah diunggah dihapus. Pembukaan finalisasi (8.5) menghapus PDF ini bersama lampiran bangkitan lainnya.

Setelah FINAL, tampilan bagian 4–8 dan lampiran membaca salinan beku (KF-HIT-05): angka dari `rekap_cpl_detail` dan `rekap_cpl`, S dari `portofolio_prodi.standar_capaian`, sedangkan metode pembobotan dan aturan mengulang dibaca dari `data_sesudah` log audit FINALKAN karena keduanya tidak memiliki kolom beku. Kode CPMK, nama mata kuliah, dan rumusan CPL ditampilkan dari baris rujukannya. Penelusuran nilai mahasiswa (KF-PPS-08) tetap membaca nilai dari Portofolio Mata Kuliah Dikunci, yang sendirinya beku selama portofolio itu tidak dibuka kuncinya. Bagian 4 portofolio FINAL menampilkan alasan pengecualian sebagai ganti daftar Portofolio Mata Kuliah belum dikunci.

Lampiran bagian 8 (KF-PPS-14 s.d. 16; keputusan pemilik produk, 6 Desember 2026; `server/portofolio-prodi/lampiran.ts`, `server/dokumen/xlsx-prodi.ts`, `server/dokumen/program-studi.ts`):

1. "Rekap nilai CPMK dari seluruh mata kuliah" berformat XLSX: baris mahasiswa angkatan dan kurikulum portofolio (urut NIM), kolom CPMK kontributor CPL (urut kode mata kuliah lalu kode CPMK), sel berisi nilai dari `nilai_dipakai` di atas, ditambah baris jumlah mahasiswa dan rata-rata angkatan yang sama dengan bagian 4.
2. "Matriks hubungan CPL–CPMK–MK" berformat XLSX: satu baris per CPMK dengan bobot dan porsi keterkaitan DISETUJUI per CPL, sama dengan bagian 3.
3. Selama Draf kedua lampiran dibangkitkan dari data terkini saat diunduh dengan nama berkas bertanda "(Draf)"; saat finalisasi keduanya disimpan ke bucket `document` sebagai jenis bangkitan `PRODI_REKAP_CPMK` dan `PRODI_MATRIKS` di transaksi yang sama, dan unduhan portofolio FINAL dialihkan ke berkas beku.
4. RPS untuk setiap mata kuliah kontributor (mata kuliah kurikulum yang memiliki CPMK dengan keterkaitan DISETUJUI ke CPL aktif) diambil dari dokumen `MK_RPS` Portofolio Mata Kuliah DIKUNCI terbaru yang periodenya dimulai paling lambat pada periode pelaporan; mata kuliah tanpa portofolio Dikunci ditandai tidak tersedia.
5. Dokumen pendukung yang diunggah (jenis tingkat `PROGRAM_STUDI` yang bukan bangkitan Sistem: bukti asesmen, notulen rapat evaluasi CPL) diunggah dan dihapus Kaprodi selama portofolio Draf dan periode pelaporan belum ditutup; jenis wajib diperiksa saat finalisasi.

### 8.5 Pembukaan Kunci

Admin membuka kunci dengan alasan tertulis (KF-PDK-03). Untuk Portofolio Mata Kuliah, status kembali DRAF dan seluruh kelas kembali DIAJUKAN; salinan beku dihitung ulang saat dikunci kembali. Rinciannya (`bukaKunciPortofolioMk` di modul `audit`): pembukaan ditolak selama periode ditutup (SRS 8); baris `portofolio_mk` lalu baris kelasnya dikunci `FOR UPDATE`, urutannya sama dengan transisi status kelas; kelas DIVERIFIKASI menjadi DIAJUKAN dengan `diverifikasi_pada` dan `diverifikasi_oleh` dikosongkan (`diajukan_pada` tetap); `standar_capaian`, `batas_nilai_cpmk`, `dikunci_pada`, dan `dikunci_oleh` dikosongkan; lalu langkah 3–4 bagian 8.2 dijalankan sehingga `kode_cpmk` dan `bobot` pada `rekap_cpmk_mk` kosong kembali dan rekap mengikuti CPMK serta parameter terkini. Satu entri log audit BUKA_KUNCI pada `portofolio_mk` memuat alasan (1–1.000 karakter, CHECK di basis data), salinan beku dan status kelas sebelum, serta status sesudah. Dokumen bangkitan Sistem dari penguncian sebelumnya dihapus di transaksi yang sama (`hapusDokumenBangkitanMk`) dengan log audit HAPUS pada `dokumen`, lalu objeknya dihapus dari bucket setelah transaksi disahkan; kegagalan penghapusan objek hanya dicatat ke log server. Dokumen itu dibangkitkan ulang pada penguncian berikutnya (keputusan pemilik produk, 6 Desember 2026). Untuk Portofolio Program Studi (`bukaFinalPortofolioProdi` di modul `audit`), pembukaan ditolak selama periode pelaporan ditutup (SRS 8); baris `portofolio_prodi` dikunci `FOR UPDATE`, baris `rekap_cpl_detail` serta `rekap_cpl` dihapus sehingga rekap kembali dihitung dari data terkini, status kembali DRAF, dan `standar_capaian`, `alasan_pengecualian`, `difinalkan_pada`, serta `difinalkan_oleh` dikosongkan. Satu entri log audit BUKA_KUNCI pada `portofolio_prodi` memuat alasan (1–1.000 karakter) serta keadaan sebelum: waktu dan pelaku finalisasi, S, alasan pengecualian, dan capaian beku per CPL. Lampiran bangkitan dari finalisasi sebelumnya dihapus di transaksi yang sama (`hapusLampiranBangkitanProdi`) dengan log audit HAPUS pada `dokumen`, lalu objeknya dihapus setelah transaksi disahkan, mengikuti keputusan untuk Portofolio Mata Kuliah; dokumen yang diunggah Kaprodi tetap. Lampiran dibangkitkan ulang saat difinalkan kembali. Portofolio Program Studi berstatus FINAL yang memakai Portofolio Mata Kuliah tersebut diberi tanda peringatan pada dasbor Kaprodi.

## 9. Rancangan Otorisasi

Otorisasi memeriksa dua hal pada setiap permintaan: apakah peran aktif boleh melakukan aksi tersebut, dan apakah objek yang diminta berada dalam lingkup peran itu. Peran tidak disimpan sebagai kolom pada `pengguna`, melainkan diturunkan dari tabel penugasan sehingga satu dosen dapat memegang beberapa peran.

### 9.1 Sumber Peran

| Peran | Diturunkan dari | Lingkup |
| --- | --- | --- |
| Admin | `pengguna_peran` dengan peran ADMIN atau ADMIN_FAKULTAS | Seluruh data, atau satu fakultas |
| Penjamin Mutu | `pengguna_peran` dengan peran PENJAMIN_MUTU dan `berlaku_sampai` belum lewat | Satu fakultas atau seluruh data, hanya baca |
| Kaprodi | `penugasan_kaprodi` dengan `tanggal_selesai` kosong | prodi_id |
| Koordinator Mata Kuliah | `penugasan_koordinator` pada periode yang belum ditutup | (mata_kuliah_id, periode_akademik_id) |
| Dosen pengampu | `kelas_dosen` pada periode yang belum ditutup | Satu periode; kelas yang boleh diakses adalah kelas yang tercantum di `kelas_dosen` untuk dosen tersebut |

Ketentuan penurunan peran (`src/server/security/access/roles.ts`, aturan murni di `scope.ts`):

1. Satu baris pengalih peran untuk setiap pasangan peran–lingkup. Dosen pengampu mendapat satu baris per periode, bukan per kelas (PRD 5: "kelas yang diampu pada satu periode").
2. `berlaku_sampai` pada `pengguna_peran` berlaku untuk semua peran global; Kaprodi berlaku bila `tanggal_selesai` kosong dan `tanggal_mulai` sudah tiba. Tanggal dibandingkan menurut WIB.
3. Dosen yang `aktif = false` tidak memegang peran Kaprodi, Koordinator, maupun Dosen pengampu.
4. Pengguna yang memegang ADMIN tidak lagi mendapat baris ADMIN_FAKULTAS.
5. Urutan: Admin, Penjamin Mutu, Kaprodi, Koordinator, Dosen; di dalam jenis yang sama, periode terbaru lebih dulu. Bila cookie kosong atau tidak cocok dengan peran yang dimiliki, peran pertama menjadi peran aktif.
6. Kunci cookie: `ADMIN`, `ADMIN:fakultas=1`, `PENJAMIN_MUTU`, `PENJAMIN_MUTU:fakultas=1`, `KAPRODI:prodi=1`, `KOORDINATOR:mk=42;periode=7`, `DOSEN:periode=7`.

### 9.2 Alur Pemeriksaan

Setiap Server Action dan Route Handler yang membaca atau mengubah data memanggil fungsi berikut secara berurutan sebelum memanggil modul layanan.

1. `wajibSesi()` — mengambil sesi Better Auth; bila tidak ada atau pengguna nonaktif, permintaan ditolak (401 atau dialihkan ke `/masuk`).
2. `ambilPeranAktif()` — membaca cookie `peran_aktif` (misalnya `KOORDINATOR:mk=42;periode=7`), lalu memastikan pengguna benar-benar memiliki peran dan lingkup tersebut berdasarkan tabel pada bagian 9.1. Hasilnya di-*cache* per permintaan dengan `React.cache`.
3. `wajibPeran([...])` — memastikan peran aktif termasuk dalam daftar peran yang diizinkan.
4. `wajibLingkup(objek)` — mencocokkan objek yang diminta dengan lingkup peran aktif. Contoh: untuk penyimpanan nilai kelas, kelas harus tercantum di `kelas_dosen` milik dosen tersebut.
5. Modul layanan memeriksa status objek (misalnya portofolio DIKUNCI atau periode ditutup) sebelum mengubah data.

Pemeriksaan lingkup (langkah 4) menurut jenis peran aktif:

| Peran | Objek di dalam lingkup |
| --- | --- |
| Admin, Penjamin Mutu | Semua objek, atau objek pada fakultasnya |
| Kaprodi | Objek pada program studinya: prodi, mata kuliah, kelas |
| Koordinator | Mata kuliahnya (data tanpa periode seperti CPMK), serta data mata kuliah itu pada periode penugasan, termasuk seluruh kelas paralel |
| Dosen pengampu | Kelas yang diampunya pada periode itu, serta data mata kuliah pada periode itu bila ia mengampu salah satu kelasnya |

Jenis objek yang tersedia: `fakultas`, `prodi`, `kurikulum`, `dosen`, `mahasiswa`, `mataKuliah` (dengan `periodeId` opsional), `kelas`, `portofolioMk` (diperiksa sebagai mata kuliahnya pada periode portofolio, sehingga Dosen yang mengampu salah satu kelas paralel ikut lolos), dan `portofolioProdi` (diperiksa sebagai program studinya); jenis lain ditambahkan bersama modulnya. Objek yang tidak ditemukan juga ditolak agar keberadaannya tidak terungkap.

Pola pemakaian:

- Halaman: `cekPeran([...])` mengembalikan bentuk hasil 10.1; bila gagal, halaman menampilkan `AksesDitolak`.
- Server Action: `wajibAktor([...], objek?)` (gabungan `wajibPeran` dan `wajibLingkup` yang mengembalikan pelaku untuk log audit) atau `wajibLingkup(objek)` setelah validasi, di dalam `try`, lalu `catch (galat) { return hasilGalat(galat); }` (`src/server/shared/errors.ts`).
- Objek `seluruhData` dipakai untuk data lintas fakultas: hanya Admin dan Penjamin Mutu tanpa lingkup fakultas yang lolos.

Hak Admin pada data induk organisasi: perguruan tinggi, penambahan fakultas, dan periode akademik hanya untuk Admin seluruh data; Admin fakultas hanya melihat dan mengubah fakultasnya sendiri serta program studi di dalamnya. Aturan keutuhan: fakultas baru tidak dapat ditambahkan ke perguruan tinggi nonaktif, dan fakultas tidak dapat diaktifkan kembali selama perguruan tingginya nonaktif; aturan yang sama berlaku bagi program studi terhadap fakultasnya, kurikulum terhadap program studinya, dan mata kuliah terhadap kurikulumnya. Kurikulum baru langsung mendapat baris `parameter_penilaian` dengan nilai bawaan SRS 2.5 dalam transaksi yang sama. Program studi kurikulum tidak dapat diubah setelah kurikulum berisi mata kuliah, profil lulusan, CPL, atau mahasiswa; kurikulum mata kuliah tidak dapat diubah setelah mata kuliah memiliki CPMK atau kelas, karena CPMK hanya boleh dikaitkan dengan CPL kurikulum yang sama (6.7). Objek lingkup `kurikulum` diperiksa lewat program studinya. Dosen: menambah dosen membuat baris `pengguna` dan `dosen` dalam satu transaksi; mengubah nama atau surel dosen ikut memperbarui akun penggunanya; surel, NIP, dan kode dosen diperiksa keunikannya dengan pesan per bidang; menonaktifkan dosen hanya mengubah `dosen.aktif` sehingga peran Dosen, Koordinator, dan Kaprodi hilang, sedangkan akun tetap dapat masuk dengan peran lain (keputusan pemilik produk, 5 Desember 2026). Dosen tanpa homebase hanya dapat dikelola Admin seluruh data; objek lingkup `dosen` diperiksa lewat homebase-nya. Mahasiswa: `prodi_id` selalu diisi dari program studi kurikulum yang dipilih; mahasiswa tidak dinonaktifkan, melainkan diubah statusnya (AKTIF, CUTI, LULUS, KELUAR); mahasiswa baru tidak dapat ditambahkan ke kurikulum nonaktif; objek lingkup `mahasiswa` diperiksa lewat program studinya. Kelas: tidak memiliki status aktif, sehingga hanya kelas kosong (tanpa peserta dan dokumen, nilai masih DRAF) yang dapat dihapus (KF-DI-02), beserta pengampunya; mata kuliah dan periode kelas hanya dapat diubah selama kelas kosong; kelas baru tidak dapat dibuat pada mata kuliah nonaktif. Kelas, pengampu, dan peserta pada periode yang ditutup (KF-DI-06) atau pada Portofolio Mata Kuliah berstatus DIKUNCI hanya dapat dibaca. Dosen nonaktif tidak dapat ditambahkan sebagai pengampu. Peserta ditambahkan dari daftar NIM: bila ada NIM tak dikenal tidak ada yang disimpan, dan NIM yang sudah menjadi peserta dilewati; peserta tidak dihapus, melainkan ditandai MUNDUR. Data referensi (KF-DI-07) berlaku lintas fakultas sehingga hanya Admin seluruh data yang dapat mengubahnya; Admin fakultas hanya melihat. Nama metode pembelajaran dan teknik asesmen unik tanpa membedakan huruf besar dan kecil; keduanya dinonaktifkan, bukan dihapus, dan yang nonaktif tetap melekat pada CPMK atau komponen penilaian lama tetapi tidak dapat dipilih lagi. Jenis dokumen tidak memiliki status aktif: kode tidak dapat diubah setelah dibuat karena menjadi bagian kunci objek berkas (11.2); tingkat hanya dapat diubah selama belum ada dokumen dengan jenis itu; jenis baru dari Admin selalu `dibangkitkan_sistem = false`; jenis bangkitan Sistem tidak dapat dihapus, diubah tingkatnya, atau dijadikan wajib, karena dokumennya baru dibuat saat penguncian atau finalisasi sehingga tidak dapat menjadi syarat transisi itu; jenis lain hanya dapat dihapus selama belum dirujuk dokumen (KF-DI-02). Impor data induk (KF-DI-03 s.d. 05, SRS 9.2): templat XLSX berisi lembar Data (sel berformat teks) dan lembar Petunjuk; berkas XLSX (lembar pertama) atau CSV UTF-8 (pemisah koma atau titik koma) paling besar 5 MB dan 2.000 baris; judul kolom dinormalkan (huruf kecil, spasi menjadi garis bawah) dan kolom wajib yang hilang menolak seluruh berkas. Setiap baris divalidasi dengan Zod lalu disimpan dalam transaksinya sendiri bersama log audit, sehingga baris valid tetap tersimpan; baris gagal dilaporkan dengan nomor baris lembar kerja, kunci alami, dan alasannya. Baris dengan kunci alami yang sama di satu berkas hanya diproses sekali. Data yang sudah ada diperbarui; baris tanpa perubahan tidak dicatat. Aturan formulir tetap berlaku (data baru tidak dapat masuk ke kurikulum nonaktif). Admin fakultas hanya dapat mengimpor data pada fakultasnya; lingkup diperiksa per baris karena satu berkas dapat memuat beberapa program studi. Mahasiswa: `kode_prodi` harus sama dengan program studi kurikulumnya; status tidak ada di templat sehingga mahasiswa baru berstatus AKTIF dan status mahasiswa lama tidak diubah. Mata kuliah: kolom opsional `sifat` (WAJIB atau PILIHAN); bila kosong, mata kuliah baru berstatus WAJIB dan yang lama tidak berubah. Kelas, dosen pengampu, dan peserta kelas: templatnya memuat kolom opsional `kode_kurikulum` (keputusan pemilik produk, 5 Desember 2026); bila kosong, `kode_mk` harus cocok dengan tepat satu mata kuliah, atau tepat satu mata kuliah aktif bila kodenya dipakai beberapa kurikulum, dan baris yang masih ambigu gagal dengan daftar kurikulumnya. Periode dicari dari `tahun_ajaran` + `semester` dan harus sudah terdaftar. Aturan formulir kelas berlaku: periode ditutup dan Portofolio Mata Kuliah DIKUNCI hanya-baca, kelas baru tidak dapat dibuat pada mata kuliah nonaktif, dan dosen nonaktif tidak dapat menjadi pengampu baru. Kelas hanya terdiri atas kunci alaminya sehingga kelas yang sudah ada dilaporkan tidak berubah; pengampu yang sudah ada diperbarui perannya; peserta yang sudah ada tidak diubah, termasuk yang berstatus MUNDUR. Pengampu dan peserta mensyaratkan kelas, dosen (NIP), dan mahasiswa (NIM) sudah ada, sehingga urutan impornya: mahasiswa dan mata kuliah, kelas, lalu dosen pengampu dan peserta. Penugasan (KF-AUT-07, 08): Kaprodi baru hanya dapat ditetapkan pada program studi aktif yang belum memiliki penugasan dengan `tanggal_selesai` kosong, sehingga penetapan kedua ditolak sampai penugasan lama diakhiri; indeks unik parsial menjadi cadangan bila dua Admin menyimpan bersamaan. Mengakhiri penugasan Kaprodi mengisi `tanggal_selesai` dengan tanggal hari ini (WIB), atau dengan `tanggal_mulai` bila penugasan belum dimulai (artinya batal); barisnya tetap tersimpan sebagai riwayat. Koordinator ditetapkan atau diganti per mata kuliah dan periode; mata kuliah nonaktif tidak dapat diberi Koordinator baru, dan penugasan pada periode yang ditutup hanya dapat dibaca. Mengakhiri penugasan Koordinator menghapus barisnya dan mencatat HAPUS di log audit. Hanya dosen aktif yang dapat ditugaskan. Bila mata kuliah hanya memiliki satu kelas pada periode itu dengan tepat satu pengampu UTAMA, formulir mengusulkan dosen tersebut sebagai Koordinator (PRD 5); Admin tetap dapat memilih dosen lain. Parameter penilaian (KF-DI-08, SRS 2.5): Admin mengubah parameter kurikulum dalam lingkupnya dan Kaprodi parameter kurikulum program studinya, termasuk kurikulum nonaktif; lingkup diperiksa lewat objek `kurikulum`. S dan T diisi 0–100 dengan paling banyak dua angka desimal (koma atau titik) dan disimpan sebagai teks desimal tanpa melewati `number`. Baris parameter yang belum ada dibuat saat disimpan (TAMBAH); penyimpanan tanpa perubahan tidak dicatat. Perubahan tidak menyentuh portofolio yang sudah dikunci atau difinalkan karena keduanya memakai salinan parameter (SRS 2.6, 8.3). Jumlah CPMK per komponen penilaian tetap satu dan tidak dapat diubah. Profil Lulusan dan CPL (KF-OBE-01 s.d. 03): dikelola Kaprodi pada kurikulum program studinya, termasuk kurikulum nonaktif, tetapi Profil Lulusan dan CPL baru tidak dapat ditambahkan ke kurikulum nonaktif; rekaman tidak dapat dipindah ke kurikulum lain. Kode unik per kurikulum dengan pesan per bidang. CPL disimpan bersama daftar sumber turunannya (Profil Lulusan pada kurikulum yang sama), yang menggantikan daftar lama; sumber turunan boleh kosong sementara dan halaman menandai CPL aktif tanpa sumber turunan. Urutan CPL opsional (1–999); CPL tanpa urutan tampil setelah yang bernomor. CPL dapat dinonaktifkan dan diaktifkan kembali (selama kurikulumnya aktif), dan hanya dapat dihapus selama belum dirujuk `cpmk_cpl`, `rekap_cpl`, `rekap_cpl_detail`, atau `cqi_prodi` (KF-DI-02); sumber turunannya ikut terhapus. Profil Lulusan tidak memiliki status aktif, sehingga hanya dapat dihapus selama belum menjadi sumber turunan CPL. Log audit CPL memuat daftar `profilLulusanId` sebelum dan sesudah. CPMK (KF-OBE-04, 05, 10): Koordinator menyimpan seluruh susunan CPMK aktif satu mata kuliah sekaligus; urutan mengikuti susunan. Kode unik per mata kuliah (termasuk CPMK nonaktif), bobot 0 < b ≤ 100 dengan paling banyak dua desimal, dan jumlah bobot CPMK aktif harus tepat 100 (`periksaBobotCpmk`, pesan "Jumlah bobot CPMK 90%. Jumlah bobot harus 100%."). CPMK yang dikeluarkan dari susunan dihapus bila belum dirujuk `cpmk_cpl`, komponen penilaian, nilai, rekap, atau CQI; selain itu dinonaktifkan (KF-DI-02) dan dapat dipulihkan dengan mencantumkannya lagi. Kode yang ditukar antar-CPMK diberi nama sementara di dalam transaksi agar indeks unik tidak bentrok. Metode pembelajaran nonaktif hanya boleh tetap melekat pada CPMK yang sudah memakainya. Penyimpanan tanpa perubahan pada satu CPMK tidak dicatat; log audit memuat daftar `metodePembelajaranId`. Perubahan CPMK tidak menyentuh portofolio yang sudah dikunci karena kode dan bobotnya tersalin di `rekap_cpmk_mk` (8.3). Jumlah bobot pada penyunting baru diperiksa server saat menyimpan, karena perhitungan tidak dilakukan di Client Component. Usulan keterkaitan CPMK–CPL (KF-OBE-06): Koordinator menyimpan seluruh daftar keterkaitan satu CPMK aktif sekaligus dari halaman CPMK; CPL yang dapat dipilih hanya CPL aktif pada kurikulum mata kuliah, sedangkan keterkaitan lama ke CPL yang kini nonaktif tetap tampil dan boleh dibiarkan tanpa perubahan. Porsi 1–100 dengan paling banyak dua desimal, bawaan 100. Keterkaitan baru berstatus DIUSULKAN dengan `diusulkan_oleh` diisi. Porsi yang diubah, termasuk pada keterkaitan DISETUJUI, mengembalikan status ke DIUSULKAN sehingga keterkaitan itu tidak dihitung ke CPL sampai disetujui ulang Kaprodi (keputusan pemilik produk, 6 Desember 2026). Keterkaitan DITOLAK diusulkan ulang bila porsinya diubah atau Koordinator mencentang "Usulkan ulang"; selain itu tetap DITOLAK. Setiap usulan ulang mengosongkan `catatan`, `divalidasi_oleh`, dan `divalidasi_pada` karena ketiganya milik keputusan Kaprodi sebelumnya; riwayatnya ada di log audit. Koordinator dapat menarik usulan DIUSULKAN dan menghapus usulan DITOLAK, tetapi tidak dapat menghapus keterkaitan DISETUJUI; keterkaitan yang disetujui hanya dapat dicabut Kaprodi dengan menolaknya beserta catatan (keputusan pemilik produk, 6 Desember 2026). Keterkaitan tanpa perubahan tidak dicatat. Karena kunci `cpmk_cpl` majemuk, log auditnya memakai `id_rekaman` = `cpmk_id` dengan `cplId` di `data_sebelum`/`data_sesudah`. Keterkaitan tidak memengaruhi nilai CPMK pada Portofolio Mata Kuliah yang sudah dikunci (KF-OBE-10); rekap CPL membaca keterkaitan DISETUJUI beserta porsinya saat rekap dihitung (8.4). Log audit (UI-13, KF-PDK-01, 02): Admin dan Penjamin Mutu seluruh data membaca semua entri, Admin dan Penjamin Mutu fakultas membaca entri dengan `fakultas_id` fakultasnya, Kaprodi membaca entri dengan `prodi_id` program studinya (`syaratLingkupLog`); entri tanpa lingkup hanya terbaca oleh peran seluruh data. Halaman tidak memiliki aksi ubah atau hapus. Penyaring lewat parameter URL: pelaku, objek (`nama_tabel`), aksi, ID rekaman, dan rentang tanggal kalender WIB inklusif; pilihan pelaku dan objek hanya memuat nilai yang ada pada entri yang terlihat; penyaring tidak valid diabaikan dengan pemberitahuan. Entri diurutkan terbaru lebih dulu, 50 per halaman. Rincian menampilkan bidang yang berubah (UBAH) atau seluruh bidang (TAMBAH, HAPUS), alasan, dan alamat IP. Validasi Kaprodi (KF-OBE-07): Kaprodi memutuskan satu keterkaitan sekali aksi pada kurikulum program studinya; lingkup diperiksa lewat kurikulum CPMK. Porsi tidak diubah Kaprodi karena porsi diisi Koordinator dan divalidasi bersama keterkaitannya (SRS AB-10). Hanya usulan DIUSULKAN yang dapat disetujui, dan hanya bila CPMK dan CPL-nya masih aktif; usulan DIUSULKAN dapat ditolak, dan keterkaitan DISETUJUI dapat dicabut, keduanya menjadi DITOLAK dengan catatan wajib (paling banyak 1.000 karakter). Menyetujui mengosongkan catatan; keduanya mengisi `divalidasi_oleh` dan `divalidasi_pada`. Masukan memuat status dan porsi yang dilihat Kaprodi; bila keterkaitan sudah berubah atau ditarik Koordinator, keputusan ditolak (KONFLIK atau TIDAK_DITEMUKAN) agar Kaprodi tidak menyetujui porsi yang belum dilihatnya. Halaman matriks (UI-08) per kurikulum memuat ringkasan, daftar usulan DIUSULKAN (termasuk pada CPMK atau CPL nonaktif agar dapat ditolak), dan matriks KF-OBE-08: baris CPMK aktif per mata kuliah (urut semester dan kode) dengan bobotnya, kolom CPL aktif ditambah CPL nonaktif yang masih memiliki keterkaitan disetujui, dan sel berisi porsi keterkaitan DISETUJUI saja. Penanda KF-OBE-09: CPL aktif tanpa CPMK aktif yang keterkaitannya disetujui, dan CPMK aktif tanpa keterkaitan yang disetujui. Portofolio Mata Kuliah (KF-PMK-01, 02): dibuat otomatis dalam transaksi yang sama ketika kelas pertama suatu mata kuliah pada suatu periode dibuat lewat formulir atau impor, pada periode yang belum ditutup termasuk periode mendatang, sehingga Koordinator dapat menyusun rencana penilaian sebelum periode dimulai (keputusan pemilik produk, 6 Desember 2026); dicatat TAMBAH atas nama pelaku yang membuat kelas. Kelas kosong yang dipindah membawa portofolio ke pasangan mata kuliah–periode barunya. Bila kelas terakhir dihapus atau dipindah, portofolio ikut dihapus selama masih DRAF dan belum berisi komponen, nilai, rekap, CQI, dokumen, atau catatan tinjauan; portofolio yang sudah berisi dibiarkan. Migrasi `portofolio_mk_otomatis` mengisi portofolio untuk kelas yang sudah ada pada periode yang belum ditutup. Identitas diambil dari data induk saat dibaca; bagian CPMK menampilkan CPMK aktif, keterkaitan CPL beserta statusnya, metode pembelajaran, dan metode asesmen dari teknik penilaian komponen (KF-PMK-03). Rencana penilaian (KF-PMK-04, 05): Koordinator menyimpan seluruh komponen satu portofolio sekaligus; urutan susunan menjadi urutan kolom tabel nilai. Setiap komponen mengukur tepat satu CPMK aktif mata kuliah itu, nama komponen unik dalam portofolio tanpa membedakan huruf besar dan kecil agar kolom tabel nilai dapat dibedakan, bobot 0 < w ≤ 100 dengan paling banyak dua desimal, indikator opsional (paling banyak 2.000 karakter), dan teknik penilaian nonaktif hanya boleh tetap melekat pada komponen yang sudah memakainya. Penyimpanan ditolak bila ada CPMK aktif tanpa komponen atau jumlah bobot komponennya tidak sama dengan bobot CPMK (`periksaBobotKomponen`, galat per CPMK berkunci `cpmk.<id>`). Rencana hanya dapat diubah selama portofolio DRAF, periode belum ditutup, dan belum ada kelas berstatus DIAJUKAN atau DIVERIFIKASI; komponen yang sudah memiliki nilai tidak dapat dihapus atau dipindah ke CPMK lain, tetapi nama, teknik, indikator, dan bobotnya boleh diubah (keputusan pemilik produk, 6 Desember 2026). Baris portofolio dikunci `FOR UPDATE` selama penyimpanan. Komponen tanpa perubahan tidak dicatat. Setiap penyimpanan rencana menghitung ulang nilai CPMK dan rekap portofolio (8.2). Halaman menandai rencana yang tidak lagi sesuai dengan CPMK saat ini (misalnya bobot CPMK diubah setelah rencana disimpan, atau komponen mengukur CPMK yang dinonaktifkan). Input nilai kelas (KF-PMK-06, 07, UI-10): tabel mahasiswa × komponen per kelas; kolom mengikuti urutan rencana penilaian. Hanya dosen pengampu kelas itu dengan peran Dosen aktif yang dapat mengubah; peran lain membaca sesuai lingkupnya. Nilai dapat diubah selama portofolio DRAF, periode belum ditutup, dan kelas berstatus DRAF atau DIKEMBALIKAN (`alasanNilaiTerkunci`). Catatan pengembalian Koordinator ditampilkan di atas tabel. Nilai 0–100 dengan paling banyak dua desimal (koma atau titik). Sel yang dikosongkan menghapus nilainya. Peserta MUNDUR tampil hanya-baca dan tidak dihitung (AB-07). Blok nilai dari lembar kerja dapat ditempel mulai dari sel terpilih; baris peserta MUNDUR dilewati. Klien hanya mengirim sel yang berubah beserta nilai tersimpan yang dilihatnya (`nilaiSebelum`). Baris kelas dikunci `FOR UPDATE`; bila nilai tersimpan sudah berbeda, seluruh penyimpanan ditolak dengan KONFLIK dan galat pada sel itu, agar perubahan pengguna lain tidak tertimpa diam-diam. Sel yang nilainya sama secara angka diabaikan. Satu penyimpanan dicatat sebagai satu entri UBAH `nilai_komponen` dengan `id_rekaman` = `kelas_id`; `data_sebelum` dan `data_sesudah` berkunci "NIM · nama komponen" (null untuk sel kosong). Penyimpanan tanpa perubahan tidak dicatat dan tidak menghitung ulang. Impor nilai kelas (KF-PMK-08, SRS 9.2): templat XLSX dibangkitkan per kelas dari rencana penilaian. Lembar pertama "Nilai" berisi kolom `nim` (format teks), `nama`, lalu satu kolom per komponen berjudul nama komponen menurut urutan rencana, dengan baris peserta AKTIF beserta nilai tersimpannya; lembar "Petunjuk" memuat CPMK dan bobot tiap komponen. Berkas impor (XLSX atau CSV, paling besar 5 MB dan 2.000 baris) hanya dibaca dan divalidasi server, lalu nilainya mengisi tabel sebagai perubahan bertanda; nilai baru tersimpan setelah dosen menekan Simpan, sehingga pemeriksaan konflik, log audit, dan perhitungan ulang sama dengan input langsung (keputusan pemilik produk, 6 Desember 2026). Judul kolom komponen dicocokkan setelah dinormalkan seperti impor data induk; kolom `nim` wajib, paling sedikit satu kolom komponen harus ada, kolom komponen yang tidak ada berarti komponen itu tidak diubah, dan kolom lain menolak berkas. Sel kosong tidak mengubah nilai tersimpan (keputusan pemilik produk, 6 Desember 2026); penghapusan nilai dilakukan di tabel. Setiap baris diperiksa: NIM wajib, unik di dalam berkas, peserta kelas itu, dan tidak MUNDUR; nilai 0–100 dengan paling banyak dua desimal. Bila ada baris yang gagal, tidak ada nilai yang dimuat dan setiap baris gagal dilaporkan beserta alasannya. Status nilai kelas (KF-PMK-17, 18, SRS 8): dosen pengampu mana pun (UTAMA atau ANGGOTA) mengajukan kelas berstatus DRAF atau DIKEMBALIKAN; Koordinator Mata Kuliah memverifikasi atau mengembalikan kelas berstatus DIAJUKAN. Tidak ada transisi selama periode ditutup atau portofolio DIKUNCI, dan tidak ada penarikan pengajuan oleh dosen. Syarat pengajuan: rencana penilaian ada dan sesuai CPMK aktif (setiap komponen mengukur CPMK aktif dan `periksaBobotKomponen` lolos), karena pengajuan pertama mengunci rencana penilaian; lalu setiap peserta AKTIF memiliki nilai pada semua komponen. Kelas tanpa peserta aktif boleh diajukan, agar portofolio tetap dapat dikunci (keputusan pemilik produk, 6 Desember 2026). Halaman nilai menampilkan tombol Ajukan yang dinonaktifkan beserta daftar syarat yang belum terpenuhi (SRS 9.1), termasuk perubahan tabel yang belum disimpan. Verifikasi ditolak bila ada peserta aktif tanpa nilai lengkap, misalnya karena peserta ditambahkan atau diaktifkan kembali setelah pengajuan; Koordinator diarahkan untuk mengembalikan kelas (keputusan pemilik produk, 6 Desember 2026). Pengembalian mewajibkan catatan (1–1.000 karakter) yang disimpan di `catatan_pengembalian` dan di `alasan` log audit; pengajuan ulang mengosongkan `catatan_pengembalian` karena riwayatnya ada di log audit (keputusan pemilik produk, 6 Desember 2026). Pengajuan mengisi `diajukan_pada`; verifikasi mengisi `diverifikasi_pada` dan `diverifikasi_oleh`. Transisi mengunci baris `portofolio_mk` lalu `kelas` dengan `FOR UPDATE`, sama urutannya dengan penyimpanan rencana penilaian, dan dicatat sebagai AJUKAN, VERIFIKASI, atau KEMBALIKAN pada `kelas` beserta status dan catatan sebelum dan sesudahnya. Notifikasi kelas diajukan dan dikembalikan (KF-PDK-04) dipasang bersama modul `notifikasi`. Catatan analisis (KF-PMK-11): `kelas.catatan_analisis` hanya diubah dosen pengampu kelas itu (UTAMA atau ANGGOTA) dengan peran Dosen aktif, sedangkan `portofolio_mk.analisis_singkat` diubah Koordinator Mata Kuliah; Koordinator tidak mengubah catatan kelas (keputusan pemilik produk, 6 Desember 2026). Keduanya dapat diubah selama portofolio DRAF dan periode belum ditutup, apa pun status nilai kelasnya, karena analisis biasanya ditulis setelah nilai diverifikasi (keputusan pemilik produk, 6 Desember 2026). Teks dipangkas, dan teks kosong disimpan sebagai `null`; batas panjangnya 2.000 karakter untuk catatan kelas dan 5.000 karakter untuk analisis singkat. Masukan membawa teks tersimpan yang dilihat pengguna; bila berbeda dengan isi basis data, penyimpanan ditolak dengan KONFLIK agar tulisan pengampu lain tidak tertimpa. Penyimpanan mengunci baris `portofolio_mk` (dan `kelas` untuk catatan kelas) dengan `FOR UPDATE`, dicatat UBAH pada `kelas` atau `portofolio_mk` beserta teks sebelum dan sesudahnya, dan penyimpanan tanpa perubahan tidak dicatat. Bagian 4 menampilkan catatan semua kelas kepada semua peran yang dapat membaca portofolio, beserta P per CPMK kelas itu sebagai bahan analisis; bila ada CPMK tidak tercapai, halaman mengingatkan bahwa analisis singkat menjadi syarat penguncian (SRS 8). Rencana CQI (KF-PMK-12, 13): Koordinator Mata Kuliah menambah, mengubah, dan menghapus baris `cqi_mk` satu per satu selama portofolio DRAF dan periode belum ditutup, apa pun status nilai kelasnya (keputusan pemilik produk, 6 Desember 2026). Setiap baris memilih satu CPMK aktif mata kuliah atau "Masalah umum" (`cpmk_id` kosong); baris yang CPMK-nya kemudian dinonaktifkan tetap dapat diubah tanpa dipindah. Masalah dan rencana perbaikan paling banyak 2.000 karakter, penanggung jawab 150, dan jadwal implementasi 100, semuanya wajib. Untuk setiap CPMK yang status gabungannya tidak tercapai dan belum memiliki baris CQI, bagian 5 menyiapkan draf dengan masalah "CPMK-x tidak tercapai"; draf baru tersimpan setelah Koordinator melengkapi isian lain, karena kolomnya NOT NULL (keputusan pemilik produk, 6 Desember 2026). Baris CQI untuk CPMK yang kemudian tercapai tidak dihapus otomatis, melainkan diberi keterangan agar Koordinator memutuskan (keputusan pemilik produk, 6 Desember 2026). Mode ubah membawa `diubah_pada` yang dilihat pengguna; bila sudah berbeda, penyimpanan ditolak dengan KONFLIK. Baris yang sudah ditindaklanjuti periode berikutnya (dirujuk `cqi_asal_id`) tidak dapat dihapus. Penyimpanan mengunci baris `portofolio_mk` dengan `FOR UPDATE` dan dicatat TAMBAH, UBAH, atau HAPUS pada `cqi_mk`; perubahan tanpa beda tidak dicatat. Tindak lanjut CQI periode sebelumnya (KF-PMK-14, `server/portofolio-mk/tindak-lanjut.ts`; keputusan pemilik produk, 7 Desember 2026): rencana periode sebelumnya diambil dari Portofolio Mata Kuliah DIKUNCI terbaru untuk mata kuliah yang sama yang periodenya dimulai sebelum periode portofolio yang dibuka, dan ditampilkan kepada semua peran pembaca di atas Rencana CQI bagian 5, dengan tautan ke portofolio lamanya. Selama portofolio yang dibuka DRAF dan periodenya belum ditutup, Koordinator Mata Kuliah portofolio itu memperbarui `status` (DIRENCANAKAN, BERJALAN, SELESAI, DIBATALKAN) dan `catatan_tindak_lanjut` (paling banyak 2.000 karakter, boleh kosong) langsung pada baris `cqi_mk` lama; hanya kedua kolom itu yang berubah, isi lain portofolio lama tetap terkunci. Penyimpanan mengunci baris `portofolio_mk` yang dibuka lalu baris `cqi_mk` lama dengan `FOR UPDATE`, memeriksa ulang bahwa baris itu milik portofolio periode sebelumnya, menolak dengan KONFLIK bila `diubah_pada` berbeda dari yang dilihat, dan mencatat UBAH pada `cqi_mk` (lingkup mata kuliah, `data_sesudah` memuat portofolio asal perubahan). Rencana yang belum tuntas dapat dilanjutkan: Sistem menyalin masalah, rencana, penanggung jawab, dan jadwal sebagai baris CQI baru portofolio yang dibuka dengan `cqi_asal_id` menunjuk baris lama (CPMK yang sudah nonaktif menjadi masalah umum), paling banyak sekali per baris lama, dicatat TAMBAH; status baris lama tidak berubah. Baris lanjutan diberi keterangan asal periodenya. Pembaruan tindak lanjut tidak menjadi syarat penguncian. Bagian 5 PDF Portofolio Mata Kuliah memuat tabel tindak lanjut (CPMK, masalah, status, catatan) sebelum rencana CQI periode ini; karena PDF portofolio lama tersimpan saat penguncian, status terbaru hanya tampil pada PDF dan halaman portofolio periode berikutnya. Penguncian Portofolio Mata Kuliah (KF-PMK-19, 20): selama portofolio DRAF pada periode yang belum ditutup, Koordinator Mata Kuliah melihat panel syarat penguncian di atas navigasi bagian, berisi jumlah dan rincian syarat yang belum terpenuhi serta tombol Kunci yang nonaktif sampai semua syarat terpenuhi (SRS 9.1). Syaratnya: portofolio memiliki kelas dan nilai semua kelas berstatus Diverifikasi; rencana penilaian sesuai CPMK aktif (keputusan pemilik produk, 6 Desember 2026); analisis singkat terisi bila ada CPMK yang status gabungannya tidak tercapai; setiap CPMK tidak tercapai memiliki paling sedikit satu baris CQI dengan CPMK itu (baris masalah umum tidak menggantikannya); dan setiap jenis dokumen wajib memiliki berkas. Penguncian meminta konfirmasi, dan server memeriksa ulang semua syarat (8.3). Log audit KUNCI pada `portofolio_mk` memuat status sebelum dan sesudah, T dan S yang dibekukan, waktu penguncian, serta kode dan bobot CPMK. Setelah dikunci, kepala halaman menampilkan waktu penguncian dan penguncinya, dan seluruh bagian hanya dapat dibaca oleh semua peran (KF-PMK-20) melalui pemeriksaan status yang sudah ada pada setiap mutasi. Pembukaan kunci (KF-PDK-03, 8.5): Admin dalam lingkupnya (Admin seluruh data, atau Admin fakultas untuk program studi di fakultasnya; diperiksa lewat objek `portofolioMk`) melihat tombol Buka kunci di kepala halaman portofolio berstatus DIKUNCI pada periode yang belum ditutup; dialognya mewajibkan alasan. Dasbor Dosen dan Koordinator (KF-LAP-07, UI-02, modul `dasbor`): beranda menampilkan dasbor menurut peran aktif. Dosen melihat kelas yang diampunya pada periode peran Dosen aktif, dikelompokkan per Portofolio Mata Kuliah; Koordinator melihat seluruh kelas Portofolio Mata Kuliah penugasannya beserta jumlah syarat penguncian yang belum terpenuhi (selama Draf dan periode terbuka). Kemajuan input nilai per kelas (`susunKemajuan`) = sel nilai terisi dibagi peserta AKTIF × komponen rencana penilaian, dibulatkan ke bawah agar 100% hanya tampil bila lengkap, beserta jumlah peserta aktif yang nilainya lengkap; kelas tanpa komponen atau tanpa peserta aktif tidak memiliki persentase. Status CPMK per kelas dan gabungan diambil dari `ambilCapaianPortofolio` sehingga sama dengan bagian 4 halaman portofolio, termasuk nilai kelas yang belum diverifikasi. Ringkasan Dosen: kelas diampu, nilai belum lengkap, siap diajukan (Draf atau Dikembalikan dengan nilai lengkap), serta diajukan atau diverifikasi; kelas Dikembalikan menampilkan catatan pengembaliannya. Ringkasan Koordinator: kelas menunggu verifikasi, diverifikasi, masih diisi dosen, dan syarat penguncian. Dasbor Admin dan Penjamin Mutu (KF-LAP-08): kelengkapan Portofolio Mata Kuliah per program studi pada satu periode (bawaan periode aktif, dapat diganti lewat parameter `?periode=`), dalam lingkup peran (seluruh data atau satu fakultas); program studi aktif tanpa portofolio tetap tampil. Portofolio dianggap lengkap bila Dikunci (keputusan pemilik produk, 6 Desember 2026); persentase dikunci dibulatkan ke bawah. Portofolio Draf masuk ke satu tahapan menurut hambatan pertama (`tahapanPortofolio`): Tanpa Koordinator (belum ada `penugasan_koordinator`), Nilai diproses (belum ada kelas atau ada kelas yang belum DIVERIFIKASI), Dokumen wajib kurang (ada jenis dokumen wajib tingkat mata kuliah tanpa berkas), lalu Menunggu penguncian (syarat lain seperti analisis dan CQI tidak diperiksa di dasbor agar kueri tetap ringan). Dasbor juga mendaftar portofolio yang belum dikunci beserta tahapannya dan tautan ke portofolio. Di bawahnya tampil kelengkapan Portofolio Program Studi per program studi (keputusan pemilik produk, 7 Desember 2026; `dasborKelengkapanProdi`, `server/dasbor/kelengkapan-prodi.ts`): portofolio yang seharusnya ada = setiap kurikulum aktif (program studi aktif) × angkatan yang memiliki mahasiswa berstatus AKTIF atau CUTI, ditambah portofolio yang sudah dibuat pada periode itu; kombinasi tanpa portofolio dihitung Belum dibuat; lengkap = FINAL, persentase dibulatkan ke bawah. Portofolio Draf masuk ke tahapan menurut hambatan pertama dari syarat finalisasi SRS 8 (`dataKesiapanFinal`, rekap CPL terkini): MK belum dikunci (ada Portofolio Mata Kuliah kontributor belum dikunci, meskipun dapat dikecualikan dengan alasan), Analisis kurang (CPL belum tercapai tanpa penyebab utama), Rencana perbaikan kurang, Kesimpulan kosong, Dokumen wajib kurang, lalu Siap difinalkan. Daftar portofolio belum Final memuat kombinasi Belum dibuat (tanpa tautan) dan portofolio Draf beserta tautannya. Dasbor Kaprodi (KF-LAP-06, `server/dasbor/kaprodi.ts`): beranda Kaprodi memakai pemilih periode yang sama (bawaan periode aktif) dan menampilkan tiga bagian untuk program studi peran aktif (keputusan pemilik produk, 7 Desember 2026). (1) Capaian setiap CPL per angkatan: untuk setiap kurikulum program studi dan setiap angkatan yang memiliki mahasiswa atau portofolio, dipakai Portofolio Program Studi terbaru angkatan itu yang periode pelaporannya dimulai paling lambat pada periode yang dipilih (`pilihPortofolioTerbaru`; periode sama, id terbesar); angkanya dari `ambilRekapCpl`, sehingga portofolio FINAL memakai salinan beku dan portofolio DRAF dihitung dari data terkini, sama dengan bagian 4 halaman portofolio. Kolom memuat CPL aktif ditambah CPL nonaktif yang masih muncul di rekap beku; angkatan tanpa portofolio ditampilkan tanpa angka. Kurikulum nonaktif tanpa mahasiswa dan tanpa portofolio disembunyikan. (2) Jumlah Portofolio Mata Kuliah per status pada periode yang dipilih, memakai `dasborKelengkapan` yang dibatasi ke satu program studi sehingga tahapan Draf dan daftar portofolio belum dikunci sama dengan KF-LAP-08. (3) Rencana CQI belum selesai: baris `cqi_mk` dari Portofolio Mata Kuliah program studi ini dan baris `cqi_prodi` dari Portofolio Program Studi-nya yang berstatus DIRENCANAKAN atau BERJALAN, dari seluruh periode, terbaru lebih dulu, paling banyak 50 baris dengan jumlah seluruhnya disebutkan; setiap baris menautkan ke bagian CQI atau rencana perbaikan portofolionya. Status CQI mata kuliah diperbarui lewat KF-PMK-14; status rencana perbaikan program studi (`cqi_prodi`) belum memiliki cara pembaruan sehingga tetap DIRENCANAKAN. Ekspor PDF (KF-LAP-01, 03): kepala halaman portofolio menampilkan tombol Unduh PDF kepada semua peran yang dapat membacanya (modul `laporan`, `muatDataPdfPortofolioMk` dan `buatPdfPortofolioMk` dengan `@react-pdf/renderer`). PDF berukuran A4 tegak dan memuat bagian 1–6 berurutan mengikuti templat (keputusan pemilik produk, 6 Desember 2026): identitas (mata kuliah, program studi dan fakultas, kurikulum, semester dan periode, SKS dan sifat, Koordinator, pengampu, kelas); CPMK dengan rumusan, keterkaitan CPL yang DISETUJUI beserta porsinya bila bukan 100, metode pembelajaran, dan metode asesmen dari teknik komponen; rencana dan realisasi penilaian per CPMK dengan komponen, teknik, bobot, dan indikatornya, serta rata-rata, persentase capaian, dan M gabungan; analisis berisi S, T, CPMK tercapai dan tidak tercapai, analisis singkat, dan catatan per kelas; baris CQI; serta daftar periksa jenis dokumen mata kuliah beserta nama berkasnya. Setiap halaman memuat kepala berisi status dan waktu penguncian serta kaki berisi waktu pembangkitan dan nomor halaman; portofolio Draf diberi tanda air "DRAF" dan nama berkasnya berakhiran "(Draf)". Huruf yang dipakai Helvetica bawaan PDF, sehingga karakter di luar WinAnsi diganti (misalnya ≥ menjadi >=, lainnya "?") dan pemenggalan kata dimatikan. PDF Portofolio Program Studi (KF-LAP-02, 03; `server/laporan/pdf-portofolio-prodi.tsx`) memakai gaya, kepala, kaki, tanda air, dan aturan huruf yang sama melalui modul bersama `server/laporan/pdf-dasar.tsx`, berukuran A4 tegak, dan memuat bagian 1–8 templat: identitas (program studi, fakultas, perguruan tinggi, Kaprodi, kurikulum dan tahun penerapan, angkatan dan jumlah mahasiswa, periode pelaporan); daftar CPL dengan aspek dan profil lulusan; matriks CPMK terhadap CPL; rekapitulasi berisi parameter (S, pembobotan, aturan mengulang), ringkasan per CPL, dan tabel kontributor per CPL dengan M, rata-rata, serta skor dan skor maksimum, ditambah daftar Portofolio Mata Kuliah belum dikunci (Draf) atau alasan pengecualian (Final); analisis pemenuhan CPL; rencana perbaikan; kesimpulan umum; serta lampiran berisi RPS kontributor dan daftar jenis dokumen program studi beserta nama berkasnya, tanpa PDF itu sendiri. Rekap memakai salinan beku bila portofolio FINAL. Kepala halaman memuat status dan waktu finalisasi; nama berkasnya "Portofolio Program Studi {prodi} Angkatan {angkatan} {periode}.pdf", berakhiran "(Draf)" selama Draf. Setelah dikunci, bagian 2 halaman web masih membaca CPMK terkini; PDF tersimpan menjadi acuan isi yang dibekukan. Dokumen bangkitan penguncian (KF-PMK-16, 8.3 langkah 6) tampil di bagian 6 sebagai berkas tingkat mata kuliah dan tidak dapat dihapus pengguna. Daftar nilai berisi satu baris per peserta (urut kelas lalu NIM) dengan kelas, NIM, nama, status AKTIF atau MUNDUR, nilai setiap komponen (kolom berjudul nama, CPMK, dan bobot), nilai setiap CPMK, dan nilai akhir AB-06 yang hanya diisi bagi peserta aktif dengan nilai semua CPMK. Rekap nilai per CPMK berisi, untuk setiap CPMK, baris per kelas (dihitung dengan rumus 8.1 dari nilai CPMK beku) dan baris gabungan dari `rekap_cpmk_mk`, dengan bobot, M, rata-rata, persentase capaian, dan status. Kepala kedua lembar memuat mata kuliah, periode, T (dan S pada rekap), serta waktu penguncian WIB; angka dibulatkan dua desimal. Dokumen pendukung mata kuliah (KF-PMK-15, KF-PDK-06, 07): bagian 6 menampilkan daftar periksa semua jenis dokumen tingkat MATA_KULIAH beserta tanda wajib, opsional, atau bangkitan Sistem, jumlah berkas, dan daftar berkas (kelas atau tingkat mata kuliah, ukuran, pengunggah, waktu unggah) kepada semua peran yang dapat membaca portofolio. Dosen pengampu dengan peran Dosen aktif mengunggah jenis dokumen mata kuliah apa pun untuk kelas yang diampunya (`kelas_id` terisi); Koordinator Mata Kuliah mengunggah untuk tingkat mata kuliah (`kelas_id` kosong) atau kelas mana pun pada portofolio itu (keputusan pemilik produk, 6 Desember 2026). Pilihan kelas wajib dipilih secara eksplisit. Jenis bangkitan Sistem dan jenis tingkat PROGRAM_STUDI tidak dapat diunggah. Satu jenis boleh memiliki beberapa berkas, dan jenis wajib terpenuhi oleh paling sedikit satu berkas di portofolio, dari kelas mana pun atau tingkat mata kuliah (keputusan pemilik produk, 6 Desember 2026); bagian 6 mendaftar jenis wajib yang belum terpenuhi sebagai syarat penguncian (SRS 8, `jenisWajibBelumAda`). Unggah dan hapus hanya selama portofolio DRAF dan periode belum ditutup. Dosen hanya menghapus berkas yang diunggahnya sendiri (`diunggah_oleh`), sedangkan Koordinator menghapus berkas mana pun (keputusan pemilik produk, 6 Desember 2026). Pencatatan dan penghapusan mengunci baris `portofolio_mk` dengan `FOR UPDATE`, memeriksa ulang syaratnya, dan dicatat TAMBAH atau HAPUS pada `dokumen`. Menonaktifkan induk tidak ikut menonaktifkan turunannya. Pilihan induk pada formulir hanya memuat yang aktif, ditambah induk saat ini yang ditandai "(nonaktif)".
- Route Handler: sama, dengan `responsGalatAkses(galat)` yang menghasilkan HTTP 403.

Kegagalan langkah 2–4 menghasilkan galat `AksesDitolak` (HTTP 403 pada Route Handler); kegagalan langkah 5 menghasilkan galat `StatusTidakMengizinkan` (HTTP 409) dengan pesan penyebab. Menyembunyikan tombol di antarmuka tidak menggantikan pemeriksaan di server.

### 9.3 Matriks Izin

C = membuat, R = membaca, U = mengubah, V = memverifikasi, mengunci, atau memfinalkan. Keterangan "lingkup" berarti terbatas pada lingkup peran.

| Objek | Admin | Dosen | Koordinator | Kaprodi | Penjamin Mutu |
| --- | --- | --- | --- | --- | --- |
| Data induk, periode, akun, penugasan | CRU | – | – | R | R |
| Parameter penilaian | CRU | R | R | U (lingkup) | R |
| Profil Lulusan dan CPL | R | R | R | CRU (lingkup) | R |
| CPMK dan bobot | R | R | CRU (lingkup) | R | R |
| Keterkaitan CPMK–CPL | R | R | C (usul, lingkup) | V (lingkup) | R |
| Komponen penilaian | R | R | CRU (lingkup) | R | R |
| Nilai mahasiswa | R | CRU (kelas sendiri) | R, V | R | R |
| Analisis dan CQI mata kuliah | R | C (catatan kelas) | CRU, V (lingkup) | R | R |
| Dokumen mata kuliah | R | C (kelas sendiri), D (unggahan sendiri) | CRUD (lingkup) | R | R |
| Portofolio Program Studi | R | – | – | CRU, V (lingkup) | R |
| Dokumen program studi | R | – | – | CRD (lingkup, selama Draf) | R |
| Pembukaan kunci | V | – | – | – | – |
| Catatan tinjauan | – | – | C | C | C |
| Log audit | R | – | – | R (lingkup) | R |

## 10. Rancangan Antarmuka Server

### 10.1 Konvensi

| Aspek | Ketentuan |
| --- | --- |
| Mutasi formulir | Server Action di `src/app/**/actions.ts`, memanggil `src/server/<modul>` |
| Galat aturan bisnis | Modul layanan melempar `GalatLayanan(kode, pesan, rincian?)`; pelanggaran indeks unik (Prisma P2002) diterjemahkan modul layanan menjadi pesan per field. `hasilGalat` mengubah `GalatLayanan` dan `AksesDitolak` menjadi hasil gagal dan melempar ulang galat lain |
| Log audit | Setiap perubahan memanggil `catatAudit(tx, …)` dengan pelaku (`penggunaId`, `peranAktif` = kunci peran aktif) serta salinan baris sebelum dan sesudah. Menonaktifkan atau mengaktifkan dicatat sebagai UBAH |
| Unduhan, impor, ekspor | Route Handler di `src/app/api/**/route.ts` |
| Validasi | Skema Zod untuk setiap masukan; galat validasi dikembalikan per field |
| Bentuk hasil Server Action | `{ ok: true, data }` atau `{ ok: false, kode: "BOBOT_TIDAK_100", pesan: "Jumlah bobot CPMK 90%. Jumlah bobot harus 100%.", rincian?: [...] }` |
| Pembaruan tampilan | `revalidatePath` atau `revalidateTag` setelah mutasi |
| Halaman data | Parameter `halaman` dan `per_halaman` (maksimal 100) pada kueri daftar |

### 10.2 Daftar Server Action

| Modul | Server Action | Peran | Kebutuhan |
| --- | --- | --- | --- |
| akses | `gantiPeranAktif` | Semua | KF-AUT-04, 05 |
| data-induk | `simpanPerguruanTinggi`, `simpanFakultas`, `simpanProdi`, `simpanKurikulum`, `simpanPeriode`, `simpanDosen`, `simpanMahasiswa`, `simpanMataKuliah`, `simpanKelas`, `nonaktifkan<Entitas>`, `aktifkan<Entitas>`, `aturKataSandiDosen` | Admin | KF-DI-01, 02 |
| data-induk | `simpanMetodePembelajaran`, `simpanTeknikAsesmen`, `simpanJenisDokumen`, `nonaktifkan<Entitas>`, `aktifkan<Entitas>`, `hapusJenisDokumen` | Admin | KF-DI-02, 07 |
| data-induk | `aturDosenPengampu`, `hapusDosenPengampu`, `aturPesertaKelas`, `aturStatusPeserta`, `hapusKelas`, `aktifkanPeriode`, `tutupPeriode` | Admin | KF-DI-01, 02, 06 |
| akses | `tetapkanKaprodi`, `akhiriKaprodi`, `tetapkanKoordinator`, `akhiriKoordinator` | Admin | KF-AUT-07, 08 |
| data-induk | `simpanParameterPenilaian` | Admin, Kaprodi | KF-DI-08 |
| kurikulum | `simpanProfilLulusan`, `hapusProfilLulusan`, `simpanCpl` (beserta sumber turunan Profil Lulusan), `nonaktifkanCpl`, `aktifkanCpl`, `hapusCpl` | Kaprodi | KF-OBE-01 s.d. 03 |
| kurikulum | `simpanDaftarCpmk` (seluruh CPMK aktif beserta bobot dan metode pembelajaran sekaligus; masukan objek terstruktur, galat per baris berkunci `cpmk.<indeks>.<bidang>`) | Koordinator | KF-OBE-04, 05 |
| kurikulum | `usulkanKeterkaitan` (masukan terstruktur: `mataKuliahId`, `cpmkId`, daftar `{ cplId, porsi, usulkanUlang }` yang menggantikan daftar lama; galat per baris berkunci `keterkaitan.<indeks>.<bidang>`) | Koordinator | KF-OBE-06 |
| kurikulum | `validasiKeterkaitan` (masukan terstruktur: `cpmkId`, `cplId`, `keputusan` SETUJUI atau TOLAK, `statusTerlihat`, `porsiTerlihat`, `catatan` wajib bila TOLAK; TOLAK pada keterkaitan DISETUJUI berarti mencabut) | Kaprodi | KF-OBE-07 |
| portofolio-mk | `simpanRencanaPenilaian` (masukan terstruktur: `portofolioMkId`, daftar `{ id, cpmkId, teknikAsesmenId, nama, indikator, bobot }` yang menggantikan daftar lama; galat per baris berkunci `komponen.<indeks>.<bidang>`, galat bobot per CPMK berkunci `cpmk.<id>`) | Koordinator | KF-PMK-04, 05 |
| nilai | `simpanNilaiKelas` (masukan: `kelasId` dan daftar sel yang berubah `{ kelasMahasiswaId, komponenPenilaianId, nilai, nilaiSebelum }`, paling banyak 10.000; `nilai` kosong menghapus; galat per sel berkunci `perubahan.<indeks>.nilai`; KONFLIK bila `nilaiSebelum` tidak sama dengan nilai tersimpan; mengembalikan `jumlahBerubah`) | Dosen pengampu | KF-PMK-06, 07, KF-HIT-01 |
| portofolio-mk | `ajukanKelas` (masukan `{ kelasId }`; galat SYARAT_BELUM_TERPENUHI membawa daftar syarat di `rincian.syarat`) | Dosen pengampu | KF-PMK-17 |
| portofolio-mk | `verifikasiKelas` (masukan `{ kelasId }`; NILAI_BELUM_LENGKAP bila ada peserta aktif tanpa nilai lengkap), `kembalikanKelas` (masukan `{ kelasId, catatan }`, catatan wajib) | Koordinator | KF-PMK-18 |
| portofolio-mk | `simpanCatatanKelas` (masukan `{ kelasId, catatan, catatanSebelum }`; catatan kosong menghapus; KONFLIK bila `catatanSebelum` tidak sama dengan teks tersimpan; mengembalikan `berubah`) | Dosen pengampu | KF-PMK-11 |
| portofolio-mk | `simpanAnalisisMk` (masukan `{ portofolioMkId, analisis, analisisSebelum }`; aturan sama dengan `simpanCatatanKelas`) | Koordinator | KF-PMK-11 |
| portofolio-mk | `simpanCqiMk` (formulir: `portofolioMkId`, `id` kosong untuk tambah, `versi` = `diubah_pada` pada mode ubah, `cpmkId` atau `umum`, `masalah`, `rencanaPerbaikan`, `penanggungJawab`, `jadwalImplementasi`; KONFLIK bila `versi` berbeda), `hapusCqiMk` (masukan `{ portofolioMkId, id }`) | Koordinator | KF-PMK-12, 13 |
| portofolio-mk | `perbaruiTindakLanjutCqi` | Koordinator | KF-PMK-14 (FormData: `portofolioMkId` portofolio yang dibuka, `id` baris lama, `status`, `catatan`, `versi`; mengembalikan `{ berubah }`) |
| portofolio-mk | `lanjutkanCqi` | Koordinator | KF-PMK-14 (`{ portofolioMkId, id }`) |
| portofolio-mk | `kunciPortofolioMk` (masukan `{ portofolioMkId }`; gagal `SYARAT_BELUM_TERPENUHI` dengan `rincian.syarat` berisi daftar syarat yang belum terpenuhi) | Koordinator | KF-PMK-19, 20, KF-HIT-03 |
| portofolio-prodi | `simpanAnalisisProdi` (masukan `{ portofolioProdiId, bidang, teks, teksSebelum }`, `bidang` salah satu `penyebabUtama` atau `keteranganTambahan`, teks paling banyak 5.000 karakter, kosong menghapus; KONFLIK bila `teksSebelum` tidak sama dengan teks tersimpan; ditolak PORTOFOLIO_FINAL atau PERIODE_DITUTUP bila portofolio Final atau periode pelaporan ditutup; mengembalikan `berubah`. Kewajiban penyebab utama bila ada CPL belum tercapai diperiksa saat finalisasi, bukan saat menyimpan) | Kaprodi | KF-PPS-10 |
| portofolio-prodi | `buatPortofolioProdi` (formulir: `kurikulumId` milik program studi Kaprodi, `angkatan` yang memiliki mahasiswa pada kurikulum itu, `periodeAkademikId` yang belum ditutup; kombinasi ketiganya unik, duplikat ditolak `KONFLIK`) | Kaprodi | KF-PPS-01 |
| portofolio-prodi | `simpanCqiProdi` (formulir: `portofolioProdiId`, `id` kosong untuk tambah, `versi` = `diubah_pada` pada mode ubah, `cplId` CPL aktif kurikulum portofolio (CPL lama tetap boleh pada mode ubah), `masalahUtama`, `rencanaTindakan`, `penanggungJawab`, `waktuPelaksanaan`; KONFLIK bila `versi` berbeda), `hapusCqiProdi` (masukan `{ portofolioProdiId, id }`); keduanya ditolak bila portofolio Final atau periode pelaporan ditutup. Draf KF-PPS-12 tidak disimpan otomatis | Kaprodi | KF-PPS-11, 12 |
| portofolio-prodi | `perbaruiTindakLanjutCqiProdi` (FormData: `portofolioProdiId`, `id`, `status`, `catatan` opsional, `versi`; mengembalikan `{ berubah }`; diizinkan pada status portofolio dan periode apa pun, 7.10) | Kaprodi | KF-PPS-11 |
| portofolio-prodi | `simpanKesimpulanProdi` (masukan `{ portofolioProdiId, teks, teksSebelum }`, teks paling banyak 5.000 karakter, kosong menghapus; aturan KONFLIK, PORTOFOLIO_FINAL, dan PERIODE_DITUTUP sama dengan `simpanAnalisisProdi`). Kalimat AB-13 (`susunKesimpulan`) dibangkitkan saat halaman dibaca dari rekapitulasi bagian 4 dan hanya tersimpan setelah Kaprodi memilih Simpan | Kaprodi | KF-PPS-13 |
| portofolio-prodi | `finalkanPortofolioProdi` (formulir: `portofolioProdiId`, `alasanPengecualian` bila ada Portofolio Mata Kuliah kontributor belum dikunci) | Kaprodi (lingkup portofolio) | KF-PPS-17, 18, KF-HIT-04. Menjalankan langkah finalisasi 8.4; syarat yang belum terpenuhi dikembalikan sebagai `SYARAT_BELUM_TERPENUHI` dengan `rincian.syarat`, alasan pengecualian yang kosong padahal diperlukan sebagai `VALIDASI` pada bidang `alasanPengecualian` |
| audit | `bukaKunciPortofolioMk` (formulir: `portofolioMkId`, `alasan` 1–1.000 karakter; dipanggil dari halaman Portofolio Mata Kuliah), `bukaFinalPortofolioProdi` (formulir: `portofolioProdiId`, `alasan` 1–1.000 karakter; dipanggil dari halaman Portofolio Program Studi berstatus Final) | Admin (lingkup portofolio) | KF-PDK-03 |
| audit | `tulisCatatanTinjauanMk` (Koordinator, Kaprodi, Penjamin Mutu), `tulisCatatanTinjauanProdi` (Kaprodi, Penjamin Mutu); semua status portofolio, hanya tambah (7.13) | Koordinator, Kaprodi, Penjamin Mutu | KF-PDK-05 |
| akun | `ubahKataSandi` (masukan: kata sandi saat ini, kata sandi baru, ulangi; log audit UBAH `pengguna` tanpa nilai kata sandi) | Semua pengguna yang masuk, hanya akunnya sendiri | KF-AUT-11 |
| notifikasi | `tandaiDibaca` (masukan: `id` opsional; tanpa `id` menandai seluruh notifikasi belum dibaca milik pengguna; log audit UBAH per notifikasi) | Semua pengguna yang masuk, hanya notifikasi miliknya | KF-PDK-04 |

### 10.3 Daftar Route Handler

| Metode | Jalur | Peran | Fungsi |
| --- | --- | --- | --- |
| GET, POST | `/api/auth/[...all]` | Publik | Penanganan Better Auth (masuk, keluar, atur ulang kata sandi) |
| GET | `/api/imports/templates/[type]` | Admin | Unduh templat impor XLSX data induk |
| GET | `/api/classes/[id]/grades/template` | Dosen pengampu | Unduh templat impor nilai kelas (9.2): peserta aktif dan nilai tersimpan |
| POST | `/api/imports/[type]` | Admin | Unggah dan proses berkas impor data induk (multipart, isian `berkas`); berkas asli disimpan ke bucket `temporary`, lalu mengembalikan `{ ok: true, data: LaporanImpor }` berisi jumlah ditambah, diperbarui, tidak berubah, dan baris gagal beserta alasannya. Galat berkas (format, kolom wajib hilang, kosong, terlalu besar) dikembalikan sebagai `{ ok: false, … }` dengan HTTP 400; akses ditolak dengan HTTP 403 |
| POST | `/api/classes/[id]/grades/import` | Dosen pengampu | Membaca berkas nilai kelas (multipart, isian `berkas`) selama nilai kelas dapat diubah; berkas asli disimpan ke bucket `temporary`, lalu mengembalikan `{ ok: true, data: { jumlahBaris, sel, gagal } }`. `sel` berisi `{ kelasMahasiswaId, komponenPenilaianId, nilai }` untuk mengisi tabel UI-10 dan kosong bila `gagal` berisi baris. Tidak ada nilai yang disimpan; penyimpanan lewat `simpanNilaiKelas`. Galat berkas (format, kolom, kosong, terlalu besar) dan nilai yang terkunci dikembalikan sebagai `{ ok: false, … }` dengan HTTP 400; akses ditolak dengan HTTP 403 |
| POST | `/api/documents` | Dosen pengampu, Koordinator, Kaprodi (lingkup portofolio) | Bila formulir membawa `portofolioProdiId`: Kaprodi mengunggah dokumen Portofolio Program Studi (multipart: `portofolioProdiId`, `jenisDokumenId` tingkat `PROGRAM_STUDI` yang bukan bangkitan Sistem, `berkas`) dengan pemeriksaan berkas yang sama, kunci objek `portofolio-prodi/{id}/{kodeJenis}/{uuid}.{ext}`, selama portofolio DRAF dan periode belum ditutup (KF-PPS-16). Selain itu: unggah dokumen Portofolio Mata Kuliah (multipart: `portofolioMkId`, `jenisDokumenId`, `kelasId` berisi ID kelas atau `mk` untuk tingkat mata kuliah, `berkas`) ke bucket `document` (9.2). Urutan: `Origin`, peran, lingkup, aturan pengunggah, ukuran (≤ 20 MB), format dari isi berkas, keadaan portofolio dan jenis, `PutObject`, lalu pencatatan; bila pencatatan gagal, objeknya dihapus. Mengembalikan `{ ok: true, data: { id } }`; galat isian dengan HTTP 400 dan `rincian` per bidang, akses ditolak HTTP 403 |
| GET | `/api/documents/[id]` | Semua peran dalam lingkup portofolio | Mengalihkan (302) ke presigned URL `GetObject` berumur 5 menit dengan `Content-Disposition: attachment` berisi nama asli berkas; dokumen yang tidak ada atau di luar lingkup dijawab 404 atau 403. Lingkup diperiksa terhadap Portofolio Mata Kuliah atau Portofolio Program Studi pemilik dokumen |
| DELETE | `/api/documents/[id]` | Dosen (unggahan sendiri), Koordinator, Kaprodi (lingkup portofolio) | Hapus catatan dokumen selama portofolio DRAF dan periode belum ditutup (9.2), lalu menghapus objeknya; kegagalan menghapus objek setelah catatan terhapus hanya dicatat di log server. Dokumen Portofolio Program Studi hanya dihapus Kaprodi, dan lampiran bangkitan Sistem tidak dapat dihapus |
| GET | `/api/reports/course-portfolios/[id]/pdf` | Sesuai lingkup | Ekspor PDF Portofolio Mata Kuliah: portofolio Dikunci dialihkan (302) ke `/api/documents/[id]` milik PDF yang tersimpan saat penguncian; portofolio Draf, atau Dikunci tanpa PDF tersimpan, dibangkitkan saat diminta |
| GET | `/api/reports/program-portfolios/[id]/attachments/[type]` | Admin, Penjamin Mutu, Kaprodi (lingkup portofolio) | Lampiran XLSX bagian 8 (KF-PPS-14), `type` = `rekap-nilai-cpmk` atau `matriks`: portofolio FINAL yang menyimpan lampirannya dialihkan (302) ke `/api/documents/[id]`; selain itu dibangkitkan saat diminta dengan nama berkas bertanda "(Draf)" (8.4) |
| GET | `/api/reports/program-portfolios/[id]/pdf` | Admin, Penjamin Mutu, Kaprodi (lingkup portofolio) | Ekspor PDF Portofolio Program Studi (KF-LAP-02, 03): portofolio FINAL dialihkan (302) ke `/api/documents/[id]` milik PDF yang tersimpan saat finalisasi; portofolio Draf, atau FINAL tanpa PDF tersimpan, dibangkitkan saat diminta dengan tanda air dan nama berkas bertanda "(Draf)" bila Draf |
| GET | `/api/cron/notifications` | Penjadwal (bukan pengguna): `Authorization: Bearer <CRON_SECRET>` | Pengingat terjadwal KF-PDK-04 (7.14 butir 3) dalam satu transaksi, lalu surel; mengembalikan jumlah notifikasi tenggat dan CQI serta surel terkirim dan gagal. Tanpa `CRON_SECRET` dijawab 503 `TIDAK_AKTIF`; header tidak cocok dijawab 401. Dijadwalkan sekali sehari pukul 00.00 UTC (07.00 WIB) lewat `vercel.json` atau cron server |
| GET | `/api/reports/course-portfolios/[id]/xlsx`, `/api/reports/program-portfolios/[id]/xlsx` | Sesuai lingkup (Portofolio Program Studi: Admin, Penjamin Mutu, Kaprodi) | Ekspor XLSX (KF-LAP-04), satu buku kerja per portofolio yang selalu disusun saat diminta. Portofolio Mata Kuliah: lembar "Nilai CPMK per Mahasiswa" (nilai komponen, nilai CPMK, dan nilai akhir) dan "Rekap CPMK" (per kelas dan gabungan); Draf memakai CPMK aktif, rekap tersimpan, serta T dan S kurikulum, Dikunci memakai salinan beku (8.3). Portofolio Program Studi: lembar "Rekap CPL" (kontributor, skor, total, capaian, status), "Nilai CPMK per Mahasiswa", dan "Matriks CPMK–CPL"; Draf dari data terkini, Final dari rekap CPL beku (8.4) dan salinan lembar lampiran XLSX yang disimpan saat finalisasi (atau data terkini bila tidak tersimpan). Kepala setiap lembar menyebutkan sumber data; nama berkas Draf bertanda "(Draf)" |
| GET | `/api/reports/course-portfolios/[id]/zip`, `/api/reports/program-portfolios/[id]/zip` | Sesuai lingkup (Portofolio Program Studi: Admin, Penjamin Mutu, Kaprodi) | Paket bukti ZIP (KF-LAP-05) yang dialirkan langsung: PDF portofolio di akar (PDF tersimpan bila Dikunci atau Final, selain itu dibangkitkan saat diminta), lalu seluruh catatan `dokumen` milik portofolio itu, unggahan maupun bangkitan, dalam satu folder per nama jenis dokumen; dokumen tingkat kelas diberi awalan kode kelas, nama yang sama diberi nomor " (2)", dan karakter terlarang diganti "-". Paket Portofolio Program Studi tidak memuat berkas milik Portofolio Mata Kuliah. Tersedia juga selama Draf dengan nama "Paket Bukti … (Draf).zip". Objek diambil satu per satu; bila satu objek gagal diambil, arus dihentikan sehingga unduhan gagal, bukan tidak lengkap |

Data untuk halaman (daftar portofolio, isi portofolio, matriks, dasbor, log audit) dibaca langsung oleh Server Components melalui modul layanan, setelah pemeriksaan akses yang sama.

## 11. Keamanan, Penyimpanan Berkas, Log Audit, dan Penyebaran

### 11.1 Keamanan

| Ancaman atau kebutuhan | Rancangan | SRS |
| --- | --- | --- |
| Kebocoran kata sandi | Hash Argon2id; kebijakan minimal 8 karakter berisi huruf dan angka | KNF-05 |
| Tebak kata sandi | Penghitung `gagal_masuk`, kunci 15 menit setelah 5 kegagalan, pembatas laju Better Auth pada titik akhir autentikasi | KF-AUT-02 |
| Penyadapan | HTTPS dengan TLS 1.2+, HSTS dari platform hosting, cookie sesi `Secure`, `HttpOnly`, `SameSite=Lax` | KNF-06 |
| Injeksi SQL | Seluruh akses melalui Prisma; kueri mentah hanya dengan `$queryRaw` bertemplat (parameter terikat), tidak pernah `$queryRawUnsafe` dengan masukan pengguna | KNF-07 |
| XSS | Keluaran di-*escape* oleh React; tidak memakai `dangerouslySetInnerHTML` untuk masukan pengguna; header Content-Security-Policy | KNF-07 |
| CSRF | Pemeriksaan asal bawaan Server Actions; Route Handler yang mengubah data memeriksa header `Origin` dengan `tolakAsalAsing` (`src/server/shared/http.ts`): asal sah adalah `BETTER_AUTH_URL` atau host penerima permintaan, dan permintaan tanpa `Origin` ditolak (HTTP 403, `ASAL_DITOLAK`) | KNF-07 |
| Akses di luar lingkup | `wajibSesi`, `wajibPeran`, `wajibLingkup` pada setiap Server Action dan Route Handler; uji otomatis per peran | KF-AUT-06, KNF-08 |
| Berkas berbahaya | Validasi tipe dari isi berkas (*magic bytes*), batas 20 MB, nama objek acak | KF-PDK-06 |
| Kebocoran rahasia | `.env` tidak di-commit; variabel divalidasi di `src/server/infra/env.ts`; rahasia tidak pernah dicetak ke log | – |

### 11.2 Penyimpanan Berkas

Neon Object Storage diakses dengan `@aws-sdk/client-s3` (`forcePathStyle: true`, endpoint dari `AWS_ENDPOINT_URL_S3`). Kedua bucket bersifat privat.

| Bucket | Isi | Struktur kunci objek |
| --- | --- | --- |
| `document` | Dokumen bukti permanen dan dokumen yang dibangkitkan saat penguncian atau finalisasi | `portofolio-mk/{portofolioMkId}/{kodeJenis}/{uuid}.{ext}` dan `portofolio-prodi/{portofolioProdiId}/{kodeJenis}/{uuid}.{ext}` |
| `temporary` | Berkas impor dan hasil ekspor sesuai permintaan; boleh dihapus setelah 7 hari | `impor/{uuid}.{ext}` dan `ekspor/{uuid}.{ext}` |

1. Nama asli berkas disimpan di `dokumen.nama_berkas`; kunci objek di `dokumen.kunci_penyimpanan`.
2. Unduhan menggunakan presigned URL berumur 5 menit (`@aws-sdk/s3-request-presigner`) yang hanya dibuat setelah pemeriksaan lingkup.
3. Penghapusan objek ditolak bila portofolio pemiliknya berstatus DIKUNCI atau FINAL (KF-PDK-07).

### 11.3 Log Audit

1. Fungsi `catatAudit(tx, …)` di modul `audit` dipanggil oleh setiap modul layanan di dalam transaksi yang sama dengan perubahan data.
2. `data_sebelum` dan `data_sesudah` berisi baris yang berubah dalam bentuk JSON; data kata sandi dan token sesi tidak pernah dicatat.
3. Setiap pemanggilan wajib menyertakan `lingkup` (`fakultasId`, `prodiId`) objek yang diubah, diturunkan di transaksi yang sama dengan `lingkupProdi`, `lingkupKurikulum`, `lingkupMataKuliah`, atau `lingkupKelas` (`src/server/shared/audit.ts`); lingkup program studi selalu membawa fakultasnya. Data lintas fakultas (perguruan tinggi, periode, data referensi, masuk, dosen tanpa homebase) memakai `LINGKUP_UMUM` (keduanya kosong). Fakultas berlingkup fakultasnya; program studi, kurikulum, parameter, mahasiswa, dosen ber-homebase, mata kuliah, kelas, pengampu, peserta, penugasan, Profil Lulusan, CPL, CPMK, dan keterkaitan berlingkup program studinya.
4. Tabel `log_audit` hanya dapat ditambah (bagian 7.15).
5. Log disimpan minimal 5 tahun (KNF-17).
6. Alamat IP (KF-PDK-01): `wajibAktor` mengisi `Aktor.alamatIp` dari header `x-forwarded-for` (atau `x-real-ip`) melalui `alamatIpPermintaan()` di `server/akses/peran.ts`, sehingga setiap pemanggilan `catatAudit` dengan `...aktor` ikut membawanya; MASUK membaca header yang sama dari konteks Better Auth, dan `tandaiDibaca` menerima pelaku beserta alamat IP. `catatAudit` hanya menyimpan alamat IPv4/IPv6 pertama yang valid (`alamatIpValid`). Entri yang dibuat penjadwal (tanpa permintaan pengguna) dan entri sebelum perbaikan ini tidak memiliki alamat IP. Di produksi, `x-forwarded-for` harus diisi ulang oleh platform hosting agar tidak dapat dipalsukan klien.

### 11.4 Penyebaran

| Komponen | Layanan | Keterangan |
| --- | --- | --- |
| Aplikasi Next.js | Vercel (disarankan) atau server Node.js | Variabel lingkungan diatur di panel platform |
| Basis data | Neon PostgreSQL, `aws-ap-southeast-1` | Runtime memakai koneksi pooler (`DATABASE_URL`); Prisma CLI memakai koneksi langsung (`DIRECT_URL`) |
| Penyimpanan berkas | Neon Object Storage | Bucket `document` dan `temporary` |
| Surel | SMTP | Untuk notifikasi dan atur ulang kata sandi |
| Penjadwal | Vercel Cron (`vercel.json`) atau cron server | Memanggil `GET /api/cron/notifications` sekali sehari dengan `CRON_SECRET` |

Lingkungan dipisahkan menjadi pengembangan dan produksi dengan cabang (*branch*) Neon yang berbeda. Migrasi basis data dijalankan dengan `prisma migrate deploy` pada saat rilis. Pencadangan harian dilakukan dengan `pg_dump` terjadwal di samping fitur pemulihan bawaan Neon (KNF-12).

## 12. Keterlacakan Kebutuhan ke Rancangan

| Kelompok kebutuhan SRS | Modul | Tabel utama | Bagian SDD |
| --- | --- | --- | --- |
| KF-AUT-01 s.d. 10 | `auth`, `access` | pengguna, sesi, akun_auth, verifikasi, pengguna_peran, penugasan_kaprodi, penugasan_koordinator, kelas_dosen | 3, 5, 7.16, 9, 11.1 |
| KF-DI-01 s.d. 08 | `master-data`, `imports` | Kelompok organisasi dan akademik, parameter_penilaian, tabel `ref_` | 3, 5, 6 |
| KF-OBE-01 s.d. 10 | `curriculum` | kurikulum, profil_lulusan, cpl, cpl_profil_lulusan, cpmk, cpmk_cpl, cpmk_metode_pembelajaran | 3, 6 |
| KF-PMK-01 s.d. 20 | `course-portfolios`, `grades`, `documents` | portofolio_mk, komponen_penilaian, nilai_komponen, nilai_cpmk_mahasiswa, rekap_cpmk_mk, cqi_mk, kelas | 3, 7, 8.2, 8.3 |
| KF-PPS-01 s.d. 19 | `program-portfolios`, `documents` | portofolio_prodi, rekap_cpl_detail, rekap_cpl, cqi_prodi | 3, 7, 8.4 |
| KF-HIT-01 s.d. 06 | `src/lib/calculations` | nilai_cpmk_mahasiswa, rekap_cpmk_mk, rekap_cpl_detail, rekap_cpl | 8 |
| KF-LAP-01 s.d. 08 | `reports`, `dashboard` | Seluruh tabel portofolio | 3, 10.3 |
| KF-PDK-01 s.d. 07 | `audit`, `notifications`, `documents` | log_audit, notifikasi, catatan_tinjauan, dokumen, ref_jenis_dokumen | 7, 11.2, 11.3 |
| AB-01 s.d. AB-13 | `src/lib/calculations` | – | 8.1 |
| Transisi status (SRS bagian 8) | `course-portfolios`, `program-portfolios`, `audit` | kelas, portofolio_mk, portofolio_prodi, log_audit | 8.3 s.d. 8.5 |
| KNF-01 s.d. 04 | Indeks basis data, kueri rekap | mahasiswa, nilai_cpmk_mahasiswa | 5.8, 7.4, 8.4 |
| KNF-05 s.d. 08 | `auth`, `access` | pengguna, akun_auth | 7.16, 9, 11.1 |
| KNF-09, 10 | `src/lib/calculations` | Tabel `rekap_` | 8 |
| KNF-11, 12 | Penyebaran | – | 11.4 |
| KNF-16 | `src/lib/calculations` | – | 3.1, 8.1 |
| KNF-17 | `audit` | log_audit | 11.3 |