"use client";

import { useMemo, useState } from "react";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";

import { Label } from "@/components/ui/label";
import { PesanGalatBidang } from "@/components/_shared/FormError";
import { cn } from "@/lib/utils";
import type { OpsiPilihan } from "./SelectField";

export interface PilihanCariProps {
  id?: string;
  name?: string;
  opsi: readonly OpsiPilihan[];
  nilai?: string;
  nilaiAwal?: string;
  placeholder?: string;
  pesanTidakCocok?: string;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
  onUbah?: (nilai: string) => void;
}

/**
 * Input combobox yang bisa diketik untuk menyaring daftar pilihan.
 * Mendukung mode terkendali (`nilai` + `onUbah`) dan tak-terkendali (`nilaiAwal` + `name` untuk FormData).
 */
export function PilihanCari({
  id,
  name,
  opsi,
  nilai,
  nilaiAwal,
  placeholder = "Ketik untuk mencari...",
  pesanTidakCocok = "Tidak ada pilihan yang cocok.",
  disabled,
  ariaInvalid,
  ariaDescribedBy,
  className,
  onUbah,
}: PilihanCariProps) {
  const [nilaiInternal, setNilaiInternal] = useState(nilaiAwal ?? "");
  const [prevNilaiAwal, setPrevNilaiAwal] = useState(nilaiAwal);
  if (nilai === undefined && nilaiAwal !== prevNilaiAwal) {
    setPrevNilaiAwal(nilaiAwal);
    setNilaiInternal(nilaiAwal ?? "");
  }

  const nilaiAktif = nilai !== undefined ? nilai : nilaiInternal;
  const itemAktif = useMemo(() => opsi.find((o) => o.nilai === nilaiAktif) ?? null, [opsi, nilaiAktif]);
  const labelAktif = itemAktif?.label ?? "";

  const [teks, setTeks] = useState(labelAktif);
  const [prevNilaiAktif, setPrevNilaiAktif] = useState(nilaiAktif);
  const [prevLabelAktif, setPrevLabelAktif] = useState(labelAktif);
  if (nilaiAktif !== prevNilaiAktif || labelAktif !== prevLabelAktif) {
    setPrevNilaiAktif(nilaiAktif);
    setPrevLabelAktif(labelAktif);
    setTeks(labelAktif);
  }

  const nonaktif = Boolean(disabled) || opsi.length === 0;

  function perbaruiNilai(nilaiBaru: string) {
    if (nilai === undefined) {
      setNilaiInternal(nilaiBaru);
    }
    onUbah?.(nilaiBaru);
  }

  return (
    <>
      {name !== undefined && <input type="hidden" name={name} value={nilaiAktif} />}
      <ComboboxPrimitive.Root
        items={opsi}
        value={itemAktif}
        onValueChange={(item) => {
          const baru = item?.nilai ?? "";
          setTeks(item?.label ?? "");
          perbaruiNilai(baru);
        }}
        inputValue={teks}
        onInputValueChange={(t) => {
          setTeks(t);
          if (t === "" && nilaiAktif !== "") {
            perbaruiNilai("");
          }
        }}
        onOpenChange={(buka, details) => {
          if (!buka && details.reason !== "item-press") {
            setTeks(labelAktif);
          }
        }}
        itemToStringLabel={(o) => o.label}
        itemToStringValue={(o) => o.nilai}
        isItemEqualToValue={(a, b) => a.nilai === b.nilai}
        autoHighlight
        disabled={nonaktif}
      >
        <ComboboxPrimitive.InputGroup
          className={cn(
            "flex h-10 w-full items-center rounded-lg border border-input bg-card pr-2 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:opacity-60",
            ariaInvalid && "border-destructive focus-within:border-destructive focus-within:ring-destructive/20",
            className,
          )}
        >
          <ComboboxPrimitive.Input
            id={id}
            placeholder={placeholder}
            aria-invalid={ariaInvalid || undefined}
            aria-describedby={ariaDescribedBy}
            className="h-full min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />
          <ComboboxPrimitive.Clear
            aria-label="Hapus pilihan"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3.5" />
          </ComboboxPrimitive.Clear>
          <ComboboxPrimitive.Trigger
            aria-label="Buka daftar pilihan"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronDown aria-hidden="true" className="size-4" />
          </ComboboxPrimitive.Trigger>
        </ComboboxPrimitive.InputGroup>

        <ComboboxPrimitive.Portal>
          <ComboboxPrimitive.Positioner sideOffset={4} align="start" className="isolate z-50">
            <ComboboxPrimitive.Popup className="pointer-events-auto w-(--anchor-width) min-w-[14rem] origin-(--transform-origin) overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md outline-none transition-[transform,opacity] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
              <ComboboxPrimitive.Empty className="px-3 py-4 text-center text-sm text-muted-foreground empty:hidden">
                {pesanTidakCocok}
              </ComboboxPrimitive.Empty>
              <ComboboxPrimitive.List className="max-h-60 overflow-y-auto overscroll-contain p-1 empty:hidden">
                {(item: OpsiPilihan) => (
                  <ComboboxPrimitive.Item
                    key={item.nilai}
                    value={item}
                    className="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-lg py-2 pr-8 pl-3 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                  >
                    <span className="flex-1 leading-snug">{item.label}</span>
                    <ComboboxPrimitive.ItemIndicator className="absolute right-2.5 flex size-4 items-center justify-center text-primary">
                      <Check aria-hidden="true" className="size-4" />
                    </ComboboxPrimitive.ItemIndicator>
                  </ComboboxPrimitive.Item>
                )}
              </ComboboxPrimitive.List>
            </ComboboxPrimitive.Popup>
          </ComboboxPrimitive.Positioner>
        </ComboboxPrimitive.Portal>
      </ComboboxPrimitive.Root>
    </>
  );
}

export interface BidangPilihanCariProps {
  name: string;
  label: string;
  opsi: readonly OpsiPilihan[];
  nilaiAwal?: string;
  placeholder?: string;
  galat?: string[];
  keterangan?: string;
  pesanKosong?: string;
  pesanTidakCocok?: string;
  disabled?: boolean;
  onUbah?: (nilai: string) => void;
}

/** Label, combobox pencarian, keterangan/pesan kosong, dan galat bidang untuk formulir. */
export function BidangPilihanCari({
  name,
  label,
  opsi,
  nilaiAwal,
  placeholder,
  galat,
  keterangan,
  pesanKosong,
  pesanTidakCocok,
  disabled,
  onUbah,
}: BidangPilihanCariProps) {
  const idInput = `bidang-${name}`;
  const teksKeterangan = opsi.length === 0 ? (pesanKosong ?? keterangan) : keterangan;
  const idKeterangan = teksKeterangan ? `${idInput}-keterangan` : undefined;
  const idGalat = galat?.length ? `${idInput}-galat` : undefined;
  const describedBy = [idKeterangan, idGalat].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={idInput}>{label}</Label>
      <PilihanCari
        id={idInput}
        name={name}
        opsi={opsi}
        nilaiAwal={nilaiAwal}
        placeholder={placeholder}
        pesanTidakCocok={pesanTidakCocok}
        disabled={disabled}
        ariaInvalid={Boolean(galat?.length)}
        ariaDescribedBy={describedBy}
        onUbah={onUbah}
      />
      {teksKeterangan && (
        <p id={idKeterangan} className="text-xs text-muted-foreground">
          {teksKeterangan}
        </p>
      )}
      {idGalat && <PesanGalatBidang id={idGalat} galat={galat!} />}
    </div>
  );
}
