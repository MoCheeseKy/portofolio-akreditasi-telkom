import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PesanGalatBidang } from "@/components/_shared/FormError";

interface BidangIsianProps extends ComponentProps<typeof Input> {
  name: string;
  label: string;
  /** Pesan galat untuk bidang ini dari `rincian` hasil Server Action. */
  galat?: string[];
  keterangan?: string;
}

/** Label, input, keterangan, dan pesan galat yang terhubung lewat `aria-describedby`. */
export function BidangIsian({ name, label, galat, keterangan, id, ...props }: BidangIsianProps) {
  const idInput = id ?? `bidang-${name}`;
  const idKeterangan = keterangan ? `${idInput}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idInput}-galat` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idInput}>{label}</Label>
      <Input
        id={idInput}
        name={name}
        aria-invalid={galat?.length ? true : undefined}
        aria-describedby={[idKeterangan, idGalat].filter(Boolean).join(" ") || undefined}
        {...props}
      />
      {keterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {keterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </div>
  );
}
