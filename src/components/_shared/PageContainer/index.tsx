import type { ReactNode } from "react";
import { connection } from "next/server";
import { cn } from "cn";

import { ambilPeranAktif } from "@/server/security/access/roles";
import { daftarNotifikasi } from "@/server/modules/notifications/queries";
import { LoncengNotifikasi } from "@/components/_layouts/MainLayout/header/notification-bell";
import { ProfilPengguna } from "@/components/_layouts/MainLayout/header/user-profile";

interface HalamanProps {
  judul: string;
  subjudul?: string;
  /** Tombol aksi atau penyaring kontekstual halaman di sisi kanan kepala. */
  aksi?: ReactNode;
  /** `kartu` membungkus isi dalam kartu permukaan (bawaan); `polos` untuk isi yang mengatur kartunya sendiri. */
  varian?: "kartu" | "polos";
  children: ReactNode;
}

/**
 * Kerangka satu halaman: judul Manrope tegas dengan subjudul, aksi kontekstual halaman, lonceng notifikasi,
 * dan profil pengguna di kanan; isi di bawahnya dengan whitespace lega.
 * Komponen server: memeriksa sesi dan peran aktif (`ambilPeranAktif`, di-cache per permintaan).
 */
export async function Halaman({ judul, subjudul, aksi, varian = "kartu", children }: HalamanProps) {
  // Halaman aplikasi selalu dirender per permintaan; jangan prerender (butuh basis data dan sesi).
  await connection();
  // Setiap halaman memeriksa sesi sendiri: tata letak tidak dirender ulang pada navigasi klien.
  const { pengguna } = await ambilPeranAktif();
  const notifikasi = await daftarNotifikasi(pengguna.id);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-4 px-4 pt-6 pb-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:pt-7">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-primary">{judul}</h1>
          {subjudul && <p className="mt-1 text-sm text-muted-foreground">{subjudul}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {aksi && (
            <>
              <div className="flex flex-wrap items-center gap-2">{aksi}</div>
              <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:inline-block" />
            </>
          )}
          <LoncengNotifikasi belumDibaca={notifikasi.belumDibaca} baris={notifikasi.baris} />
          <ProfilPengguna nama={pengguna.nama} namaPengguna={pengguna.namaPengguna} />
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 pb-8 sm:px-8">
        <div
          className={cn("flex min-h-0 flex-1 flex-col", varian === "kartu" && "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-8")}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
