# AGENTS.md — Sistem Informasi Portofolio Capaian Pembelajaran

Aplikasi web untuk menyusun **Portofolio Mata Kuliah** (capaian CPMK, diisi Dosen dan Koordinator MK) dan **Portofolio Program Studi** (capaian CPL per angkatan, diisi Kaprodi) sebagai bukti akreditasi di Telkom University Bandung.

## 1. Dokumen acuan

Baca dokumen yang relevan sebelum mengerjakan fitur. Jangan menebak aturan yang sudah tertulis di sana.

| Dokumen | Isi | Kapan dibaca |
| --- | --- | --- |
| `agents/docs/PRD.md` | Tujuan, peran, fitur F-01 s.d. F-23, cerita pengguna, tahapan rilis | Saat memulai tahap baru |
| `agents/docs/SRS.md` | Kebutuhan KF-*, aturan bisnis AB-01 s.d. AB-13 (bagian 7), status dan syarat transisi (bagian 8), layar UI-*, KNF-* | Setiap mengerjakan fitur |
| `agents/docs/SDD.md` | Teknologi, modul, kamus data 42 tabel (bagian 4–7), algoritma perhitungan (bagian 8), otorisasi (bagian 9), Server Action dan Route Handler (bagian 10) | Setiap menyentuh database, rumus, hak akses, atau struktur kode |

Urutan prioritas bila bertentangan: **AGENTS.md > SRS > SDD > PRD**. Bila menemukan pertentangan, sebutkan dan tanyakan sebelum melanjutkan.

## 2. Teknologi

| Lapisan | Pilihan |
| --- | --- |
| Framework | Next.js App Router, TypeScript strict |
| Database | Neon PostgreSQL (`aws-ap-southeast-1`) |
| ORM | Prisma + `@prisma/adapter-neon`. Ikuti versi di `package.json`; pada Prisma 7+ URL koneksi berada di `prisma.config.ts`, bukan di `schema.prisma` |
| Penyimpanan berkas | Neon Object Storage via `@aws-sdk/client-s3`, `forcePathStyle: true`, bucket privat `document` dan `temporary` |
| Autentikasi | Better Auth (library) + adapter Prisma, pendaftaran mandiri dimatikan, hash Argon2id (`@node-rs/argon2`) |
| Validasi | Zod |
| Angka desimal | `decimal.js` — jangan memakai `number` untuk nilai, bobot, atau persentase |
| UI | Tailwind CSS, shadcn/ui, TanStack Table |
| PDF | `@react-pdf/renderer` |
| Excel | `exceljs` |
| Tes | Vitest |

Jangan menambah Redis, antrean, ORM lain, atau layanan pihak ketiga tanpa persetujuan.

## 3. Variabel lingkungan

`.env` tidak boleh di-commit. Jangan pernah membaca isi `.env` ke dalam balasan, mencetaknya ke terminal, atau menuliskannya ke log.

| Variabel | Kegunaan |
| --- | --- |
| `DATABASE_URL` | Koneksi pooler Neon; dipakai runtime lewat `PrismaNeon` |
| `DIRECT_URL` | Koneksi langsung Neon; dipakai Prisma CLI di `prisma.config.ts` |
| `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Neon Object Storage |
| `DOCUMENT_BUCKET_NAME`, `TEMPORARY_BUCKET_NAME` | Nama bucket (`document`, `temporary`) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Better Auth |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Surel (boleh kosong sampai fitur notifikasi dikerjakan) |

Semua variabel divalidasi di `src/server/infra/env.ts` dengan Zod. Bila menambah variabel baru, tambahkan juga ke `.env.example` tanpa nilai rahasia.

## 4. Struktur folder

```
agents/docs/                 # PRD.md, SRS.md, SDD.md
prisma/
  schema.prisma
  migrations/
  seed.ts
  lecturer-data.ts
  demo-scenario.ts
prisma.config.ts
public/
  images/                    # auth-banner.svg, telkom-logo.png
src/
  app/                       # thin route entrypoints, layouts, actions, API handlers
    (auth)/login/
    (main)/home/
    (main)/account/password/
    (main)/admin/...         # master-data/, parameters/, assignments/
    (main)/curriculum/...    # cpl/, matrix/
    (main)/courses/[id]/cpmk/
    (main)/course-portfolios/[id]/...
    (main)/program-portfolios/[id]/
    (main)/audit/
    api/                     # Route Handler sesuai SDD 10.3
  components/
    ui/                      # primitif shadcn/ui
    _layouts/                # AuthLayout/, MainLayout/
    _shared/                 # komponen reusable lintas halaman (PascalCase/)
    _views/                  # komponen tampilan per fitur/halaman
  server/                    # modul layanan server-only sesuai SDD 3.1 (berlapis & bebas siklus)
    infra/                   # env.ts, db.ts, s3.ts, email.ts
    shared/                  # errors.ts, audit.ts, http.ts, portfolio-guards.ts
    security/                # auth/ (auth.ts, credentials/, login/), access/
    modules/                 # master-data/, curriculum/, portfolios/, imports/, notifications/, audit/, dashboard/
    reports/                 # pdf/, xlsx/, zip/, freeze/
    workflows/               # course-portfolio-lock.ts, program-portfolio-finalize.ts
  lib/                       # 100% client-safe & isomorfik
    calculations/            # AB-01 s.d. AB-13, fungsi murni
    constants/               # label, lencana, definisi peran & audit
    format/                  # pemformat tanggal & periode
    imports/                 # pembantu impor XLSX/CSV
    types/                   # kontrak DTO lintas server–klien (`[feat].interface.ts`)
    validation/              # skema & helper validasi Zod/berkas/sandi
    action-result.ts         # tipe HasilAksi, berhasil(), gagal()
    utils.ts                 # cn() untuk shadcn/ui
test/                        # unit test terpusat (mirror struktur src/)
```

## 5. Aturan basis data

- Skema mengikuti kamus data SDD bagian 4–7 secara persis: nama tabel, kolom, tipe, constraint, dan enum.
- Model Prisma PascalCase dengan `@@map("nama_tabel")`; field camelCase dengan `@map("nama_kolom")`. Contoh: model `PeriodeAkademik`, field `tanggalMulai @map("tanggal_mulai")`.
- Constraint yang tidak bisa dinyatakan di Prisma (CHECK pada `dokumen`, `catatan_tinjauan`, dan `cpmk_cpl.porsi`, pemicu kurikulum `cpmk_cpl`, larangan UPDATE/DELETE pada `log_audit`) ditulis sebagai SQL manual di file migrasi. Indeks unik parsial (`penugasan_kaprodi`, `periode_akademik`) ditulis di `schema.prisma` dengan preview feature `partialIndexes` agar tidak terhapus oleh migrasi berikutnya (SDD 4.1).
- Ubah skema hanya lewat `prisma migrate dev`. Jangan memakai `db push` setelah migrasi pertama dan jangan pernah menjalankan `migrate reset` tanpa izin.

## 6. Aturan perhitungan (paling penting)

- Semua rumus berada di `src/lib/calculations/` sebagai fungsi murni dengan tanda tangan sesuai SDD 8.1. Fungsi ini tidak boleh mengimpor Prisma atau mengakses jaringan.
- Perhitungan hanya di server, tidak pernah di Client Component.
- Setiap fungsi wajib punya tes Vitest yang mencakup seluruh kasus uji di SDD 8.1, termasuk CPL-02 = **70%** dan nilai akhir MK = **75,2**.
- Tampilan dibulatkan 2 desimal; perhitungan antara memakai presisi penuh.
- Penguncian dan finalisasi dijalankan dalam satu transaksi interaktif Prisma dan menyimpan salinan beku sesuai SDD 8.3 dan 8.4.

## 7. Aturan otorisasi

- Setiap Server Action dan Route Handler yang membaca atau mengubah data wajib memanggil `wajibSesi()`, `wajibPeran([...])`, lalu `wajibLingkup(...)` sebelum memanggil modul layanan (SDD 9.2). Ikuti matriks izin SDD 9.3.
- Menyembunyikan tombol di UI tidak menggantikan pemeriksaan di server.
- Periksa status objek sebelum mengubah data: portofolio DIKUNCI atau FINAL dan periode yang ditutup bersifat hanya-baca.
- Setiap mutasi memanggil `catatAudit(tx, …)` di transaksi yang sama. Jangan pernah mencatat kata sandi atau token.

## 8. Aturan kode

- Seluruh teks antarmuka dalam bahasa Indonesia baku. Nama domain di kode memakai bahasa Indonesia sesuai SDD (misalnya `portofolioMk`, `hitungCapaianCpl`); istilah teknis umum boleh bahasa Inggris.
- Validasi setiap masukan dengan Zod di batas Server Action dan Route Handler.
- Server Action mengembalikan `{ ok: true, data }` atau `{ ok: false, kode, pesan, rincian? }` (SDD 10.1).
- Pesan kesalahan menyebutkan penyebab dan cara memperbaikinya.
- Jangan memakai `any`. Jangan menonaktifkan aturan lint tanpa alasan tertulis di komentar.
- File tes unit diletakkan terpusat di `test/` (mirror `src/`). Bila memisahkan file kontrak tipe atau galat per fitur (termasuk di `src/components/` atau `src/lib/types/`), gunakan konvensi `[feat].interface.ts` / `[feat].error.ts`.

## 9. Cara bekerja

- Kerjakan **satu langkah kecil per permintaan**. Jangan mengerjakan beberapa tahap sekaligus.
- Urutan pengerjaan:
  0. Setup: Prisma + Neon adapter, `prisma.config.ts`, `src/server/infra/env.ts`, `src/server/infra/db.ts`, `src/server/infra/s3.ts`, Vitest.
  1. `schema.prisma` lengkap + migrasi awal + seed data contoh.
  2. Modul perhitungan + tes.
  3. Tahap 1 PRD: autentikasi, pengalih peran, data induk, impor, kurikulum OBE.
  4. Tahap 2 PRD: Portofolio Mata Kuliah.
  5. Tahap 3 PRD: Portofolio Program Studi, dasbor, laporan.
- Setelah setiap langkah, jalankan dan pastikan lulus: `npx tsc --noEmit`, `npm run lint`, `npx vitest run`.
- Akhiri setiap langkah dengan ringkasan: berkas yang diubah, cara menguji secara manual, dan kode kebutuhan SRS yang terpenuhi.
- Bila kebutuhan tidak jelas atau bertentangan dengan dokumen, berhenti dan tanyakan. Jangan mengarang aturan bisnis.
- Bila keputusan rancangan berubah, perbarui `agents/docs/SDD.md` pada langkah yang sama.

## 10. Perintah

```bash
npm run dev                 # server pengembangan
npx prisma migrate dev      # buat dan terapkan migrasi
npx prisma generate         # bangkitkan Prisma Client
npx prisma db seed          # isi data contoh
npx prisma studio           # lihat isi database
npx vitest run              # jalankan tes
npm run test:coverage       # jalankan tes dengan cakupan (ambang 90%)
npm run demo:scenario       # jalankan skenario demo ujung ke ujung
npx tsc --noEmit            # cek tipe
npm run lint                # cek lint
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
