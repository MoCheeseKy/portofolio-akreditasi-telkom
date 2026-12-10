"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PesanGalatBidang } from "@/components/_shared/FormError";

interface BidangKataSandiProps extends Omit<ComponentProps<typeof Input>, "type"> {
  name: string;
  label: string;
  /** Menambahkan tanda bintang merah (`*`) di samping label untuk bidang wajib. */
  wajib?: boolean;
  /** Posisi tombol tampilkan/sembunyikan kata sandi di dalam input; bawaan di kiri agar selaras dengan ikon masukan awal. */
  posisiIkon?: "kiri" | "kanan";
  galat?: string[];
  keterangan?: string;
}

/** Bidang kata sandi dengan tombol tampilkan/sembunyikan yang aksesibel. */
export function BidangKataSandi({
  name,
  label,
  wajib,
  posisiIkon = "kiri",
  galat,
  keterangan,
  id,
  className,
  ...props
}: BidangKataSandiProps) {
  const [terlihat, setTerlihat] = useState(false);
  const idInput = id ?? `bidang-${name}`;
  const idKeterangan = keterangan ? `${idInput}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idInput}-galat` : undefined;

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
      <div className="relative">
        <Input
          id={idInput}
          name={name}
          type={terlihat ? "text" : "password"}
          aria-invalid={galat?.length ? true : undefined}
          aria-describedby={[idKeterangan, idGalat].filter(Boolean).join(" ") || undefined}
          className={cn(posisiIkon === "kiri" ? "pl-10" : "pr-10", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setTerlihat((v) => !v)}
          aria-label={terlihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          aria-pressed={terlihat}
          className={cn(
            "absolute top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
            posisiIkon === "kiri" ? "left-1.5" : "right-2",
          )}
        >
          {terlihat ? <Eye aria-hidden="true" className="size-4" /> : <EyeOff aria-hidden="true" className="size-4" />}
        </button>
      </div>
      {keterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {keterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </div>
  );
}
