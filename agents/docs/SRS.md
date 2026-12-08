# SRS — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University

Versi 1.2 · 7 Desember 2026 · Penyusun: Muhammad Rizqie Sufiawan

## 1. Pendahuluan

### 1.1 Tujuan

Dokumen ini merinci kebutuhan perangkat lunak Sistem Informasi Portofolio Capaian Pembelajaran (selanjutnya disebut "Sistem") secara lengkap dan dapat diuji. Dokumen menjadi acuan bagi pengembang dalam membangun Sistem, bagi penguji dalam menyusun kasus uji, dan bagi program studi dalam memeriksa kesesuaian Sistem.

### 1.2 Lingkup

Lingkup Sistem mengikuti PRD versi 1.0 bagian 4. Sistem mengelola kurikulum berbasis OBE, menyusun Portofolio Mata Kuliah dan Portofolio Program Studi, menghitung capaian CPMK dan CPL secara otomatis, serta menghasilkan laporan untuk keperluan akreditasi.

### 1.3 Konvensi Penulisan

- Kata **harus** menyatakan kebutuhan wajib; kata **sebaiknya** menyatakan kebutuhan yang dianjurkan; kata **dapat** menyatakan kebutuhan opsional.
- Setiap kebutuhan memiliki kode unik dengan awalan berikut.

| Awalan | Kelompok |
| --- | --- |
| KF-AUT | Kebutuhan fungsional autentikasi dan akses |
| KF-DI | Kebutuhan fungsional data induk |
| KF-OBE | Kebutuhan fungsional kurikulum OBE |
| KF-PMK | Kebutuhan fungsional Portofolio Mata Kuliah |
| KF-PPS | Kebutuhan fungsional Portofolio Program Studi |
| KF-HIT | Kebutuhan fungsional perhitungan |
| KF-LAP | Kebutuhan fungsional laporan dan dasbor |
| KF-PDK | Kebutuhan fungsional pendukung |
| AB | Aturan bisnis |
| KNF | Kebutuhan nonfungsional |

- Istilah dan singkatan mengikuti Glosarium pada PRD bagian 13.

### 1.4 Referensi

- PRD — Sistem Informasi Portofolio Capaian Pembelajaran Telkom University, versi 1.0.
- Templat Portofolio Mata Kuliah (Contoh Portofolio Mata Kuliah).
- Templat Portofolio Program Studi (Rekapitulasi Capaian CPL Berdasarkan CPMK untuk Satu Angkatan).
- ISO/IEC/IEEE 29148:2018 tentang rekayasa kebutuhan, sebagai acuan struktur dokumen.

## 2. Deskripsi Umum

### 2.1 Perspektif Produk

Sistem merupakan aplikasi web mandiri. Data akademik (kelas, dosen pengampu, mahasiswa, dan peserta kelas) masuk melalui impor berkas dari bagian akademik. Keluaran Sistem berupa Portofolio Mata Kuliah dan Portofolio Program Studi dalam format layar, PDF, dan Excel.

### 2.2 Kelas Pengguna

Kelas pengguna mengikuti PRD bagian 5: Admin, Dosen pengampu, Koordinator Mata Kuliah, Kaprodi, dan Penjamin Mutu. Hak setiap peran dirinci pada kebutuhan KF-AUT.

### 2.3 Lingkungan Operasi

| Komponen | Ketentuan |
| --- | --- |
| Klien | Peramban Chrome, Edge, Firefox, atau Safari dua versi terakhir; layar minimal lebar 360 piksel |
| Server aplikasi | Server Linux di lingkungan unit teknologi informasi kampus |
| Basis data | Sistem basis data relasional (PostgreSQL versi 15 atau lebih baru) |
| Penyimpanan berkas | Penyimpanan objek atau direktori server dengan pencadangan harian |
| Surel | Tidak dipakai sejak v1.2 (sebelumnya SMTP kampus untuk notifikasi) |

### 2.4 Batasan Desain dan Implementasi

- Seluruh antarmuka menggunakan bahasa Indonesia baku.
- Perhitungan capaian harus dilakukan di server, bukan di peramban, agar hasilnya seragam.
- Ukuran setiap berkas unggahan maksimal 20 MB dengan format PDF, DOCX, XLSX, JPG, atau PNG.
- Format impor menggunakan XLSX atau CSV sesuai templat yang disediakan Sistem.

### 2.5 Parameter Penilaian Bawaan

Pertanyaan terbuka pada PRD bagian 12 dijawab sementara dengan nilai bawaan berikut. Seluruh nilai disimpan sebagai parameter per kurikulum sehingga dapat diubah oleh Admin atau Kaprodi tanpa mengubah kode program.

| Parameter | Nilai bawaan | Pilihan lain |
| --- | --- | --- |
| Standar minimal capaian CPMK dan CPL (S) | 75% | 0–100% |
| Batas nilai mahasiswa mencapai CPMK (T) | 60 | 0–100 |
| Pembobotan kontribusi CPMK ke CPL | Bobot CPMK pada mata kuliah | Bobot CPMK × SKS mata kuliah |
| Nilai mahasiswa yang mengulang | Pengambilan terakhir | Nilai terbaik |
| Jumlah CPMK per komponen penilaian | Tepat satu | – |

### 2.6 Asumsi dan Ketergantungan

Asumsi dan ketergantungan mengikuti PRD bagian 9. Apabila parameter pada bagian 2.5 diubah setelah portofolio dikunci, hasil perhitungan portofolio yang telah dikunci tidak berubah.

## 3. Kebutuhan Fungsional: Akses, Data Induk, dan Kurikulum

Prioritas: W = Wajib, S = Sebaiknya, O = Opsional.

### 3.1 Autentikasi dan Akses (KF-AUT)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-AUT-01 | Sistem harus memungkinkan pengguna masuk menggunakan kode dan kata sandi. Dosen memakai kode dosennya; pengguna tanpa kode dosen (misalnya Admin) memakai nama pengguna khusus. Surel tidak dipakai untuk masuk (v1.2, keputusan pemilik produk 7 Desember 2026). | W |
| KF-AUT-02 | Sistem harus mengunci akun sementara selama 15 menit setelah 5 kali gagal masuk berturut-turut. | W |
| KF-AUT-03 | Sistem harus memungkinkan Admin menetapkan kata sandi awal dosen dan mengatur ulang kata sandi dosen yang lupa; seluruh sesi dosen itu diakhiri (v1.2, menggantikan tautan atur ulang lewat surel). | W |
| KF-AUT-04 | Sistem harus menampilkan seluruh peran aktif pengguna pada menu pengalih peran, termasuk lingkupnya (misalnya "Koordinator MK Struktur Data — 2026/2027 Ganjil"). | W |
| KF-AUT-05 | Sistem harus menampilkan menu dan data sesuai peran aktif yang dipilih. | W |
| KF-AUT-06 | Sistem harus menolak setiap permintaan terhadap data di luar lingkup penugasan pengguna, termasuk permintaan yang dikirim langsung tanpa melalui antarmuka. | W |
| KF-AUT-07 | Sistem harus memungkinkan Admin menetapkan dan mengakhiri penugasan Kaprodi per program studi dan Koordinator Mata Kuliah per mata kuliah dan periode. | W |
| KF-AUT-08 | Sistem harus menolak penugasan Kaprodi kedua yang aktif pada program studi yang sama. | W |
| KF-AUT-09 | Sistem dapat menyediakan masuk melalui SSO kampus. | O |
| KF-AUT-10 | Sistem harus mengakhiri sesi setelah 120 menit tanpa aktivitas. | W |
| KF-AUT-11 | Sistem harus memungkinkan pengguna yang sudah masuk mengubah kata sandinya sendiri dengan memasukkan kata sandi saat ini; sesi di perangkat lain diakhiri (v1.2). | W |

### 3.2 Data Induk (KF-DI)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-DI-01 | Sistem harus memungkinkan Admin menambah, melihat, mengubah, dan menonaktifkan data perguruan tinggi, fakultas, program studi, kurikulum, periode akademik, dosen, mahasiswa, mata kuliah, kelas, dosen pengampu, dan peserta kelas. | W |
| KF-DI-02 | Sistem harus menonaktifkan data, bukan menghapusnya, apabila data tersebut telah dirujuk oleh portofolio. | W |
| KF-DI-03 | Sistem harus menyediakan templat impor dan menerima impor XLSX/CSV untuk mahasiswa, mata kuliah, kelas, dosen pengampu, dan peserta kelas. | W |
| KF-DI-04 | Sistem harus memvalidasi setiap baris impor, menyimpan baris yang valid, dan menampilkan baris yang gagal beserta alasannya. | W |
| KF-DI-05 | Sistem harus memperbarui data yang sudah ada berdasarkan kunci alami (NIM, NIP, kode mata kuliah, kode kelas) agar impor ulang tidak menghasilkan data ganda. | W |
| KF-DI-06 | Sistem harus memungkinkan Admin membuka dan menutup periode akademik; data pada periode yang ditutup hanya dapat dibaca. | W |
| KF-DI-07 | Sistem harus memungkinkan Admin mengelola data referensi: metode pembelajaran, teknik asesmen, dan jenis dokumen beserta status wajib atau opsional. | W |
| KF-DI-08 | Sistem harus memungkinkan Admin dan Kaprodi mengubah parameter penilaian kurikulum sesuai bagian 2.5. | W |

### 3.3 Kurikulum OBE (KF-OBE)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-OBE-01 | Sistem harus memungkinkan Kaprodi mengelola Profil Lulusan (kode, nama, deskripsi) per kurikulum. | W |
| KF-OBE-02 | Sistem harus memungkinkan Kaprodi mengelola CPL (kode, rumusan, aspek, urutan) per kurikulum dengan kode yang unik. | W |
| KF-OBE-03 | Sistem harus memungkinkan Kaprodi mengaitkan setiap CPL dengan satu atau lebih Profil Lulusan sebagai sumber turunan. | W |
| KF-OBE-04 | Sistem harus memungkinkan Koordinator Mata Kuliah mengelola CPMK (kode, rumusan, bobot, metode pembelajaran) pada mata kuliah yang dikoordinasikannya. | W |
| KF-OBE-05 | Sistem harus menolak penyimpanan susunan CPMK apabila jumlah bobotnya tidak sama dengan 100%. | W |
| KF-OBE-06 | Sistem harus memungkinkan Koordinator Mata Kuliah mengusulkan keterkaitan setiap CPMK dengan satu atau lebih CPL dari kurikulum yang sama, beserta porsi bobotnya (1–100, bawaan 100) sesuai AB-10. | W |
| KF-OBE-07 | Sistem harus memungkinkan Kaprodi menyetujui atau menolak usulan keterkaitan beserta porsinya; penolakan wajib disertai catatan. | W |
| KF-OBE-08 | Sistem harus menampilkan matriks CPMK terhadap CPL yang berisi mata kuliah, kode CPMK, bobot CPMK, dan CPL terkait, hanya dari keterkaitan yang disetujui. | W |
| KF-OBE-09 | Sistem harus menandai CPL yang belum memiliki CPMK kontributor dan CPMK yang belum memiliki keterkaitan yang disetujui. | W |
| KF-OBE-10 | Sistem harus memastikan perubahan CPMK, bobot, dan keterkaitan tidak mengubah hasil portofolio yang telah dikunci; perubahan hanya berlaku bagi portofolio yang belum dikunci. | W |

## 4. Kebutuhan Fungsional: Portofolio Mata Kuliah (KF-PMK)

Satu Portofolio Mata Kuliah dibuat untuk satu mata kuliah pada satu periode akademik dan mencakup seluruh kelas paralelnya. Bagian portofolio mengikuti templat: (1) Identitas Mata Kuliah, (2) CPMK, (3) Rencana dan Realisasi Penilaian CPMK, (4) Analisis Pencapaian CPMK, (5) Tindak Lanjut dan CQI, (6) Dokumen Pendukung.

| Kode | Kebutuhan | Bagian templat | Prioritas |
| --- | --- | --- | --- |
| KF-PMK-01 | Sistem harus membuat Portofolio Mata Kuliah secara otomatis untuk setiap mata kuliah yang memiliki kelas pada periode aktif. | – | W |
| KF-PMK-02 | Sistem harus mengisi identitas mata kuliah (nama, kode, program studi, semester, SKS, dan dosen pengampu seluruh kelas) dari data induk. | 1 | W |
| KF-PMK-03 | Sistem harus menampilkan daftar CPMK beserta rumusan, keterkaitan CPL, metode pembelajaran, dan metode asesmen; metode asesmen diambil dari komponen penilaian. | 2 | W |
| KF-PMK-04 | Sistem harus memungkinkan Koordinator Mata Kuliah menyusun komponen penilaian berisi nama, CPMK yang diukur, teknik penilaian, indikator penilaian, dan bobot terhadap nilai akhir. | 3 | W |
| KF-PMK-05 | Sistem harus menolak penyimpanan rencana penilaian apabila jumlah bobot komponen pada suatu CPMK tidak sama dengan bobot CPMK tersebut, atau terdapat CPMK tanpa komponen. | 3 | W |
| KF-PMK-06 | Sistem harus menyediakan tabel input nilai berisi baris mahasiswa dan kolom komponen untuk setiap kelas, yang hanya dapat diubah oleh dosen pengampu kelas tersebut. | 3 | W |
| KF-PMK-07 | Sistem harus menerima nilai dalam rentang 0–100 dengan paling banyak dua angka desimal, serta mendukung salin-tempel dari lembar kerja. | 3 | W |
| KF-PMK-08 | Sistem harus menyediakan impor nilai kelas dari berkas XLSX sesuai templat yang dibangkitkan Sistem untuk kelas tersebut. | 3 | W |
| KF-PMK-09 | Sistem harus menampilkan nilai rata-rata mahasiswa dan persentase capaian target untuk setiap CPMK, baik per kelas maupun gabungan seluruh kelas, sesuai AB-03 dan AB-04. | 3 | W |
| KF-PMK-10 | Sistem harus menampilkan standar minimal capaian serta menandai setiap CPMK sebagai tercapai atau tidak tercapai sesuai AB-05. | 4 | W |
| KF-PMK-11 | Sistem harus memungkinkan dosen pengampu menulis catatan analisis untuk kelasnya dan Koordinator Mata Kuliah menulis analisis singkat tingkat mata kuliah. | 4 | W |
| KF-PMK-12 | Sistem harus memungkinkan Koordinator Mata Kuliah mengelola rencana CQI berisi masalah, rencana perbaikan, penanggung jawab, dan jadwal implementasi. | 5 | W |
| KF-PMK-13 | Sistem harus menyiapkan satu baris CQI berisi masalah "CPMK-x tidak tercapai" untuk setiap CPMK yang tidak tercapai. | 5 | W |
| KF-PMK-14 | Sistem sebaiknya menampilkan rencana CQI periode sebelumnya untuk mata kuliah yang sama beserta kolom status tindak lanjut yang dapat diperbarui. | 5 | S |
| KF-PMK-15 | Sistem harus menampilkan daftar periksa dokumen pendukung sesuai jenis dokumen tingkat mata kuliah, beserta status terunggah dan tanda wajib. | 6 | W |
| KF-PMK-16 | Sistem harus membangkitkan dokumen "Daftar nilai mahasiswa" dan "Rekapitulasi nilai per CPMK" secara otomatis dari data nilai. | 6 | W |
| KF-PMK-17 | Sistem harus memungkinkan dosen pengampu mengajukan nilai kelasnya apabila seluruh mahasiswa berstatus aktif telah memiliki nilai pada semua komponen. | – | W |
| KF-PMK-18 | Sistem harus memungkinkan Koordinator Mata Kuliah memverifikasi atau mengembalikan nilai setiap kelas; pengembalian wajib disertai catatan. | – | W |
| KF-PMK-19 | Sistem harus memungkinkan Koordinator Mata Kuliah mengunci portofolio apabila syarat pada bagian 8 terpenuhi, lalu membekukan hasil perhitungan. | – | W |
| KF-PMK-20 | Sistem harus menjadikan portofolio yang dikunci hanya dapat dibaca oleh semua peran. | – | W |

## 5. Kebutuhan Fungsional: Portofolio Program Studi (KF-PPS)

Satu Portofolio Program Studi dibuat untuk satu angkatan mahasiswa pada satu kurikulum dan satu periode pelaporan. Bagian portofolio mengikuti templat: (1) Identitas Program Studi, (2) Daftar CPL, (3) Matriks CPMK terhadap CPL, (4) Rekapitulasi Capaian CPL, (5) Analisis Pemenuhan CPL, (6) Tindak Lanjut dan Rencana Perbaikan, (7) Kesimpulan Umum, (8) Lampiran.

| Kode | Kebutuhan | Bagian templat | Prioritas |
| --- | --- | --- | --- |
| KF-PPS-01 | Sistem harus memungkinkan Kaprodi membuat Portofolio Program Studi dengan memilih kurikulum, angkatan, dan periode pelaporan; kombinasi ketiganya harus unik. | – | W |
| KF-PPS-02 | Sistem harus mengisi identitas program studi (nama program studi, fakultas, perguruan tinggi, nama Kaprodi, dan tahun penerapan kurikulum) dari data induk. | 1 | W |
| KF-PPS-03 | Sistem harus menampilkan daftar CPL kurikulum beserta rumusan dan sumber turunan Profil Lulusan. | 2 | W |
| KF-PPS-04 | Sistem harus menampilkan matriks CPMK terhadap CPL sesuai KF-OBE-08. | 3 | W |
| KF-PPS-05 | Sistem harus menghitung dan menampilkan, untuk setiap CPL, baris setiap CPMK kontributor berisi mata kuliah, rata-rata nilai angkatan, skor terbobot dengan skor maksimum dalam format "skor (maksimum)", serta total dan persentase capaian CPL sesuai AB-08 sampai AB-11. | 4 | W |
| KF-PPS-06 | Sistem harus menghitung rekapitulasi hanya dari Portofolio Mata Kuliah berstatus Dikunci. | 4 | W |
| KF-PPS-07 | Sistem harus menampilkan daftar mata kuliah kontributor yang portofolionya belum dikunci beserta Koordinator Mata Kuliahnya. | 4 | W |
| KF-PPS-08 | Sistem harus memungkinkan Kaprodi menelusuri persentase capaian CPL hingga CPMK, Portofolio Mata Kuliah, dan nilai mahasiswa yang menjadi dasarnya. | 4 | S |
| KF-PPS-09 | Sistem harus menampilkan daftar CPL yang tercapai dan yang belum tercapai sesuai AB-12. | 5 | W |
| KF-PPS-10 | Sistem harus memungkinkan Kaprodi mengisi penyebab utama ketidaktercapaian dan keterangan tambahan. | 5 | W |
| KF-PPS-11 | Sistem harus memungkinkan Kaprodi mengelola rencana perbaikan berisi kode CPL, masalah utama, rencana tindakan, penanggung jawab, dan waktu pelaksanaan. | 6 | W |
| KF-PPS-12 | Sistem harus menyiapkan satu baris rencana perbaikan untuk setiap CPL yang belum tercapai, dengan masalah utama terisi "Capaian CPL kurang dari S%". | 6 | W |
| KF-PPS-13 | Sistem harus membangkitkan kalimat kesimpulan umum sesuai AB-13 yang dapat disunting oleh Kaprodi. | 7 | W |
| KF-PPS-14 | Sistem harus membangkitkan lampiran "Rekap nilai CPMK dari seluruh mata kuliah" dan "Matriks hubungan CPL–CPMK–MK" secara otomatis. | 8 | W |
| KF-PPS-15 | Sistem harus menautkan RPS dari Portofolio Mata Kuliah setiap mata kuliah kontributor ke lampiran. | 8 | W |
| KF-PPS-16 | Sistem harus memungkinkan Kaprodi mengunggah bukti dokumentasi asesmen dan notulensi rapat evaluasi CPL. | 8 | W |
| KF-PPS-17 | Sistem harus memungkinkan Kaprodi memfinalkan portofolio apabila syarat pada bagian 8 terpenuhi, lalu membekukan hasil perhitungan. | – | W |
| KF-PPS-18 | Sistem harus memungkinkan Kaprodi memfinalkan portofolio meskipun terdapat mata kuliah kontributor yang belum dikunci, dengan syarat Kaprodi menuliskan alasan pengecualian. | – | S |
| KF-PPS-19 | Sistem dapat menampilkan perbandingan persentase capaian setiap CPL antarangkatan pada kurikulum yang sama. | – | O |

## 6. Kebutuhan Fungsional: Perhitungan, Laporan, dan Pendukung

### 6.1 Perhitungan (KF-HIT)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-HIT-01 | Sistem harus menghitung ulang nilai CPMK mahasiswa, rata-rata, dan persentase capaian setiap kali nilai, komponen, atau bobot berubah selama portofolio belum dikunci. | W |
| KF-HIT-02 | Sistem harus menghitung seluruh angka capaian di server menggunakan aturan bisnis pada bagian 7. | W |
| KF-HIT-03 | Sistem harus menyimpan salinan hasil perhitungan (nilai CPMK per mahasiswa, rekapitulasi CPMK beserta bobotnya, serta parameter yang berlaku) pada saat Portofolio Mata Kuliah dikunci. | W |
| KF-HIT-04 | Sistem harus menyimpan salinan rekapitulasi CPL per kontributor dan per CPL pada saat Portofolio Program Studi difinalkan. | W |
| KF-HIT-05 | Sistem harus menggunakan salinan hasil perhitungan, bukan data terkini, untuk menampilkan dan mengekspor portofolio yang telah dikunci atau difinalkan. | W |
| KF-HIT-06 | Sistem harus membulatkan nilai yang ditampilkan menjadi dua angka desimal, sedangkan perhitungan antara menggunakan presisi penuh. | W |

### 6.2 Laporan dan Dasbor (KF-LAP)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-LAP-01 | Sistem harus mengekspor Portofolio Mata Kuliah ke PDF dengan urutan bagian 1–6 sesuai templat. | W |
| KF-LAP-02 | Sistem harus mengekspor Portofolio Program Studi ke PDF dengan urutan bagian 1–8 sesuai templat. | W |
| KF-LAP-03 | Sistem harus mencantumkan status portofolio dan tanggal penguncian atau finalisasi pada setiap PDF; portofolio yang belum dikunci diberi tanda air "DRAF". | W |
| KF-LAP-04 | Sistem sebaiknya mengekspor rekapitulasi nilai CPMK, matriks CPMK–CPL, dan rekapitulasi CPL ke XLSX. | S |
| KF-LAP-05 | Sistem sebaiknya menyediakan unduhan satu berkas ZIP berisi PDF portofolio dan seluruh dokumen pendukungnya. | S |
| KF-LAP-06 | Sistem sebaiknya menampilkan dasbor Kaprodi berisi capaian setiap CPL per angkatan, jumlah Portofolio Mata Kuliah per status, dan rencana CQI yang belum selesai. | S |
| KF-LAP-07 | Sistem sebaiknya menampilkan dasbor Dosen dan Koordinator berisi kemajuan input nilai per kelas dan status CPMK. | S |
| KF-LAP-08 | Sistem sebaiknya menampilkan dasbor Admin dan Penjamin Mutu berisi kelengkapan portofolio per program studi. | S |

### 6.3 Pendukung (KF-PDK)

| Kode | Kebutuhan | Prioritas |
| --- | --- | --- |
| KF-PDK-01 | Sistem harus mencatat setiap penambahan, perubahan, penghapusan, pengajuan, verifikasi, pengembalian, penguncian, finalisasi, dan pembukaan kunci ke log audit berisi pelaku, waktu, alamat IP, data sebelum, dan data sesudah. | W |
| KF-PDK-02 | Sistem harus menjadikan log audit hanya dapat ditambah, tidak dapat diubah atau dihapus melalui aplikasi. | W |
| KF-PDK-03 | Sistem harus memungkinkan Admin membuka kunci portofolio dengan alasan tertulis; status kembali menjadi Draf. | W |
| KF-PDK-04 | Sistem sebaiknya mengirim notifikasi di dalam aplikasi (surel tidak dipakai sejak v1.2) untuk: tenggat input nilai (7 hari dan 1 hari sebelumnya), kelas diajukan, kelas dikembalikan, portofolio dikunci, dan CQI jatuh tempo. | S |
| KF-PDK-05 | Sistem sebaiknya memungkinkan Koordinator, Kaprodi, dan Penjamin Mutu menulis catatan tinjauan pada portofolio. | S |
| KF-PDK-06 | Sistem harus menolak unggahan dengan format atau ukuran di luar ketentuan bagian 2.4. | W |
| KF-PDK-07 | Sistem harus mencegah penghapusan dokumen pada portofolio yang telah dikunci atau difinalkan. | W |

## 7. Aturan Bisnis dan Rumus Perhitungan

Seluruh angka capaian dihitung dari nilai mahasiswa pada komponen penilaian (skala 0–100). CPMK diukur melalui komponen penilaian, sedangkan CPL diukur melalui CPMK.

### 7.1 Notasi

| Simbol | Arti |
| --- | --- |
| i | mahasiswa |
| k | komponen penilaian |
| j | CPMK |
| c | CPL |
| n(i,k) | nilai mahasiswa i pada komponen k |
| w(k) | bobot komponen k terhadap nilai akhir mata kuliah (%) |
| b(j) | bobot CPMK j pada mata kuliah (%) |
| K(j) | himpunan komponen yang mengukur CPMK j |
| p(c,j) | porsi bobot CPMK j yang dihitung ke CPL c (%), ditetapkan pada keterkaitan CPMK–CPL |
| e(c,j) | bobot efektif CPMK j pada CPL c (AB-10) |
| M | jumlah mahasiswa berstatus aktif yang memiliki nilai pada mata kuliah |
| T | batas nilai mahasiswa mencapai CPMK (bagian 2.5) |
| S | standar minimal capaian (bagian 2.5) |

### 7.2 Tingkat Mata Kuliah

**AB-01 — Bobot CPMK.** Bobot CPMK sama dengan jumlah bobot komponen yang mengukurnya, dan jumlah bobot seluruh CPMK pada satu mata kuliah sama dengan 100.

$$
b_j = \sum_{k \in K_j} w_k \qquad \sum_j b_j = 100
$$

**AB-02 — Nilai CPMK mahasiswa.**

$$
N_{i,j} = \frac{\sum_{k \in K_j} n_{i,k}\, w_k}{\sum_{k \in K_j} w_k}
$$

**AB-03 — Nilai rata-rata mahasiswa per CPMK.** Dihitung dari seluruh mahasiswa pada semua kelas paralel. Tampilan per kelas menggunakan rumus yang sama dengan M diganti jumlah mahasiswa kelas tersebut.

$$
\bar{R}_j = \frac{1}{M} \sum_{i=1}^{M} N_{i,j}
$$

**AB-04 — Persentase capaian target.** Persentase mahasiswa yang nilai CPMK-nya sama dengan atau lebih dari T.

$$
P_j = \frac{\left|\{\, i : N_{i,j} \ge T \,\}\right|}{M} \times 100\%
$$

**AB-05 — Status CPMK.** CPMK berstatus tercapai apabila P(j) ≥ S; selain itu berstatus tidak tercapai.

**AB-06 — Nilai akhir mata kuliah.** Digunakan sebagai pemeriksaan silang terhadap nilai pada sistem akademik dan tidak dipakai dalam perhitungan CPL.

$$
NA_i = \frac{\sum_j N_{i,j}\, b_j}{100}
$$

**AB-07 — Mahasiswa yang dihitung.** Mahasiswa berstatus mundur pada kelas tidak dihitung dalam M maupun rekapitulasi CPL.

### 7.3 Tingkat Program Studi per Angkatan

**AB-08 — Data yang digunakan.** Kontributor CPL c adalah setiap CPMK j yang keterkaitannya dengan c telah disetujui. Data yang dihitung adalah nilai CPMK mahasiswa angkatan A pada kurikulum yang sama, hanya dari Portofolio Mata Kuliah berstatus Dikunci, menggunakan bobot salinan pada saat penguncian. Jika mahasiswa mengambil mata kuliah lebih dari sekali, digunakan nilai sesuai parameter "nilai mahasiswa yang mengulang".

**AB-09 — Rata-rata CPMK angkatan.** I(A) adalah himpunan mahasiswa angkatan A yang memiliki nilai CPMK j.

$$
\bar{R}^{A}_{j} = \frac{1}{|I_A|} \sum_{i \in I_A} N_{i,j}
$$

**AB-10 — Skor terbobot dan skor maksimum.** Bobot efektif e(c,j) adalah bobot CPMK j yang dihitung ke CPL c. Nilainya sama dengan b(j), atau b(j) × SKS mata kuliah apabila parameter pembobotan SKS dipilih, dikalikan porsi p(c,j). Porsi bernilai bawaan 100 dan dipakai apabila satu CPMK berkontribusi ke beberapa CPL. Porsi berada pada rentang 1–100, diisi oleh Koordinator Mata Kuliah saat mengusulkan keterkaitan, dan divalidasi oleh Kaprodi bersama keterkaitannya (KF-OBE-06, KF-OBE-07). Jumlah porsi satu CPMK pada beberapa CPL tidak dibatasi.

$$
e_{c,j} = b_j \times \frac{p_{c,j}}{100} \qquad \text{atau, dengan pembobotan SKS,} \qquad e_{c,j} = b_j \times SKS \times \frac{p_{c,j}}{100}
$$

$$
Skor_{c,j} = \bar{R}^{A}_{j} \times \frac{e_{c,j}}{100} \qquad Maks_{c,j} = e_{c,j}
$$

**AB-11 — Capaian CPL.**

$$
CPL_c = \frac{\sum_{j} Skor_{c,j}}{\sum_{j} Maks_{c,j}} \times 100\%
$$

**AB-12 — Status CPL.** CPL berstatus tercapai apabila CPL(c) ≥ S; selain itu berstatus belum tercapai. CPL tanpa kontributor yang memiliki data berstatus "belum diukur".

**AB-13 — Kesimpulan umum.** Sistem membangkitkan kalimat: "Secara umum, dari [jumlah CPL diukur] CPL yang diukur, sebanyak [jumlah CPL tercapai] CPL telah tercapai dengan persentase capaian minimal [S]%. [Jumlah CPL belum tercapai] CPL belum tercapai dan akan ditindaklanjuti pada tahun ajaran berikutnya melalui rencana perbaikan."

### 7.4 Contoh Verifikasi

Contoh berikut menggunakan baris CPL-02 untuk mata kuliah Sistem Informasi Manajemen pada templat, dengan S = 75%, pembobotan tanpa SKS, dan porsi setiap keterkaitan 100. Hasil ini menjadi salah satu kasus uji perhitungan.

| CPMK | Bobot e(c,j) | Rata-rata angkatan | Skor terbobot | Tampilan |
| --- | --- | --- | --- | --- |
| CPMK-021 | 40 | 87,50 | 35,00 | 35 (40) |
| CPMK-023 | 30 | 66,67 | 20,00 | 20 (30) |
| CPMK-024 | 30 | 50,00 | 15,00 | 15 (30) |
| Jumlah | 100 | – | 70,00 | 70 (100) → 70%, belum tercapai |

## 8. Status Portofolio dan Syarat Transisi

Sistem mengelola tiga jenis status yang saling bergantung. Portofolio Mata Kuliah baru dapat dikunci setelah nilai semua kelasnya diverifikasi, dan hanya Portofolio Mata Kuliah yang dikunci yang dipakai dalam rekapitulasi CPL.

![Diagram status nilai kelas, Portofolio Mata Kuliah, dan Portofolio Program Studi](../img/srs-status-portofolio.png)

Garis putus-putus menunjukkan ketergantungan antarstatus; garis utuh menunjukkan perpindahan status.

| Objek | Dari | Ke | Pelaku | Syarat |
| --- | --- | --- | --- | --- |
| Nilai kelas | Draf | Diajukan | Dosen pengampu | Semua mahasiswa aktif memiliki nilai pada semua komponen |
| Nilai kelas | Diajukan | Diverifikasi | Koordinator Mata Kuliah | – |
| Nilai kelas | Diajukan | Dikembalikan | Koordinator Mata Kuliah | Catatan pengembalian diisi |
| Nilai kelas | Dikembalikan | Diajukan | Dosen pengampu | Sama dengan syarat Draf → Diajukan |
| Portofolio Mata Kuliah | Draf | Dikunci | Koordinator Mata Kuliah | Semua kelas berstatus Diverifikasi; analisis singkat terisi bila ada CPMK tidak tercapai; minimal satu baris CQI untuk setiap CPMK tidak tercapai; semua dokumen wajib terunggah |
| Portofolio Mata Kuliah | Dikunci | Draf | Admin | Alasan pembukaan kunci diisi; seluruh kelas kembali ke status Diajukan |
| Portofolio Program Studi | Draf | Final | Kaprodi | Semua Portofolio Mata Kuliah kontributor berstatus Dikunci atau alasan pengecualian diisi (KF-PPS-18); penyebab utama terisi bila ada CPL belum tercapai; minimal satu rencana perbaikan untuk setiap CPL belum tercapai; kesimpulan terisi |
| Portofolio Program Studi | Final | Draf | Admin | Alasan pembukaan kunci diisi |

Setiap perpindahan status dicatat ke log audit sesuai KF-PDK-01. Selama periode akademik ditutup, tidak ada perpindahan status yang diizinkan.

## 9. Kebutuhan Antarmuka Eksternal

### 9.1 Antarmuka Pengguna

Sistem harus menyediakan layar berikut. Setiap layar hanya ditampilkan kepada peran yang tercantum.

| Kode | Layar | Peran | Isi utama |
| --- | --- | --- | --- |
| UI-01 | Masuk | Semua | Formulir kode dan kata sandi; petunjuk menghubungi Admin bila lupa kata sandi |
| UI-02 | Beranda dan dasbor | Semua | Ringkasan sesuai peran aktif, pengalih peran, notifikasi |
| UI-03 | Data induk | Admin | Daftar, formulir, dan impor untuk setiap jenis data induk |
| UI-04 | Penugasan | Admin | Penetapan Kaprodi dan Koordinator Mata Kuliah |
| UI-05 | Parameter penilaian | Admin, Kaprodi | Nilai S, T, metode pembobotan, aturan nilai mengulang |
| UI-06 | Profil Lulusan dan CPL | Kaprodi | Daftar dan formulir Profil Lulusan, CPL, serta sumber turunannya |
| UI-07 | CPMK mata kuliah | Koordinator Mata Kuliah | Daftar CPMK, bobot, metode pembelajaran, usulan keterkaitan CPL |
| UI-08 | Matriks CPMK–CPL | Kaprodi | Matriks keterkaitan, persetujuan atau penolakan usulan |
| UI-09 | Portofolio Mata Kuliah | Dosen, Koordinator, Kaprodi, Penjamin Mutu | Enam bagian portofolio dalam bentuk tab, status, tombol aksi sesuai peran |
| UI-10 | Input nilai kelas | Dosen pengampu | Tabel mahasiswa × komponen, impor, tombol ajukan |
| UI-11 | Verifikasi kelas | Koordinator Mata Kuliah | Daftar kelas beserta status, tombol verifikasi dan kembalikan |
| UI-12 | Portofolio Program Studi | Kaprodi, Penjamin Mutu | Delapan bagian portofolio dalam bentuk tab, daftar mata kuliah belum dikunci, tombol finalkan |
| UI-13 | Log audit | Admin, Penjamin Mutu, Kaprodi | Daftar aktivitas dengan penyaring pelaku, tanggal, dan objek |

Ketentuan umum antarmuka:

- Setiap pesan kesalahan harus menyebutkan penyebab dan cara memperbaikinya, misalnya "Jumlah bobot CPMK 90%. Jumlah bobot harus 100%."
- Tombol aksi yang syaratnya belum terpenuhi harus dinonaktifkan dan menampilkan daftar syarat yang belum terpenuhi.
- Angka capaian di bawah S harus diberi penanda warna dan teks "tidak tercapai" agar tidak bergantung pada warna saja.

### 9.2 Format Impor

Sistem harus menyediakan templat XLSX untuk setiap jenis impor. Baris pertama berisi nama kolom berikut.

| Jenis impor | Kolom wajib | Kunci pencocokan |
| --- | --- | --- |
| Mahasiswa | nim, nama, kode_prodi, kode_kurikulum, angkatan | nim |
| Mata kuliah | kode_kurikulum, kode_mk, nama_mk, sks, semester | kode_kurikulum + kode_mk |
| Kelas | kode_mk, tahun_ajaran, semester, kode_kelas | kode_mk + periode + kode_kelas |
| Dosen pengampu | kode_mk, tahun_ajaran, semester, kode_kelas, nip, peran | kelas + nip |
| Peserta kelas | kode_mk, tahun_ajaran, semester, kode_kelas, nim | kelas + nim |
| Nilai kelas | nim, nama, lalu satu kolom per komponen penilaian (dibangkitkan Sistem) | nim |

### 9.3 Format Ekspor

| Keluaran | Format | Isi |
| --- | --- | --- |
| Portofolio Mata Kuliah | PDF A4 | Bagian 1–6, status, tanggal penguncian |
| Portofolio Program Studi | PDF A4 | Bagian 1–8, status, tanggal finalisasi |
| Rekapitulasi data | XLSX | Nilai CPMK per mahasiswa, rekapitulasi CPMK, matriks CPMK–CPL, rekapitulasi CPL |
| Paket bukti | ZIP | PDF portofolio dan seluruh dokumen pendukung |

### 9.4 Antarmuka Perangkat Lunak dan Komunikasi

- Surel notifikasi melalui SMTP kampus tidak dipakai sejak v1.2 karena akun tidak memiliki surel.
- Sistem harus menyimpan dokumen unggahan pada penyimpanan berkas terpisah dari basis data dan hanya menyajikannya kepada pengguna yang berhak.
- Sistem dapat terhubung dengan penyedia SSO kampus melalui protokol OAuth 2.0 atau SAML apabila tersedia.

## 10. Kebutuhan Nonfungsional

Setiap kebutuhan nonfungsional memiliki ukuran dan cara uji agar dapat diverifikasi.

| Kode | Aspek | Kebutuhan | Cara uji |
| --- | --- | --- | --- |
| KNF-01 | Kinerja | Halaman daftar dan formulir terbuka dalam waktu ≤ 3 detik pada persentil ke-95 dengan 100 pengguna bersamaan. | Uji beban dengan 100 pengguna virtual selama 10 menit |
| KNF-02 | Kinerja | Penyimpanan nilai satu kelas berisi 60 mahasiswa × 10 komponen beserta perhitungan ulang selesai dalam ≤ 2 detik. | Uji fungsional dengan data contoh berukuran tersebut |
| KNF-03 | Kinerja | Rekapitulasi CPL satu angkatan (500 mahasiswa, 60 mata kuliah) selesai dalam ≤ 10 detik. | Uji dengan data sintetis berukuran tersebut |
| KNF-04 | Kinerja | Ekspor PDF satu portofolio selesai dalam ≤ 15 detik. | Pengukuran waktu ekspor pada 10 portofolio |
| KNF-05 | Keamanan | Kata sandi disimpan menggunakan bcrypt atau Argon2; kata sandi minimal 8 karakter berisi huruf dan angka. | Pemeriksaan basis data dan uji formulir |
| KNF-06 | Keamanan | Seluruh lalu lintas menggunakan HTTPS (TLS 1.2 atau lebih baru). | Pemindaian konfigurasi server |
| KNF-07 | Keamanan | Sistem terlindung dari kerentanan OWASP Top 10, termasuk injeksi SQL, XSS, dan CSRF. | Pemindaian keamanan otomatis dan uji penetrasi sebelum rilis |
| KNF-08 | Keamanan | Setiap titik akhir API memeriksa peran dan lingkup penugasan (KF-AUT-06). | Uji otorisasi: setiap peran mencoba mengakses data di luar lingkupnya dan harus ditolak |
| KNF-09 | Integritas | Hasil perhitungan Sistem sama dengan perhitungan manual hingga dua angka desimal. | Kasus uji AB-01 sampai AB-13, termasuk contoh bagian 7.4 |
| KNF-10 | Integritas | Portofolio yang dikunci atau difinalkan tidak berubah meskipun data induk, CPMK, atau parameter diubah. | Mengubah bobot CPMK lalu membandingkan PDF sebelum dan sesudah |
| KNF-11 | Ketersediaan | Ketersediaan ≥ 99% per bulan, di luar pemeliharaan terjadwal yang diumumkan 3 hari sebelumnya. | Pemantauan waktu aktif |
| KNF-12 | Pemulihan | Basis data dicadangkan setiap hari dan disimpan 30 hari; pemulihan selesai ≤ 4 jam dengan kehilangan data ≤ 24 jam. | Uji pemulihan dari cadangan setiap semester |
| KNF-13 | Kemudahan penggunaan | Dosen baru dapat menginput dan mengajukan nilai satu kelas tanpa pelatihan dalam ≤ 15 menit. | Uji kegunaan dengan 5 dosen |
| KNF-14 | Kemudahan penggunaan | Seluruh teks antarmuka menggunakan bahasa Indonesia baku. | Tinjauan teks antarmuka |
| KNF-15 | Kompatibilitas | Tampilan berfungsi pada lebar layar 360–1920 piksel di peramban pada bagian 2.3. | Uji lintas peramban dan ukuran layar |
| KNF-16 | Pemeliharaan | Aturan bisnis perhitungan berada dalam satu modul tersendiri dengan cakupan uji unit ≥ 90%. | Laporan cakupan uji |
| KNF-17 | Keterlacakan | Log audit disimpan minimal 5 tahun. | Pemeriksaan kebijakan retensi |

## 11. Matriks Keterlacakan

Setiap fitur PRD (bagian 6) dan cerita pengguna (bagian 7) dipetakan ke kebutuhan fungsional dalam dokumen ini. Tidak ada fitur PRD yang tidak memiliki kebutuhan turunan.

| Fitur PRD | Cerita pengguna | Kebutuhan SRS |
| --- | --- | --- |
| F-01 Autentikasi dan pengalih peran | US-02 | KF-AUT-01 s.d. KF-AUT-08, KF-AUT-10, KF-AUT-11 |
| F-02 SSO kampus | – | KF-AUT-09 |
| F-03 Data induk | US-01 | KF-DI-01, KF-DI-02, KF-DI-05 s.d. KF-DI-08 |
| F-04 Impor berkas | US-01 | KF-DI-03 s.d. KF-DI-05 |
| F-05 Profil Lulusan dan CPL | US-03 | KF-OBE-01 s.d. KF-OBE-03 |
| F-06 CPMK dan bobot | US-04 | KF-OBE-04, KF-OBE-05, KF-OBE-10 |
| F-07 Keterkaitan CPMK–CPL | US-05, US-06 | KF-OBE-06 s.d. KF-OBE-09 |
| F-08 Rencana penilaian | US-04 | KF-PMK-03 s.d. KF-PMK-05 |
| F-09 Input nilai | US-07 | KF-PMK-06 s.d. KF-PMK-08 |
| F-10 Analisis, CQI, dan dokumen | US-10 | KF-PMK-09 s.d. KF-PMK-13, KF-PMK-15, KF-PMK-16, KF-PDK-06, KF-PDK-07 |
| F-11 Pengajuan, verifikasi, penguncian | US-08, US-09, US-10 | KF-PMK-01, KF-PMK-02, KF-PMK-17 s.d. KF-PMK-20 |
| F-12 Rekapitulasi CPL | US-11 | KF-PPS-01 s.d. KF-PPS-08 |
| F-13 Analisis, CQI, kesimpulan, lampiran | US-12 | KF-PPS-09 s.d. KF-PPS-16 |
| F-14 Finalisasi | US-12 | KF-PPS-17, KF-PPS-18 |
| F-15 Perhitungan dan pembekuan | US-07, US-11 | KF-HIT-01 s.d. KF-HIT-06 |
| F-16 Ekspor PDF | US-13 | KF-LAP-01 s.d. KF-LAP-03 |
| F-17 Ekspor XLSX dan ZIP | – | KF-LAP-04, KF-LAP-05 |
| F-18 Dasbor | – | KF-LAP-06 s.d. KF-LAP-08 |
| F-19 Perbandingan antarangkatan | – | KF-PPS-19 |
| F-20 CQI periode sebelumnya | US-14 | KF-PMK-14 |
| F-21 Notifikasi | US-09 | KF-PDK-04 |
| F-22 Log audit | – | KF-PDK-01 s.d. KF-PDK-03 |
| F-23 Catatan tinjauan | US-13 | KF-PDK-05 |
