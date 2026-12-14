"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AksiHalamanPaginasi {
  href?: string | null;
  onClick?: () => void;
  disabled?: boolean;
}

interface KakiPaginasiProps {
  jumlah: number;
  awal: number;
  akhir: number;
  halaman: number;
  jumlahHalaman: number;
  satuan?: string;
  labelNav?: string;
  sebelum: AksiHalamanPaginasi;
  berikut: AksiHalamanPaginasi;
  className?: string;
}

/**
 * Kaki tabel standar untuk ringkasan jumlah data dan navigasi halaman.
 * Dipakai bersama oleh `TabelData` (client-side) dan daftar paginasi server (seperti Log Audit).
 */
export function KakiPaginasi({
  jumlah,
  awal,
  akhir,
  halaman,
  jumlahHalaman,
  satuan = "data",
  labelNav = "Navigasi halaman",
  sebelum,
  berikut,
  className,
}: KakiPaginasiProps) {
  const totalHalaman = Math.max(1, jumlahHalaman);
  const halamanAktif = Math.min(Math.max(1, halaman), totalHalaman);

  return (
    <div className={cn("flex flex-col items-center justify-between gap-2 pt-1 text-xs text-muted-foreground sm:flex-row", className)}>
      <p aria-live="polite">
        {jumlah === 0 ? `0 ${satuan}` : `Menampilkan ${awal}–${akhir} dari ${jumlah} ${satuan}`}
      </p>
      {jumlahHalaman > 1 && (
        <nav aria-label={labelNav} className="flex items-center gap-2">
          <TombolArah arah={sebelum} label="Halaman sebelumnya" ikon={<ChevronLeft aria-hidden="true" />} />
          <span className="tabular-nums">
            Halaman {halamanAktif} dari {jumlahHalaman}
          </span>
          <TombolArah arah={berikut} label="Halaman berikutnya" ikon={<ChevronRight aria-hidden="true" />} />
        </nav>
      )}
    </div>
  );
}

function TombolArah({ arah, label, ikon }: { arah: AksiHalamanPaginasi; label: string; ikon: ReactNode }) {
  if (arah.disabled || (!arah.href && !arah.onClick)) {
    return (
      <Button type="button" variant="outline" size="icon-sm" disabled aria-label={label}>
        {ikon}
      </Button>
    );
  }
  if (arah.href) {
    return (
      <Link href={arah.href} aria-label={label} className={buttonVariants({ variant: "outline", size: "icon-sm" })}>
        {ikon}
      </Link>
    );
  }
  return (
    <Button type="button" variant="outline" size="icon-sm" onClick={arah.onClick} aria-label={label}>
      {ikon}
    </Button>
  );
}
