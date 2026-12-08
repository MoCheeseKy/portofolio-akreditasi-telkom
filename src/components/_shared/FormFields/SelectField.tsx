"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PesanGalatBidang } from "@/components/_shared/FormError";

export interface OpsiPilihan {
  nilai: string;
  label: string;
}

interface BidangPilihanProps {
  name: string;
  label: string;
  opsi: readonly OpsiPilihan[];
  nilaiAwal?: string;
  placeholder?: string;
  galat?: string[];
  keterangan?: string;
  /** Ditampilkan sebagai keterangan, dan pilihan dinonaktifkan, bila `opsi` kosong. */
  pesanKosong?: string;
  disabled?: boolean;
  /** Dipanggil saat pengguna memilih nilai, misalnya untuk menyaring pilihan bidang lain. */
  onUbah?: (nilai: string) => void;
}

/** Label dan pilihan (Select Base UI) yang dikirim bersama formulir lewat isian tersembunyi `name`. */
export function BidangPilihan({
  name,
  label,
  opsi,
  nilaiAwal,
  placeholder = "Pilih salah satu",
  galat,
  keterangan: keteranganBawaan,
  pesanKosong = "Tidak ada pilihan yang tersedia.",
  disabled,
  onUbah,
}: BidangPilihanProps) {
  const kosong = opsi.length === 0;
  const keterangan = kosong ? pesanKosong : keteranganBawaan;
  const idPemicu = `bidang-${name}`;
  const idKeterangan = keterangan ? `${idPemicu}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idPemicu}-galat` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idPemicu}>{label}</Label>
      <Select
        name={name}
        defaultValue={nilaiAwal ?? null}
        disabled={disabled || kosong}
        onValueChange={(nilai: string | null) => {
          if (nilai) onUbah?.(nilai);
        }}
      >
        <SelectTrigger
          id={idPemicu}
          className="w-full"
          aria-invalid={galat?.length ? true : undefined}
          aria-describedby={[idKeterangan, idGalat].filter(Boolean).join(" ") || undefined}
        >
          <SelectValue>
            {(nilai: string | null) => opsi.find((o) => o.nilai === nilai)?.label ?? <span className="text-muted-foreground">{placeholder}</span>}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {opsi.map((o) => (
            <SelectItem key={o.nilai} value={o.nilai}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {keterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {keterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </div>
  );
}
