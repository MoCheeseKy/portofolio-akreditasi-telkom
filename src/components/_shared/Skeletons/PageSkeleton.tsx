import type { ReactNode } from "react";
import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";

interface KerangkaHalamanProps {
  /** `kartu` membungkus isi dalam kartu permukaan (bawaan); `polos` untuk isi yang mengatur kartunya sendiri. */
  varian?: "kartu" | "polos";
  /** Tampilkan blok kerangka aksi kontekstual (mis. pemilih periode atau tombol tambah) di kepala halaman. */
  denganAksi?: boolean;
  children: ReactNode;
}

/**
 * Kerangka pemuatan halaman yang mencerminkan proporsi `Halaman` (`PageContainer`) secara akurat
 * agar tidak terjadi pergeseran tata letak saat konten server selesai dirender.
 */
export function KerangkaHalaman({ varian = "kartu", denganAksi = false, children }: KerangkaHalamanProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat halaman"
      className="flex flex-1 flex-col"
    >
      <span className="sr-only">Memuat halaman...</span>
      <header className="flex flex-col gap-4 px-4 pt-6 pb-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:pt-7">
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-8 w-52 sm:w-64" />
          <Skeleton className="h-4 w-72 max-w-full sm:w-96" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {denganAksi && (
            <>
              <Skeleton className="h-10 w-44 rounded-lg" />
              <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:inline-block" />
            </>
          )}
          <Skeleton className="size-10 rounded-xl" />
          <Skeleton className="h-10 w-40 rounded-full sm:w-48" />
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 pb-8 sm:px-8">
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            varian === "kartu" && "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-8",
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}

/** Kerangka pemuatan untuk halaman berbasis formulir tunggal (mis. Ubah Kata Sandi). */
export function KerangkaFormulir({ jumlahBidang = 3 }: { jumlahBidang?: number }) {
  return (
    <KerangkaHalaman varian="kartu">
      <div className="max-w-lg space-y-5">
        {Array.from({ length: jumlahBidang }).map((_, indeks) => (
          <div key={indeks} className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
        <div className="pt-2">
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
      </div>
    </KerangkaHalaman>
  );
}
