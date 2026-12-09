import type { ReactNode } from "react";
import { connection } from "next/server";
import { cn } from "cn";

import { ambilPeranAktif } from "@/server/security/access/roles";
import { daftarNotifikasi } from "@/server/modules/notifications/queries";
import { LoncengNotifikasi } from "@/components/_layouts/MainLayout/header/notification-bell";
import { ProfilPengguna, type PilihanPeriodeHalaman } from "@/components/_layouts/MainLayout/header/user-profile";

interface HalamanProps {
  judul: string;
  subjudul?: string;
  /** Tombol aksi halaman di sisi kanan kepala. */
  aksi?: ReactNode;
  /** `kartu` membungkus isi dalam kartu putih (bawaan); `polos` untuk isi yang mengatur kartunya sendiri. */
  varian?: "kartu" | "polos";
  /** Penyaring periode halaman (`?periode=`); tampil di menu profil, bukan di kepala halaman. */
  pilihanPeriode?: PilihanPeriodeHalaman;
  children: ReactNode;
}

/**
 * Kerangka satu halaman (pola App-SoC `MainLayoutV2` + `Header`): judul merah tebal dengan subjudul,
 * lalu aksi halaman, lonceng notifikasi, dan profil pengguna di kanan; isi di dalam kartu. Peran aktif dan
 * penyaring periode berada di menu profil; periode akademik aktif ditampilkan di bilah samping.
 * Komponen server: memeriksa sesi dan peran aktif (`ambilPeranAktif`, di-cache per permintaan).
 */
export async function Halaman({ judul, subjudul, aksi, varian = "kartu", pilihanPeriode, children }: HalamanProps) {
  // Halaman aplikasi selalu dirender per permintaan; jangan prerender (butuh basis data dan sesi).
  await connection();
  // Setiap halaman memeriksa sesi sendiri: tata letak tidak dirender ulang pada navigasi klien.
  const { pengguna, daftar, aktif } = await ambilPeranAktif();
  const notifikasi = await daftarNotifikasi(pengguna.id);
  const pilihan = daftar.map(({ kunci, jenis, label, keterangan }) => ({ kunci, jenis, label, keterangan }));

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-4 px-4 pt-6 pb-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:pt-9">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-primary">{judul}</h1>
          {subjudul && <p className="mt-0.5 text-xs text-muted-foreground">{subjudul}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {aksi}
          <LoncengNotifikasi belumDibaca={notifikasi.belumDibaca} baris={notifikasi.baris} />
          <ProfilPengguna
            nama={pengguna.nama}
            namaPengguna={pengguna.namaPengguna}
            daftarPeran={pilihan}
            kunciPeranAktif={aktif?.kunci ?? null}
            pilihanPeriode={pilihanPeriode}
          />
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 pb-8 sm:px-8">
        <div
          className={cn("flex min-h-0 flex-1 flex-col", varian === "kartu" && "rounded-2xl border border-neutral-100 bg-card p-4 shadow-card sm:p-8")}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
