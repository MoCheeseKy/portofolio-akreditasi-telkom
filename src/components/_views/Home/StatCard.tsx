import type { ReactNode } from "react";
import { cn } from "cn";

export interface DataMetrik {
  label: string;
  nilai: string | number;
  keterangan: string;
  /** Sorot halus bernada peringatan bila nilai membutuhkan perhatian. */
  sorot?: boolean;
}

/** Deretan kartu KPI seragam untuk seluruh peran Beranda (angka Manrope tegas + ruang bernapas lega). */
export function DeretMetrik({ butir }: { butir: readonly DataMetrik[] }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {butir.map((b) => (
        <div
          key={b.label}
          className={cn(
            "flex flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-5 shadow-card transition-colors",
            b.sorot && "border-warning/50 bg-warning/4",
          )}
        >
          <dt className="text-xs font-medium text-muted-foreground">{b.label}</dt>
          <dd className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">{b.nilai}</dd>
          <dd className="text-xs leading-relaxed text-muted-foreground">{b.keterangan}</dd>
        </div>
      ))}
    </dl>
  );
}

interface KartuPanelProps {
  id: string;
  judul: ReactNode;
  deskripsi?: string;
  aksi?: ReactNode;
  children: ReactNode;
}

/** Kartu bagian seragam pada Beranda dengan judul Manrope, deskripsi ringkas, dan slot aksi kanan. */
export function KartuPanel({ id, judul, deskripsi, aksi, children }: KartuPanelProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 id={id} className="type-subtitle-2-semibold flex flex-wrap items-center gap-2 text-foreground">
            {judul}
          </h2>
          {deskripsi && <p className="text-sm leading-relaxed text-muted-foreground">{deskripsi}</p>}
        </div>
        {aksi && <div className="flex shrink-0 flex-wrap items-center gap-2">{aksi}</div>}
      </div>
      {children}
    </section>
  );
}
