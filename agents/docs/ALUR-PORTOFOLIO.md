# Alur Lengkap Penyusunan Portofolio OBE (14 Poin: 6 Poin Mata Kuliah + 8 Poin Program Studi)

Dokumen ini menjelaskan bagaimana ke-**14 poin templat portofolio** (6 poin **Portofolio Mata Kuliah** pada gambar biru + 8 poin **Portofolio Program Studi** pada gambar oranye) bekerja secara ujung-ke-ujung (*end-to-end*) di dalam aplikasi, beserta **peran penanggung jawab**, **syarat penguncian/finalisasi**, dan **keterhubungan antarmodul**.

---

## Gambaran Besar Keterhubungan (Level Mata Kuliah → Level Program Studi)

Di aplikasi ini, penyusunan portofolio berjalan secara **bottom-up** (dari kelas & mata kuliah naik ke rekapitulasi program studi), dengan pondasi **Data Induk & Kurikulum** yang disiapkan lebih dulu:

```mermaid
flowchart TD
    subgraph PONDASI["0. Fondasi Awal (Admin & Kaprodi)"]
        A1["Admin: Data Induk<br/>(Prodi, Kurikulum, MK, Dosen, Mahasiswa, Periode)"]
        A2["Admin: Buat Kelas & Penugasan<br/>(Kaprodi & Koordinator MK)<br/>→ Portofolio MK Draf otomatis terbuat"]
        A3["Kaprodi: Profil Lulusan & CPL<br/>+ Parameter Penilaian (S, T, Bobot)"]
        A4["Koordinator MK: Susun CPMK (100%)<br/>& Usulkan Keterkaitan CPMK–CPL"]
        A5["Kaprodi: Validasi Matriks CPMK–CPL<br/>(Status DISETUJUI)"]
        A1 --> A2
        A1 --> A3
        A2 --> A4
        A3 --> A5
        A4 --> A5
    end

    subgraph MK["A. Alur Level Mata Kuliah — 6 Poin (/course-portfolios/[id])"]
        M1["1. Identitas MK & Daftar Kelas"]
        M2["2. CPMK & Metode"]
        M3["3. Rencana & Realisasi Penilaian<br/>(Dosen input/ajukan nilai → Koordinator verifikasi)"]
        M4["4. Analisis Capaian CPMK<br/>(Catatan kelas oleh Dosen + Analisis singkat oleh Koordinator)"]
        M5["5. Tindak Lanjut & CQI MK"]
        M6["6. Dokumen Pendukung (RPS, Rubrik, Soal, dll.)"]
        M7["Koordinator: Kunci Portofolio MK<br/>(Bekukan nilai + Bangkitkan XLSX & PDF)"]
        M1 --> M2 --> M3 --> M4 --> M5 --> M6 --> M7
    end

    subgraph PRODI["B. Alur Level Program Studi — 8 Poin (/program-portfolios/[id])"]
        P0["Kaprodi: Buat Portofolio Prodi<br/>(Kurikulum × Angkatan × Periode Pelaporan)"]
        P1["1. Identitas Program Studi"]
        P2["2. Daftar CPL Prodi"]
        P3["3. Matriks CPMK–CPL (DISETUJUI)"]
        P4["4. Rekapitulasi Capaian CPL Angkatan<br/>(Dihitung dari Portofolio MK DIKUNCI)"]
        P5["5. Analisis Pemenuhan CPL"]
        P6["6. Tindak Lanjut & CQI Prodi"]
        P7["7. Kesimpulan Umum (AB-13)"]
        P8["8. Lampiran (XLSX Rekap & Matriks, RPS, Dokumen Prodi)"]
        P9["Kaprodi: Finalkan Portofolio Prodi<br/>(Bekukan rekap CPL + Bangkitkan XLSX & PDF)"]
        P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9
    end

    PONDASI --> MK
    A5 --> P3
    M7 -- "Nilai CPMK terbekukan & RPS MK Dikunci" --> P4
    M7 -. "Tautan RPS otomatis" .-> P8
```

---

## Prasyarat Sebelum Portofolio Bisa Dikerjakan

Agar seluruh 14 poin terisi mulus, tiga persiapan awal berikut harus selesai:

1. **Admin** mengisi **Data Induk** (`/admin/master-data/*`: Prodi, Periode Aktif, Kurikulum, Mata Kuliah, Dosen, Mahasiswa, Kelas beserta pengampu dan pesertanya) serta menetapkan **Kaprodi** dan **Koordinator MK** di **Penugasan** (`/admin/assignments`).
   - Begitu kelas pertama suatu mata kuliah dibuat pada periode tertentu, sistem **otomatis membuat 1 Portofolio Mata Kuliah** berstatus `Draf`.
2. **Kaprodi** menyusun **Profil Lulusan & CPL** (`/curriculum/cpl`) serta meninjau **Parameter Penilaian** (`/admin/parameters`: standar capaian `S`, batas nilai CPMK `T`, metode bobot CPL, aturan nilai mengulang).
3. **Koordinator MK** menyusun **CPMK** (total bobot wajib 100%) dan mengusulkan keterkaitannya dengan CPL di **CPMK Mata Kuliah** (`/courses/[id]/cpmk`), lalu **Kaprodi** menyetujuinya di **Matriks CPMK–CPL** (`/curriculum/matrix`).

---

## Bagian A — Alur Level Mata Kuliah (6 Poin — Gambar Biru)

Halaman utama: `/course-portfolios/[id]?bagian=<kunci>`

> **Aturan Peran Penting:** Satu dosen dapat berperan sebagai **Dosen Pengampu** sekaligus **Koordinator MK**. Aksi mengisi nilai & catatan kelas wajib memakai peran aktif **Dosen Pengampu**, sedangkan aksi menyusun rencana penilaian, verifikasi nilai, analisis singkat MK, CQI MK, dan mengunci portofolio memakai peran aktif **Koordinator Mata Kuliah**.

### Poin 1 — Identitas Mata Kuliah (`?bagian=identitas`)

- **Cara kerja di aplikasi:**
  - Data identitas (**Nama MK, Kode, Prodi, Fakultas, Kurikulum, Semester & Sifat, SKS, Periode Akademik, dan Koordinator MK**) ditarik otomatis secara *real-time* dari Data Induk selama portofolio berstatus `Draf`.
  - Di bawah identitas terdapat tabel **Kelas dan dosen pengampu** yang menampilkan semua kelas paralel MK tersebut pada periode aktif, jumlah peserta aktif, status verifikasi nilai (`Draf` → `Diajukan` → `Dikembalikan` / `Diverifikasi`), serta tombol pintas ke input nilai.
- **Peran & Alur:**
  1. **Admin** menyiapkan kelas, pengampu, peserta, dan Koordinator MK.
  2. **Dosen Pengampu** mengklik tombol **Nilai** pada kelasnya (`/course-portfolios/[id]/classes/[classId]/grades`).
  3. Setelah Dosen mengajukan nilai kelas (`Diajukan`), **Koordinator MK** memverifikasi atau mengembalikan nilai kelas langsung dari tabel kelas di bagian ini.

### Poin 2 — Capaian Pembelajaran Mata Kuliah / CPMK (`?bagian=cpmk`)

- **Cara kerja di aplikasi:**
  - Bagian ini bersifat **hanya baca** di dalam halaman portofolio karena sumber utamanya dikelola di menu **CPMK Mata Kuliah** (`/courses/[id]/cpmk`).
  - Menampilkan tabel **Kode CPMK, Rumusan, Bobot (%), Keterkaitan CPL, Metode Pembelajaran, dan Metode Asesmen**.
  - **Metode Asesmen** terisi otomatis dari teknik penilaian komponen yang dipilih pada Poin 3.
  - Keterkaitan CPL yang masih berstatus `diusulkan` atau `ditolak` tetap terlihat sebagai catatan status, tetapi **tidak dihitung ke capaian CPL Program Studi** sebelum statusnya `DISETUJUI` oleh Kaprodi.
- **Peran & Alur:**
  - **Koordinator MK** menyusun CPMK & bobot (total tepat 100%) serta mengusulkan keterkaitan CPL di menu `/courses/[id]/cpmk` → **Kaprodi** menyetujui di `/curriculum/matrix` → otomatis tampil di Poin 2.

### Poin 3 — Rencana dan Realisasi Penilaian CPMK (`?bagian=penilaian`)

Bagian ini terdiri atas **dua fase berurutan**: menyusun rencana, lalu mengisi nilai untuk melihat realisasi.

- **Tahap 3A — Menyusun Rencana Penilaian (Koordinator MK):**
  - Selama portofolio `Draf`, periode terbuka, dan belum ada kelas berstatus `Diajukan` atau `Diverifikasi`, **Koordinator MK** menambah/mengatur komponen penilaian (nama komponen unik, CPMK yang diukur, teknik asesmen, bobot %, dan indikator opsional).
  - Sistem memvalidasi bahwa **setiap CPMK aktif minimal memiliki 1 komponen** dan **jumlah bobot komponennya tepat sama dengan bobot CPMK tersebut** (aturan `AB-01`).
  - Setiap perubahan rencana penilaian langsung menghitung ulang capaian CPMK.
- **Tahap 3B — Mengisi Nilai Kelas (Dosen Pengampu) & Verifikasi (Koordinator MK):**
  - **Dosen Pengampu** membuka halaman **Nilai kelas** (`/course-portfolios/[id]/classes/[classId]/grades`) untuk kelas yang diampunya:
    - Bisa mengisi sel nilai langsung, menempel blok angka dari Excel (*copy-paste*), atau mengunduh **Templat XLSX** lalu mengimpor file **XLSX/CSV**.
    - Mahasiswa berstatus `Mundur` otomatis terkunci dan tidak ikut dihitung.
    - Setelah semua komponen terisi untuk seluruh mahasiswa `Aktif`, Dosen menekan **Ajukan kelas** (`Draf`/`Dikembalikan` → `Diajukan`).
  - **Koordinator MK** memeriksa kelengkapan lalu menekan **Verifikasi** (`Diverifikasi`) atau **Kembalikan** (`Dikembalikan`, wajib menulis catatan pengembalian).
- **Tahap 3C — Realisasi Penilaian (Otomatis oleh Sistem):**
  - Sistem langsung menghitung dan menampilkan tabel **Realisasi Penilaian** per kelas paralel maupun **Gabungan seluruh kelas**, memuat:
    - `M`: jumlah mahasiswa aktif yang memiliki nilai CPMK.
    - `R̄`: rata-rata nilai CPMK.
    - `P`: persentase mahasiswa yang meraih nilai CPMK ≥ batas minimal `T` (mis. 60 atau 70 sesuai Parameter Penilaian).

### Poin 4 — Analisis Pencapaian CPMK (`?bagian=analisis`)

- **Cara kerja di aplikasi:**
  - Menampilkan parameter **Batas nilai CPMK (`T`)** dan **Standar minimal capaian (`S`)**, lalu tabel **Capaian CPMK gabungan**.
  - Sistem membandingkan `P` gabungan dengan `S`: jika `P ≥ S` berstatus **`Tercapai`**, jika `P < S` berstatus **`Tidak tercapai`** (atau `Belum ada nilai` jika belum ada nilai tersimpan).
- **Peran & Alur:**
  1. **Dosen Pengampu** mengisi **Catatan analisis kelas** khusus kelas yang diampunya (misalnya kendala pembelajaran di kelas paralel tertentu; sistem menampilkan `P` per kelas di atas kotak sunting sebagai acuan).
  2. **Koordinator MK** mengisi **Analisis singkat mata kuliah** yang merangkum capaian seluruh kelas dan akar masalah CPMK yang belum tercapai. **Wajib diisi sebelum mengunci portofolio apabila ada minimal 1 CPMK yang `Tidak tercapai`.**

### Poin 5 — Tindak Lanjut & CQI (`?bagian=cqi`)

- **Cara kerja di aplikasi:**
  - Jika mata kuliah ini memiliki Portofolio MK `Dikunci` dari periode sebelumnya, bagian atas otomatis menampilkan panel **Tindak Lanjut CQI Periode Sebelumnya**: **Koordinator MK** memperbarui status pelaksanaan (`Direncanakan`, `Berjalan`, `Selesai`, `Dibatalkan`) dan catatan hasil, atau menekan **Lanjutkan** agar rencana yang belum tuntas disalin ke periode berjalan. *(Pembaruan tindak lanjut periode lalu ini tidak menghambat penguncian).*
  - Di bawahnya terdapat **Rencana CQI** periode berjalan (kolom: CPMK terkait / Masalah umum, Masalah, Rencana Perbaikan, Penanggung Jawab, Jadwal Implementasi).
  - Untuk setiap CPMK yang status gabungannya `Tidak tercapai` dan belum memiliki baris CQI, sistem **otomatis menyiapkan draf baris** `"CPMK-x tidak tercapai"` agar Koordinator tinggal melengkapi isian lalu menyimpannya. **Setiap CPMK tidak tercapai wajib memiliki minimal 1 baris CQI sebelum penguncian.**

### Poin 6 — Dokumen Pendukung (`?bagian=dokumen`)

- **Cara kerja di aplikasi:**
  - Menampilkan daftar periksa dokumen tingkat `MATA_KULIAH`, terbagi atas:
    - **Dokumen Wajib:** mis. *Rencana Pembelajaran Semester (RPS)*, *Rubrik penilaian*, *Contoh soal dan tugas*. (Syarat jenis wajib dianggap terpenuhi bila minimal 1 berkas terunggah di tingkat MK atau salah satu kelas).
    - **Dokumen Opsional:** mis. *Notulen rapat mata kuliah*.
    - **Dokumen Bangkitan Sistem** *(tidak bisa diunggah manual)*: *Daftar nilai (XLSX)*, *Rekap nilai CPMK (XLSX)*, dan *Portofolio Mata Kuliah (PDF)*.
- **Peran & Alur Unggah:**
  - **Dosen Pengampu** dapat mengunggah dokumen untuk kelas yang diampunya dan hanya bisa menghapus berkas unggahannya sendiri (selama `Draf` & periode terbuka).
  - **Koordinator MK** dapat mengunggah dokumen baik di **Tingkat mata kuliah** maupun untuk kelas mana pun, serta dapat menghapus unggahan siapa pun selama `Draf` & periode terbuka.

### Tahap Penutup Level MK: Penguncian & Catatan Tinjauan

1. **Penguncian (`Kunci portofolio` oleh Koordinator MK):**
   - Panel di atas tab bagian menghitung syarat **SRS 8** secara otomatis. Tombol **Kunci portofolio** baru aktif jika:
     1. Portofolio memiliki kelas dan **semua kelas berstatus `Diverifikasi`**.
     2. Rencana penilaian sesuai dengan susunan CPMK aktif.
     3. **Analisis singkat** terisi (bila ada CPMK `Tidak tercapai`).
     4. Setiap CPMK `Tidak tercapai` memiliki minimal 1 baris **Rencana CQI**.
     5. Semua **jenis dokumen wajib** memiliki minimal 1 berkas.
   - Saat dikunci, sistem **membekukan** seluruh hasil perhitungan, bobot CPMK, serta parameter `T` & `S`, lalu **otomatis membangkitkan 3 berkas beku** ke Poin 6 (`Daftar nilai XLSX`, `Rekap nilai CPMK XLSX`, dan `Portofolio MK PDF` tanpa tanda air Draf).
2. **Pembukaan Kunci (`Buka kunci` khusus Admin):**
   - Hanya **Admin** (dalam lingkupnya) yang dapat membuka kunci selama periode belum ditutup, dengan alasan tertulis (tercatat di Log Audit).
3. **Catatan Tinjauan (Tab `Catatan Tinjauan`) & Ekspor:**
   - **Koordinator MK, Kaprodi, dan Penjamin Mutu** dapat menulis catatan tinjauan kapan saja (hanya tambah, tidak ikut dicetak ke PDF resmi).
   - Semua peran yang berhak membaca dapat mengunduh **PDF, XLSX, atau Paket Bukti ZIP** melalui menu **Unduh laporan** (selama `Draf`, PDF membawa tanda air `DRAF`).

---

## Bagian B — Alur Level Program Studi (8 Poin — Gambar Oranye)

Halaman utama: `/program-portfolios/[id]?bagian=<kunci>`

**Pembuatan awal:** Di menu **Portofolio Program Studi** (`/program-portfolios`), **Kaprodi** menekan **Buat portofolio** dengan memilih kombinasi **Kurikulum × Angkatan (yang memiliki mahasiswa Aktif/Cuti) × Periode Pelaporan**.

### Poin 1 — Identitas Program Studi (`?bagian=identitas`)

- **Cara kerja di aplikasi:**
  - Mengambil data otomatis dari Data Induk: **Program Studi, Fakultas, Perguruan Tinggi, Ketua Program Studi aktif, Kurikulum, Tahun Penerapan Kurikulum, Angkatan, Jumlah Mahasiswa Angkatan, dan Periode Pelaporan**.
  - Selama portofolio berstatus `Draf`, perubahan pada data induk (mis. nama Kaprodi atau jumlah mahasiswa aktif/cuti angkatan tersebut) ikut diperbarui otomatis saat halaman dibuka.

### Poin 2 — Daftar CPL Program Studi (`?bagian=cpl`)

- **Cara kerja di aplikasi:**
  - Bersifat **hanya baca** di dalam portofolio; bersumber dari menu **Profil Lulusan dan CPL** (`/curriculum/cpl`).
  - Menampilkan semua CPL aktif pada kurikulum tersebut beserta **Kode CPL, Rumusan, Aspek** (*Sikap, Pengetahuan, Keterampilan Umum, Keterampilan Khusus*), dan daftar **Profil Lulusan (`PL-x`)** yang menjadi sumber turunannya.

### Poin 3 — Matriks CPMK terhadap CPL (`?bagian=matriks`)

- **Cara kerja di aplikasi:**
  - Bersifat **hanya baca**; bersumber dari menu **Matriks CPMK–CPL** (`/curriculum/matrix`).
  - Menampilkan tabel silang **CPMK aktif setiap mata kuliah × CPL**, di mana sel matriks hanya menampilkan **porsi (%) keterkaitan yang sudah berstatus `DISETUJUI` Kaprodi**.
  - Menjadi peta kontribusi resmi yang menentukan CPMK mana saja yang menyumbang nilai pada setiap CPL di Poin 4.

### Poin 4 — Rekapitulasi Capaian CPL Berdasarkan CPMK Untuk Satu Angkatan (`?bagian=rekap`)

Ini adalah **mesin agregasi utama** yang menghubungkan seluruh Portofolio Mata Kuliah milik mahasiswa angkatan tersebut ke capaian CPL program studi:

- **Sumber Data & Aturan Penguncian Kontributor:**
  - Selama status `Draf`, sistem mengambil **Portofolio Mata Kuliah yang sudah `DIKUNCI`** hingga periode pelaporan untuk mahasiswa angkatan yang dipilih.
  - Jika masih ada **Portofolio MK kontributor berstatus `Draf`** (memiliki peserta aktif angkatan tersebut pada kurikulum terkait), sistem menampilkannya di tabel **Portofolio Mata Kuliah belum dikunci** sebagai peringatan bahwa nilainya **belum ikut masuk rekapitulasi**.
- **Perhitungan Otomatis (Server):**
  - Menggunakan **Parameter Penilaian** kurikulum (`Standar capaian S`, `Metode pembobotan CPL`: *Bobot* atau *Bobot × SKS*, serta `Aturan nilai mengulang`: *Nilai Terbaik* atau *Nilai Terakhir*).
  - Menampilkan:
    1. **Ringkasan per CPL** (Total Skor, Skor Maksimum, Capaian CPL `%`, dan status `Tercapai` / `Belum tercapai` / `Belum diukur`).
    2. **Rincian Kontributor per CPL** (setiap MK & CPMK penyumbang, `M`, rata-rata CPMK, bobot efektif, serta skor & skor maks).
    3. **Telusur Nilai CPMK (`?bagian=rekap&cpmk=<id>`):** Klik satu baris CPMK untuk menelusuri nilai mahasiswa satu per satu sebagai bukti audit.
- **Saat `Final`:** Rekapitulasi dibekukan ke salinan permanen sehingga tidak berubah walau di periode mendatang ada perubahan kurikulum, parameter, atau pembukaan kunci MK lain.

### Poin 5 — Analisis Pemenuhan CPL (`?bagian=analisis`)

- **Cara kerja di aplikasi:**
  - Mengelompokkan CPL otomatis berdasarkan hasil Poin 4 menjadi 3 tabel:
    1. **CPL yang tercapai** (`% ≥ S`)
    2. **CPL yang belum tercapai** (`% < S`)
    3. **CPL yang belum diukur** (belum ada kontributor atau belum ada nilai mahasiswa angkatan tersebut)
- **Peran & Alur:**
  - **Kaprodi** mengisi dua bagian teks selama `Draf` & periode terbuka:
    - **Penyebab utama ketidaktercapaian:** **wajib diisi** sebelum finalisasi apabila ada minimal 1 CPL yang belum tercapai.
    - **Keterangan tambahan:** opsional untuk catatan konteks evaluasi.

### Poin 6 — Tindak Lanjut & Rencana Perbaikan / CQI (`?bagian=perbaikan`)

- **Cara kerja di aplikasi:**
  - Menyimpan rencana perbaikan tingkat program studi untuk tahun ajaran berikutnya (kolom: **CPL, Masalah Utama, Rencana Tindakan, Penanggung Jawab, Waktu Pelaksanaan, Status, dan Catatan Tindak Lanjut**).
  - Untuk setiap CPL yang belum tercapai di Poin 4, sistem **otomatis menyiapkan draf baris** dengan masalah utama `"Capaian CPL kurang dari S%"` agar mudah dilengkapi Kaprodi. **Setiap CPL belum tercapai wajib memiliki minimal 1 baris rencana perbaikan sebelum finalisasi.**
  - **Keunggulan alur pasca-finalisasi:** Meskipun isi portofolio sudah dikunci setelah `Final`, **Kaprodi tetap dapat memperbarui `Status` (`Direncanakan` → `Berjalan` → `Selesai` / `Dibatalkan`) dan `Catatan tindak lanjut`** pada portofolio itu sendiri untuk memantau realisasi CQI.

### Poin 7 — Kesimpulan Umum (`?bagian=kesimpulan`)

- **Cara kerja di aplikasi:**
  - Sistem otomatis membangkitkan kalimat kesimpulan standar dari Poin 4 mengikuti rumus `AB-13` (hanya menghitung CPL yang sudah diukur, tidak mengikutkan yang `Belum diukur`).
  - Bila kesimpulan tersimpan masih kosong, kalimat bangkitan sistem langsung diisikan sebagai usulan awal di penyunting agar **Kaprodi** dapat meninjau, menyunting bila perlu, lalu menyimpannya. *(Apabila angka rekap berubah setelah kesimpulan disimpan, sistem menampilkan peringatan bahwa teks tersimpan berbeda dari hitungan terbaru).*
  - **Wajib diisi sebelum finalisasi.**

### Poin 8 — Lampiran (`?bagian=lampiran`)

Menghimpun seluruh berkas bukti kelengkapan akreditasi tingkat program studi dalam 3 bagian:

1. **Lampiran Bangkitan Sistem (XLSX):**
   - **Rekap nilai CPMK (mahasiswa × CPMK kontributor):** berisi matriks nilai mahasiswa angkatan tersebut pada seluruh CPMK penyumbang CPL.
   - **Matriks hubungan CPL–CPMK–MK:** berisi pemetaan resmi kurikulum beserta porsi yang disetujui.
   - Selama `Draf`, kedua XLSX dibangkitkan langsung dari data terkini; saat `Final`, keduanya disimpan beku secara permanen.
2. **RPS Mata Kuliah Kontributor (Otomatis):**
   - Sistem otomatis menautkan berkas jenis **RPS** dari **Portofolio MK `Dikunci` terbaru** hingga periode pelaporan untuk setiap MK kontributor CPL *(tidak perlu diunggah ulang oleh Kaprodi)*.
3. **Dokumen Pendukung Program Studi (Unggahan Kaprodi):**
   - Selama `DRAF` & periode terbuka, **Kaprodi** mengunggah berkas tingkat `PROGRAM_STUDI`:
     - **Wajib:** mis. *Notulensi rapat evaluasi CPL*.
     - **Opsional:** mis. *Bukti dokumentasi asesmen*.

### Tahap Penutup Level Prodi: Finalisasi & Catatan Tinjauan

1. **Finalisasi (`Finalkan portofolio` oleh Kaprodi):**
   - Panel syarat finalisasi memastikan 4 hal terpenuhi:
     1. **Penyebab utama** di Poin 5 terisi (bila ada CPL belum tercapai).
     2. Setiap CPL belum tercapai memiliki minimal 1 baris **Rencana perbaikan** di Poin 6.
     3. **Kesimpulan umum** di Poin 7 terisi.
     4. Semua **jenis dokumen wajib Program Studi** di Poin 8 terunggah.
   - **Pengecualian MK belum dikunci (`KF-PPS-18`):** Jika masih ada Portofolio MK kontributor yang berstatus `Draf`, portofolio Prodi **tetap boleh difinalkan** asalkan Kaprodi mengisi **Alasan pengecualian** wajib pada dialog finalisasi (mis. nilai MK terkait tertunda namun asesmen akreditasi sudah berjalan).
   - Saat difinalkan, sistem membekukan rekap CPL + parameter penilaian saat itu, menyimpan beku kedua lampiran XLSX dan **Portofolio Program Studi PDF** ke Poin 8, dan mengunci seluruh isi (kecuali pembaruan status tindak lanjut CQI di Poin 6).
2. **Pembukaan Finalisasi (`Buka finalisasi` khusus Admin):**
   - Hanya **Admin** dalam lingkupnya yang dapat membuka kembali portofolio `Final` selama periode pelaporan belum ditutup, dengan alasan tertulis.
3. **Catatan Tinjauan (Tab `Catatan Tinjauan`) & Ekspor:**
   - **Kaprodi dan Penjamin Mutu** dapat menulis catatan tinjauan pada status apa pun.
   - **Admin, Penjamin Mutu, dan Kaprodi** dapat mengunduh **PDF, XLSX (3 lembar: Rekap CPL, Nilai CPMK per Mahasiswa, Matriks CPMK–CPL), atau Paket Bukti ZIP** melalui menu **Unduh laporan**.

---

## Ringkasan Peta Peran atas Ke-14 Poin

| Level | Bagian | Pengisi / Penanggung Jawab Utama | Syarat Wajib sebelum Kunci / Final |
| --- | --- | --- | --- |
| **MK (1)** | Identitas & Kelas | Admin (data induk), Dosen (input & ajukan nilai), Koordinator (verifikasi kelas) | Semua kelas berstatus **Diverifikasi** |
| **MK (2)** | CPMK | Koordinator (susun CPMK & usul CPL) + Kaprodi (validasi CPL) | Rencana penilaian sesuai CPMK aktif |
| **MK (3)** | Rencana & Realisasi Penilaian | Koordinator (rencana), Dosen (nilai kelas), Sistem (realisasi) | Bobot komponen = bobot CPMK (100%) |
| **MK (4)** | Analisis Pencapaian | Dosen (catatan kelas) + Koordinator (analisis singkat MK) | Analisis singkat terisi jika ada CPMK tak tercapai |
| **MK (5)** | Tindak Lanjut & CQI | Koordinator MK | Minimal 1 baris CQI tiap CPMK tak tercapai |
| **MK (6)** | Dokumen Pendukung | Dosen (kelasnya) & Koordinator (MK/kelas), Sistem (XLSX & PDF saat kunci) | Semua jenis dokumen wajib MK terunggah |
| **Prodi (1)** | Identitas Prodi | Admin (data induk & penugasan Kaprodi) | Otomatis dari data induk |
| **Prodi (2)** | Daftar CPL | Kaprodi (via menu Profil Lulusan & CPL) | Otomatis dari kurikulum |
| **Prodi (3)** | Matriks CPMK–CPL | Koordinator (usul) & Kaprodi (setujui di menu Matriks) | Hanya keterkaitan `DISETUJUI` yang dihitung |
| **Prodi (4)** | Rekap Capaian CPL | Sistem (dari Portofolio MK `DIKUNCI`) | Alasan pengecualian wajib jika ada MK kontributor belum dikunci |
| **Prodi (5)** | Analisis Pemenuhan CPL | Kaprodi | Penyebab utama terisi jika ada CPL tak tercapai |
| **Prodi (6)** | Tindak Lanjut & CQI Prodi | Kaprodi *(status & catatan tetap bisa diperbarui setelah Final)* | Minimal 1 baris perbaikan tiap CPL tak tercapai |
| **Prodi (7)** | Kesimpulan Umum | Sistem (bangkitan `AB-13`) → disunting & disimpan Kaprodi | Kesimpulan wajib terisi |
| **Prodi (8)** | Lampiran | Sistem (2 XLSX + PDF saat final, tautan RPS dari MK Dikunci) + Kaprodi (dokumen prodi) | Semua jenis dokumen wajib Prodi terunggah |
