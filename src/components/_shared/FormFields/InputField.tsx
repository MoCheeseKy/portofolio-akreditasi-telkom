import type { ComponentProps, ReactNode } from "react";
import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PesanGalatBidang } from "@/components/_shared/FormError";

interface BidangIsianProps extends ComponentProps<typeof Input> {
  name: string;
  label: string;
  /** Menambahkan tanda bintang merah (`*`) di samping label untuk bidang wajib. */
  wajib?: boolean;
  /** Ikon dekoratif di sisi kiri dalam kotak input. */
  ikonAwal?: ReactNode;
  /** Pesan galat untuk bidang ini dari `rincian` hasil Server Action. */
  galat?: string[];
  keterangan?: string;
}

/** Label, input (opsional ikon awal & penanda wajib), keterangan, dan pesan galat yang terhubung lewat `aria-describedby`. */
export function BidangIsian({ name, label, wajib, ikonAwal, galat, keterangan, id, className, ...props }: BidangIsianProps) {
  const idInput = id ?? `bidang-${name}`;
  const idKeterangan = keterangan ? `${idInput}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idInput}-galat` : undefined;

  const isian = (
    <Input
      id={idInput}
      name={name}
      aria-invalid={galat?.length ? true : undefined}
      aria-describedby={[idKeterangan, idGalat].filter(Boolean).join(" ") || undefined}
      className={cn(ikonAwal && "pl-10", className)}
      {...props}
    />
  );

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idInput}>
        <span>{label}</span>
        {wajib && (
          <span aria-hidden="true" className="text-primary">
            *
          </span>
        )}
      </Label>
      {ikonAwal ? (
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 inline-flex -translate-y-1/2 items-center justify-center text-muted-foreground [&_svg]:size-4"
          >
            {ikonAwal}
          </span>
          {isian}
        </div>
      ) : (
        isian
      )}
      {keterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {keterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </div>
  );
}
