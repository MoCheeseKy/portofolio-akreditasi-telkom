# PRD — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University

Versi 1.0 · 5 Desember 2026 · Penyusun: Muhammad Rizqie Sufiawan

## 1. Informasi Dokumen

Dokumen ini menetapkan apa yang harus dicapai oleh Sistem Informasi Portofolio Capaian Pembelajaran (selanjutnya disebut "Sistem") dan untuk siapa Sistem dibangun. Rincian teknis kebutuhan dituangkan dalam SRS, sedangkan rancangan arsitektur dan basis data dituangkan dalam SDD.

| Atribut | Keterangan |
| --- | --- |
| Nama dokumen | Product Requirements Document (PRD) |
| Versi | 1.0 — draf awal |
| Objek | Sistem Informasi Portofolio Capaian Pembelajaran berbasis OBE |
| Lingkungan penggunaan | Program studi di lingkungan Telkom University Bandung |
| Acuan | Templat Portofolio Mata Kuliah dan templat Portofolio Program Studi (Laporan Capaian CPL) |
| Dokumen lanjutan | Software Requirements Specification (SRS); Software Design Description (SDD) |

### Riwayat Revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| 1.0 | 5 Desember 2026 | Penyusunan draf awal |

## 2. Latar Belakang dan Permasalahan

Akreditasi program studi menuntut bukti terukur bahwa setiap Capaian Pembelajaran Lulusan (CPL) tercapai. Bukti tersebut disusun secara berjenjang: dosen menilai Capaian Pembelajaran Mata Kuliah (CPMK), kemudian program studi merekapitulasi CPMK menjadi capaian CPL untuk setiap angkatan.

Saat ini kedua laporan tersebut disusun menggunakan templat dokumen yang diisi secara manual. Cara ini menimbulkan permasalahan berikut.

1. **Perhitungan tidak seragam.** Setiap dosen dan program studi dapat menggunakan cara hitung yang berbeda, sehingga angka capaian sulit dibandingkan dan rawan salah. Contoh pada templat Portofolio Program Studi memperlihatkan jumlah skor CPL-01 yang tidak sesuai dengan rinciannya.
2. **Data diketik ulang.** Nilai CPMK dari portofolio mata kuliah harus disalin kembali oleh Ketua Program Studi (Kaprodi) ke laporan CPL.
3. **Kelas paralel sulit digabungkan.** Satu mata kuliah dapat diajar oleh beberapa dosen pada kelas yang berbeda, tetapi laporan dibuat per mata kuliah.
4. **Bukti tersebar.** RPS, rubrik, contoh soal, daftar nilai, dan notulen rapat tersimpan di berbagai lokasi sehingga sulit dihimpun saat visitasi.
5. **Siklus perbaikan tidak terpantau.** Rencana perbaikan berkelanjutan (CQI) jarang ditindaklanjuti pada semester berikutnya karena tidak ada catatan yang terhubung antarperiode.

## 3. Tujuan Produk dan Indikator Keberhasilan

Sistem bertujuan menghasilkan Portofolio Mata Kuliah dan Portofolio Program Studi yang dihitung otomatis dari satu sumber data nilai, sehingga siap digunakan sebagai bukti akreditasi.

| No. | Tujuan | Indikator keberhasilan | Target usulan |
| --- | --- | --- | --- |
| T1 | Menyeragamkan perhitungan capaian CPMK dan CPL | Seluruh angka capaian dihasilkan oleh rumus baku Sistem, bukan diketik manual | 100% portofolio |
| T2 | Menghilangkan pengetikan ulang data | Rekapitulasi CPL terisi otomatis dari portofolio mata kuliah yang telah dikunci | 0 kolom angka CPL yang diisi manual |
| T3 | Mempercepat penyusunan laporan program studi | Waktu Kaprodi menyusun Portofolio Program Studi untuk satu angkatan | ≤ 1 hari kerja setelah seluruh portofolio mata kuliah dikunci |
| T4 | Menghimpun bukti akreditasi di satu tempat | Kelengkapan dokumen wajib per portofolio | ≥ 95% portofolio lengkap pada akhir semester |
| T5 | Menutup siklus perbaikan berkelanjutan | Rencana CQI periode sebelumnya yang memiliki status tindak lanjut | 100% rencana CQI |
| T6 | Memantau kepatuhan pengisian | Portofolio mata kuliah yang dikunci sebelum batas waktu program studi | ≥ 90% mata kuliah |

Nilai target di atas merupakan usulan awal dan perlu disepakati bersama program studi serta unit penjaminan mutu.

## 4. Ruang Lingkup

Versi pertama Sistem mencakup pengelolaan kurikulum berbasis OBE, penyusunan kedua jenis portofolio, perhitungan capaian, dan pelaporan. Integrasi otomatis dengan sistem akademik kampus belum termasuk dan digantikan oleh impor berkas.

### Termasuk dalam lingkup

1. Pengelolaan akun, peran, dan penugasan (Admin, Dosen, Koordinator Mata Kuliah, Kaprodi, Penjamin Mutu).
2. Pengelolaan data induk: fakultas, program studi, kurikulum, periode akademik, dosen, mahasiswa, mata kuliah, kelas, dan peserta kelas.
3. Pengelolaan Profil Lulusan, CPL, CPMK, serta keterkaitan CPMK dengan CPL.
4. Portofolio Mata Kuliah: identitas, CPMK, rencana dan realisasi penilaian, analisis capaian, rencana perbaikan (CQI), dan dokumen pendukung.
5. Portofolio Program Studi per angkatan: identitas, daftar CPL, matriks CPMK terhadap CPL, rekapitulasi capaian CPL, analisis, CQI, kesimpulan, dan lampiran.
6. Perhitungan otomatis capaian CPMK dan CPL beserta penyimpanan hasil yang dibekukan saat portofolio dikunci.
7. Dasbor pemantauan, ekspor laporan PDF dan Excel, notifikasi, serta log audit.
8. Impor data nilai, kelas, dan mahasiswa melalui berkas Excel/CSV.

### Tidak termasuk dalam lingkup

1. Integrasi otomatis dua arah dengan sistem akademik kampus (dapat dikembangkan pada tahap berikutnya).
2. Pengisian Laporan Evaluasi Diri (LED) dan Laporan Kinerja Program Studi (LKPS) secara utuh.
3. Akses mahasiswa untuk melihat capaian CPL pribadi.
4. Penyusunan RPS di dalam Sistem; RPS hanya diunggah sebagai dokumen.
5. Aplikasi seluler; Sistem berbasis web dan dapat dibuka melalui peramban di perangkat seluler.

## 5. Pengguna dan Peran

Sistem memiliki lima peran. Koordinator Mata Kuliah dan Kaprodi bukan akun terpisah, melainkan penugasan tambahan yang melekat pada akun dosen. Satu dosen dapat memegang beberapa peran sekaligus, misalnya sebagai dosen pengampu, Koordinator Mata Kuliah, dan Kaprodi; pengguna memilih peran aktif melalui menu pengalih peran.

| Peran | Lingkup | Kebutuhan utama |
| --- | --- | --- |
| Admin | Seluruh Sistem atau satu fakultas | Mengelola data induk, akun, periode akademik, parameter penilaian, serta menetapkan Kaprodi dan Koordinator Mata Kuliah |
| Dosen pengampu | Kelas yang diampu pada satu periode | Menginput nilai mahasiswa per komponen penilaian, mengunggah dokumen kelas, dan menulis catatan analisis kelas |
| Koordinator Mata Kuliah | Satu mata kuliah pada satu periode | Menyusun CPMK, bobot, dan rencana penilaian; memverifikasi nilai seluruh kelas paralel; mengisi analisis dan CQI; mengunci Portofolio Mata Kuliah |
| Kaprodi | Satu program studi selama masa jabatan | Mengelola Profil Lulusan dan CPL, memvalidasi keterkaitan CPMK–CPL, menyusun dan memfinalkan Portofolio Program Studi per angkatan |
| Penjamin Mutu | Fakultas atau program studi, hanya baca | Meninjau portofolio yang telah dikunci atau difinalkan, memberi catatan, dan mengunduh laporan untuk akreditasi |

Ketentuan tambahan:

- Apabila suatu mata kuliah hanya memiliki satu kelas, dosen pengampunya diusulkan sebagai Koordinator Mata Kuliah.
- Pada setiap program studi hanya terdapat satu Kaprodi aktif dalam satu waktu.
- Peran Penjamin Mutu dapat diberikan kepada unit penjaminan mutu internal maupun asesor tamu dengan masa akses terbatas.

## 6. Fitur Utama dan Prioritas

Fitur dikelompokkan ke dalam sembilan modul. Prioritas menggunakan metode MoSCoW: **Wajib** (harus ada pada rilis pertama), **Sebaiknya** (penting, dapat menyusul sesudah rilis pertama), dan **Opsional** (bernilai tambah bila waktu memungkinkan).

| Kode | Modul | Fitur | Prioritas |
| --- | --- | --- | --- |
| F-01 | Autentikasi dan akses | Masuk dengan surel dan kata sandi; pengalih peran; pembatasan akses sesuai lingkup penugasan | Wajib |
| F-02 | Autentikasi dan akses | Masuk menggunakan akun SSO kampus | Opsional |
| F-03 | Data induk | Pengelolaan fakultas, program studi, kurikulum, periode, dosen, mahasiswa, mata kuliah, kelas, dan peserta kelas | Wajib |
| F-04 | Data induk | Impor data dari berkas Excel/CSV | Wajib |
| F-05 | Kurikulum OBE | Pengelolaan Profil Lulusan dan CPL | Wajib |
| F-06 | Kurikulum OBE | Pengelolaan CPMK dan bobotnya per mata kuliah | Wajib |
| F-07 | Kurikulum OBE | Usulan keterkaitan CPMK–CPL oleh Koordinator dan validasi oleh Kaprodi | Wajib |
| F-08 | Portofolio Mata Kuliah | Penyusunan rencana penilaian: komponen, teknik, indikator, dan bobot | Wajib |
| F-09 | Portofolio Mata Kuliah | Input nilai per kelas secara langsung atau melalui impor berkas | Wajib |
| F-10 | Portofolio Mata Kuliah | Analisis capaian CPMK, rencana CQI, dan unggah dokumen pendukung | Wajib |
| F-11 | Portofolio Mata Kuliah | Pengajuan, verifikasi, pengembalian, dan penguncian portofolio | Wajib |
| F-12 | Portofolio Program Studi | Rekapitulasi capaian CPL per angkatan secara otomatis | Wajib |
| F-13 | Portofolio Program Studi | Analisis pemenuhan CPL, rencana CQI, kesimpulan otomatis, dan lampiran | Wajib |
| F-14 | Portofolio Program Studi | Finalisasi portofolio | Wajib |
| F-15 | Perhitungan | Perhitungan otomatis capaian CPMK dan CPL serta pembekuan hasil saat dikunci | Wajib |
| F-16 | Laporan | Ekspor PDF sesuai tata letak templat portofolio | Wajib |
| F-17 | Laporan | Ekspor Excel dan unduhan paket lampiran dalam satu berkas ZIP | Sebaiknya |
| F-18 | Dasbor | Pemantauan kemajuan pengisian portofolio dan capaian CPL | Sebaiknya |
| F-19 | Dasbor | Perbandingan capaian CPL antarangkatan | Opsional |
| F-20 | Perbaikan berkelanjutan | Penautan CQI periode sebelumnya beserta status tindak lanjutnya | Sebaiknya |
| F-21 | Pendukung | Notifikasi tenggat waktu dan status verifikasi | Sebaiknya |
| F-22 | Pendukung | Log audit atas setiap perubahan data | Wajib |
| F-23 | Pendukung | Catatan tinjauan dari Penjamin Mutu | Sebaiknya |

## 7. Cerita Pengguna

Setiap cerita ditulis dengan pola "Sebagai …, saya ingin …, agar …" dan dilengkapi kriteria penerimaan yang dapat diuji.

| Kode | Cerita pengguna | Kriteria penerimaan | Fitur |
| --- | --- | --- | --- |
| US-01 | Sebagai Admin, saya ingin mengimpor data kelas dan peserta kelas dari berkas Excel, agar data semester baru siap tanpa diketik satu per satu. | Baris yang valid tersimpan; baris yang gagal ditampilkan beserta alasannya; impor ulang tidak menimbulkan data ganda. | F-03, F-04 |
| US-02 | Sebagai Admin, saya ingin menetapkan dosen sebagai Kaprodi atau Koordinator Mata Kuliah, agar menu dan hak akses dosen tersebut menyesuaikan. | Penugasan memiliki tanggal mulai; dosen melihat peran baru pada pengalih peran setelah masuk kembali. | F-01 |
| US-03 | Sebagai Kaprodi, saya ingin mengelola Profil Lulusan dan CPL beserta sumber turunannya, agar daftar CPL dapat dirujuk oleh seluruh mata kuliah. | Kode CPL unik per kurikulum; setiap CPL dapat dikaitkan dengan satu atau lebih Profil Lulusan. | F-05 |
| US-04 | Sebagai Koordinator Mata Kuliah, saya ingin menyusun CPMK dan bobotnya, agar rencana penilaian mengacu pada capaian yang jelas. | Sistem menolak penyimpanan bila jumlah bobot CPMK tidak sama dengan 100%. | F-06 |
| US-05 | Sebagai Koordinator Mata Kuliah, saya ingin mengusulkan keterkaitan CPMK dengan CPL, agar CPMK dihitung dalam capaian CPL. | Usulan berstatus "Diusulkan" sampai divalidasi Kaprodi; CPMK tanpa keterkaitan yang disetujui tidak dihitung ke CPL. | F-07 |
| US-06 | Sebagai Kaprodi, saya ingin memvalidasi usulan keterkaitan CPMK–CPL dalam bentuk matriks, agar pemetaan kurikulum terkendali. | Kaprodi dapat menyetujui atau menolak dengan catatan; matriks CPMK terhadap CPL diperbarui otomatis. | F-07 |
| US-07 | Sebagai Dosen, saya ingin menginput nilai mahasiswa per komponen penilaian di kelas saya, agar nilai CPMK terhitung otomatis. | Nilai di luar rentang 0–100 ditolak; nilai CPMK, rata-rata, dan persentase capaian langsung diperbarui. | F-09, F-15 |
| US-08 | Sebagai Dosen, saya ingin mengajukan nilai kelas saya kepada Koordinator, agar nilai dapat diverifikasi. | Pengajuan hanya dapat dilakukan bila seluruh mahasiswa aktif memiliki nilai pada semua komponen. | F-11 |
| US-09 | Sebagai Koordinator Mata Kuliah, saya ingin memverifikasi atau mengembalikan nilai setiap kelas, agar kesalahan dapat diperbaiki sebelum laporan dibekukan. | Pengembalian wajib disertai catatan; dosen menerima notifikasi. | F-11, F-21 |
| US-10 | Sebagai Koordinator Mata Kuliah, saya ingin mengisi analisis, rencana CQI, dan dokumen pendukung lalu mengunci portofolio, agar Portofolio Mata Kuliah siap menjadi bukti akreditasi. | Penguncian ditolak bila analisis atau CQI untuk CPMK yang tidak tercapai belum diisi, atau dokumen wajib belum lengkap. | F-10, F-11 |
| US-11 | Sebagai Kaprodi, saya ingin melihat rekapitulasi capaian CPL untuk satu angkatan tanpa menghitung manual, agar laporan program studi cepat tersusun. | Tabel rekapitulasi terisi dari portofolio mata kuliah yang dikunci; Sistem menampilkan daftar mata kuliah kontributor yang belum dikunci. | F-12, F-15 |
| US-12 | Sebagai Kaprodi, saya ingin mengisi analisis pemenuhan CPL dan rencana CQI lalu memfinalkan portofolio, agar laporan program studi resmi tersimpan. | Baris CQI otomatis disiapkan untuk setiap CPL yang belum tercapai; kalimat kesimpulan terisi otomatis dan dapat disunting. | F-13, F-14 |
| US-13 | Sebagai Penjamin Mutu, saya ingin membaca portofolio dan mengunduh laporan PDF, agar bukti dapat diperiksa saat visitasi. | PDF mengikuti urutan bagian templat; Penjamin Mutu tidak dapat mengubah isi portofolio. | F-16, F-23 |
| US-14 | Sebagai Koordinator Mata Kuliah, saya ingin melihat rencana CQI semester sebelumnya untuk mata kuliah yang sama, agar tindak lanjutnya dapat dilaporkan. | Rencana CQI periode sebelumnya tampil pada portofolio baru beserta kolom status tindak lanjut. | F-20 |

## 8. Kebutuhan Nonfungsional

Kebutuhan berikut berlaku untuk seluruh Sistem. Angka ukuran terperinci beserta cara pengujiannya ditetapkan dalam SRS.

| Aspek | Kebutuhan |
| --- | --- |
| Keamanan | Kata sandi disimpan dalam bentuk hash; seluruh komunikasi menggunakan HTTPS; setiap permintaan diperiksa terhadap peran dan lingkup penugasan pengguna. |
| Integritas data | Portofolio yang telah dikunci atau difinalkan tidak dapat diubah; pembukaan kunci hanya oleh Admin dengan alasan tertulis yang tercatat di log audit. |
| Keterlacakan | Setiap penambahan, perubahan, penghapusan, verifikasi, dan penguncian tercatat lengkap dengan pelaku, waktu, serta nilai sebelum dan sesudah. |
| Kinerja | Halaman umum terbuka dalam waktu kurang dari 3 detik; rekapitulasi CPL satu angkatan selesai dihitung dalam waktu kurang dari 10 detik. |
| Ketersediaan | Sistem dapat diakses minimal 99% waktu selama masa pengisian nilai dan masa akreditasi. |
| Kemudahan penggunaan | Antarmuka berbahasa Indonesia; input nilai dalam bentuk tabel yang mendukung salin-tempel dari Excel; tampilan responsif di peramban komputer dan seluler. |
| Cadangan data | Basis data dicadangkan harian dan disimpan minimal 30 hari; dokumen unggahan disimpan selama masa berlaku akreditasi. |
| Kemudahan pemeliharaan | Parameter penilaian (standar capaian, batas nilai, aturan nilai mengulang) dapat diubah tanpa mengubah kode program. |

## 9. Asumsi, Batasan, dan Ketergantungan

### Asumsi

1. Setiap komponen penilaian (tugas, kuis, UTS, UAS, dan sejenisnya) dikaitkan dengan tepat satu CPMK.
2. Nilai mahasiswa pada setiap komponen dinyatakan dalam skala 0–100.
3. Standar minimal capaian CPMK dan CPL adalah 75%, sesuai contoh pada templat, dan dapat diubah per kurikulum.
4. "Persentase capaian target" pada Portofolio Mata Kuliah dimaknai sebagai persentase mahasiswa yang nilai CPMK-nya mencapai batas nilai yang ditetapkan program studi.
5. Capaian CPL dihitung dengan membandingkan jumlah skor terbobot terhadap jumlah bobot CPMK kontributor, mengikuti pola baris CPL-02 pada templat.
6. Apabila mahasiswa mengulang mata kuliah, nilai yang digunakan adalah nilai pada pengambilan terakhir.

### Batasan

1. Data induk akademik diperoleh melalui impor berkas, bukan integrasi langsung.
2. Portofolio Program Studi hanya dapat difinalkan setelah seluruh Portofolio Mata Kuliah kontributor dikunci, kecuali Kaprodi mencatat alasan pengecualian.
3. Sistem hanya mendukung satu kurikulum aktif per angkatan mahasiswa.

### Ketergantungan

1. Ketersediaan data kelas, dosen pengampu, dan peserta kelas dari bagian akademik setiap awal semester.
2. Kesepakatan program studi mengenai rumus, batas nilai, dan daftar dokumen wajib sebelum Sistem digunakan.
3. Layanan basis data dan penyimpanan berkas (Neon) serta layanan surel untuk notifikasi.

## 10. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Dosen terlambat menginput nilai | Portofolio Program Studi tidak dapat difinalkan tepat waktu | Notifikasi tenggat, dasbor kemajuan untuk Kaprodi, dan impor nilai dari berkas |
| Rumus perhitungan belum disepakati program studi | Hasil capaian dipersoalkan saat akreditasi | Rumus didokumentasikan dalam SRS dan disahkan sebelum pengembangan; parameter dapat diubah tanpa mengubah kode |
| Bobot atau keterkaitan CPMK berubah setelah laporan dibuat | Angka laporan lama ikut berubah | Hasil perhitungan dibekukan saat portofolio dikunci atau difinalkan |
| Format data impor tidak konsisten | Data gagal masuk atau tercatat ganda | Templat impor baku, validasi per baris, dan laporan kesalahan |
| Hak akses terlalu luas | Data nilai diubah oleh pihak yang tidak berwenang | Pembatasan akses berbasis lingkup penugasan dan log audit |
| Kehilangan dokumen unggahan | Bukti akreditasi tidak tersedia saat visitasi | Pencadangan dan pembatasan penghapusan setelah portofolio dikunci |

## 11. Tahapan Rilis

Pengembangan dibagi menjadi tiga tahap berurutan. Setiap tahap dapat diuji coba sebelum tahap berikutnya dimulai; jadwal ditetapkan setelah PRD disetujui.

1. **Tahap 1 — Fondasi.** Autentikasi dan pengalih peran, data induk dan impor berkas, Profil Lulusan, CPL, CPMK, serta keterkaitan CPMK–CPL (F-01, F-03 sampai F-07, F-22).
2. **Tahap 2 — Portofolio Mata Kuliah.** Rencana penilaian, input nilai, perhitungan CPMK, analisis, CQI, dokumen pendukung, alur verifikasi dan penguncian, serta ekspor PDF (F-08 sampai F-11, F-15, F-16).
3. **Tahap 3 — Portofolio Program Studi.** Rekapitulasi CPL per angkatan, analisis, CQI, kesimpulan, lampiran, finalisasi, dasbor, notifikasi, dan fitur berprioritas "Sebaiknya" (F-12 sampai F-14, F-17, F-18, F-20, F-21, F-23).

Fitur berprioritas "Opsional" (F-02 dan F-19) dikerjakan setelah ketiga tahap selesai.

## 12. Pertanyaan Terbuka

Pertanyaan berikut dijawab sementara dengan nilai bawaan pada SRS bagian 2.5 dan perlu dikonfirmasi program studi.

- [ ] Berapa batas nilai mahasiswa dianggap mencapai CPMK: 60, 70, atau mengikuti batas huruf mutu tertentu?
- [ ] Apakah kontribusi CPMK terhadap CPL perlu dibobot dengan SKS mata kuliah?
- [ ] Apakah satu komponen penilaian boleh mengukur lebih dari satu CPMK?
- [ ] Untuk mahasiswa yang mengulang, apakah dipakai nilai terakhir atau nilai terbaik?
- [ ] Dokumen pendukung mana yang wajib dan mana yang opsional?
- [ ] Apakah tersedia API sistem akademik atau SSO kampus yang dapat digunakan?
- [ ] Apa nama resmi Sistem yang akan digunakan?

## 13. Glosarium

| Istilah | Pengertian |
| --- | --- |
| OBE (Outcome-Based Education) | Pendekatan pendidikan yang merancang pembelajaran dan penilaian berdasarkan capaian yang harus dimiliki lulusan |
| Profil Lulusan | Peran yang dapat dijalankan lulusan di masyarakat atau dunia kerja |
| CPL (Capaian Pembelajaran Lulusan) | Kemampuan yang harus dimiliki lulusan program studi, diturunkan dari Profil Lulusan |
| CPMK (Capaian Pembelajaran Mata Kuliah) | Kemampuan yang dibangun oleh satu mata kuliah dan mendukung satu atau lebih CPL |
| Komponen penilaian | Bentuk asesmen dalam mata kuliah, seperti tugas, kuis, UTS, atau UAS, yang mengukur satu CPMK |
| Portofolio Mata Kuliah | Laporan capaian CPMK satu mata kuliah pada satu periode akademik |
| Portofolio Program Studi | Laporan capaian CPL satu program studi untuk satu angkatan |
| CQI (Continuous Quality Improvement) | Rencana perbaikan berkelanjutan atas capaian yang belum memenuhi standar |
| Kelas paralel | Beberapa kelas dari mata kuliah yang sama pada periode yang sama, dapat diampu dosen berbeda |
| Dikunci / difinalkan | Status portofolio yang isinya tidak dapat diubah lagi dan hasil perhitungannya dibekukan |
| Pengalih peran | Menu untuk memilih peran aktif bagi pengguna yang memegang lebih dari satu peran |
| RPS (Rencana Pembelajaran Semester) | Dokumen perencanaan pembelajaran satu mata kuliah selama satu semester |