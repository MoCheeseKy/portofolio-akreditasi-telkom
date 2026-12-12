import type { ReactNode } from "react";
import { cn } from "cn";

/** Kelas dasar kontainer kartu bagian agar seluruh halaman memiliki elevasi, tepian, dan ruang napas seragam. */
export const KELAS_KARTU_BAGIAN = "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6";

interface KartuBagianProps {
  id: string;
  judul: ReactNode;
  keterangan?: ReactNode;
  aksi?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Kontainer bagian standar dengan judul, keterangan ringkas terbatasi lebar baca (`max-w-prose`),
 * slot aksi di kanan, serta padding yang seimbang pada layar kecil maupun besar.
 */
export function KartuBagian({ id, judul, keterangan, aksi, className, children }: KartuBagianProps) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-5", KELAS_KARTU_BAGIAN, className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 id={id} className="type-subtitle-2-semibold flex flex-wrap items-center gap-2 text-foreground">
            {judul}
          </h2>
          {keterangan && <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{keterangan}</p>}
        </div>
        {aksi && <div className="flex shrink-0 flex-wrap items-center gap-2">{aksi}</div>}
      </div>
      {children}
    </section>
  );
}
