# Sistem Informasi Portofolio Capaian Pembelajaran

Aplikasi web untuk menyusun **Portofolio Mata Kuliah** (capaian CPMK) dan **Portofolio Program Studi** (capaian CPL per angkatan) sebagai bukti akreditasi di Telkom University Bandung.

Dibangun dengan **Next.js App Router (v16)**, **React 19**, **TypeScript strict**, **Tailwind CSS 4**, **shadcn/ui**, **Prisma ORM + Neon PostgreSQL**, **Neon Object Storage (S3)**, **Better Auth**, **Zod**, **decimal.js**, **TanStack Table**, **@react-pdf/renderer**, **exceljs**, dan **Vitest**.

---

## Langkah Memulai

1. **Instalasi dependensi:**

   ```bash
   npm ci
   ```

2. **Konfigurasi environment variables:**
   Salin `.env.example` menjadi `.env`, lalu isi kredensial Neon PostgreSQL, Neon Object Storage, dan Better Auth.

3. **Migrasi & seed database:**

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

### Perintah Tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server pengembangan Next.js (`http://localhost:3000`). |
| `npm run build` | Membangun bundle produksi Next.js. |
| `npm run start` | Menjalankan hasil build produksi. |
| `npm run lint` | Menjalankan pemeriksaan ESLint. |
| `npm test` | Menjalankan seluruh tes unit Vitest. |
| `npm run test:coverage` | Menjalankan tes dengan pengukuran cakupan (`src/lib/calculations/` minimal 90%). |
| `npm run demo:scenario` | Menjalankan skenario demo ujung ke ujung (`prisma/demo-scenario.ts`). |
| `npx tsc --noEmit` | Memeriksa tipe TypeScript. |

---

## Struktur Proyek

```text
portofolio-akreditasi-telkom/
├── agents/
│   ├── docs/                        # PRD.md, SRS.md, SDD.md, PROGRESS.md
│   └── img/
├── prisma/
│   ├── migrations/                  # Riwayat migrasi Prisma PostgreSQL
│   ├── schema.prisma                # Skema database (42 tabel)
│   ├── seed.ts                      # Seed data contoh
│   ├── lecturer-data.ts             # Data dosen FIF Telkom University
│   └── demo-scenario.ts             # Skenario demo ujung ke ujung
├── public/
│   └── images/                      # auth-banner.svg, telkom-logo.png
└── src/
    ├── app/                         # Next.js App Router (thin entrypoints, layouts, actions, API)
    │   ├── (auth)/                  # Rute autentikasi (/login)
    │   ├── (main)/                  # Rute terautentikasi (/home, /admin/*, /curriculum/*, /courses/*, /course-portfolios/*, /program-portfolios/*, /audit)
    │   ├── api/                     # Route Handlers (/api/auth, /api/cron, /api/documents, /api/imports, /api/classes, /api/reports)
    │   ├── error.tsx                # Root Error Boundary
    │   ├── global-error.tsx         # Global Error Boundary
    │   ├── not-found.tsx            # Halaman 404
    │   └── layout.tsx               # Root layout
    ├── components/
    │   ├── ui/                      # Primitif UI shadcn/ui
    │   ├── _layouts/                # Kerangka tata letak (AuthLayout, MainLayout)
    │   ├── _shared/                 # Komponen reusable lintas halaman (PascalCase/)
    │   └── _views/                  # Komponen tampilan spesifik per fitur/halaman
    ├── lib/
    │   ├── calculations/            # Fungsi murni rumus capaian AB-01 s.d. AB-13 + tes unit
    │   ├── imports/                 # Pembantu impor XLSX/CSV
    │   ├── db.ts                    # Singleton PrismaClient + PrismaNeon
    │   ├── env.ts                   # Validasi environment variables (Zod)
    │   └── s3.ts                    # S3Client Neon Object Storage
    └── server/                      # Modul layanan server-only per domain
        ├── access/                  # Sesi, peran aktif, pemeriksaan lingkup, penugasan
        ├── audit/                   # Log audit, catatan tinjauan, buka kunci
        ├── auth/                    # Better Auth, Argon2id, penguncian akun
        ├── course-portfolios/       # Portofolio Mata Kuliah
        ├── curriculum/              # Profil Lulusan, CPL, CPMK, matriks keterkaitan
        ├── dashboard/               # Kueri ringkasan beranda per peran
        ├── documents/               # Dokumen pendukung & bangkitan XLSX
        ├── grades/                  # Input & perhitungan nilai kelas
        ├── imports/                 # Templat & pemroses impor data induk/nilai
        ├── master-data/             # CRUD data induk, periode, parameter penilaian
        ├── notifications/           # Notifikasi aplikasi & pengingat terjadwal
        ├── program-portfolios/      # Portofolio Program Studi
        ├── reports/                 # Ekspor PDF, XLSX, dan paket bukti ZIP
        └── errors.ts                # GalatLayanan & pemeta hasil galat
```
