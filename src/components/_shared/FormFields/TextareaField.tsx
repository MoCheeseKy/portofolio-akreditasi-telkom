import type { ComponentProps } from "react";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PesanGalatBidang } from "@/components/_shared/FormError";

interface BidangTeksPanjangProps extends ComponentProps<typeof Textarea> {
  name: string;
  label: string;
  galat?: string[];
  keterangan?: string;
}

/** Seperti `BidangIsian`, tetapi untuk teks beberapa baris. */
export function BidangTeksPanjang({ name, label, galat, keterangan, id, ...props }: BidangTeksPanjangProps) {
  const idInput = id ?? `bidang-${name}`;
  const idKeterangan = keterangan ? `${idInput}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idInput}-galat` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idInput}>{label}</Label>
      <Textarea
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
