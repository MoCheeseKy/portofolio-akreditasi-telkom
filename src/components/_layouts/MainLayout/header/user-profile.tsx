"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, IdCard, KeyRound, LogOut } from "lucide-react";

import type { OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PilihanPeran } from "@/lib/constants/roles";
import { gantiPeranAktif } from "@/app/(main)/actions";
import { keluar } from "@/app/(auth)/actions";

/** Inisial untuk avatar, misalnya "Ratna Wulandari" → "RW". Gelar di belakang koma diabaikan. */
export function inisial(nama: string): string {
  const bagian = nama
    .split(",")[0]!
    .replace(/^(dr|prof|ir)\.?\s+/i, "")
    .trim()
    .split(/\s+/);
  return ((bagian[0]?.[0] ?? "") + (bagian.length > 1 ? (bagian.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

/** Penyaring periode halaman lewat parameter URL `?periode=` (misalnya dasbor Beranda). */
export interface PilihanPeriodeHalaman {
  periodeId: number | null;
  opsi: OpsiPilihan[];
}

interface ProfilPenggunaProps {
  nama: string;
  namaPengguna: string;
  daftarPeran: readonly PilihanPeran[];
  kunciPeranAktif: string | null;
  pilihanPeriode?: PilihanPeriodeHalaman;
}

/**
 * Profil di kepala halaman (pola App-SoC `HeaderProfile`). Kepala hanya menampilkan pengguna; menunya memuat
 * pengalih peran aktif (KF-AUT-04), penyaring periode akademik halaman bila ada, ubah kata sandi, dan Keluar.
 */
export function ProfilPengguna({ nama, namaPengguna, daftarPeran, kunciPeranAktif, pilihanPeriode }: ProfilPenggunaProps) {
  const [sedangKeluar, mulaiKeluar] = useTransition();
  const [sedangMengganti, mulaiGanti] = useTransition();
  const [galat, setGalat] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const peranAktif = daftarPeran.find((p) => p.kunci === kunciPeranAktif) ?? null;

  const gantiPeran = (kunci: unknown) => {
    if (typeof kunci !== "string" || kunci === kunciPeranAktif) return;
    setGalat(null);
    mulaiGanti(async () => {
      const hasil = await gantiPeranAktif(kunci);
      if (hasil && !hasil.ok) setGalat(hasil.pesan);
    });
  };

  const gantiPeriode = (nilai: unknown) => {
    if (typeof nilai !== "string" || nilai === String(pilihanPeriode?.periodeId)) return;
    router.replace(`${pathname}?periode=${nilai}`);
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={sedangMengganti}
          className="flex max-w-64 items-center gap-2.5 rounded-lg border border-border bg-card px-2.5 py-1.5 transition-colors hover:bg-muted disabled:opacity-60"
          aria-label={`Menu akun ${nama}. Peran aktif: ${peranAktif ? `${peranAktif.label}, ${peranAktif.keterangan}` : "belum ada"}`}
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
          >
            {inisial(nama)}
          </span>
          <span className="truncate text-sm font-semibold text-foreground">{sedangMengganti ? "Mengganti peran…" : nama}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto max-w-[calc(100vw-2rem)] min-w-72">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="truncate text-sm font-semibold text-foreground">{nama}</span>
              <span className="truncate">{namaPengguna}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex items-center gap-1.5">
              <IdCard aria-hidden="true" className="size-3.5" />
              Peran aktif
            </DropdownMenuLabel>
            {daftarPeran.length === 0 ? (
              <p className="px-1.5 py-1 text-sm text-muted-foreground">Belum ada peran</p>
            ) : (
              <DropdownMenuRadioGroup value={kunciPeranAktif ?? ""} onValueChange={gantiPeran}>
                {daftarPeran.map((p) => (
                  <DropdownMenuRadioItem
                    key={p.kunci}
                    value={p.kunci}
                    closeOnClick
                    aria-label={`${p.label}, ${p.keterangan}`}
                    className="items-start py-1.5"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-medium">{p.label}</span>
                      <span className="text-xs text-muted-foreground">{p.keterangan}</span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            )}
          </DropdownMenuGroup>
          {pilihanPeriode && pilihanPeriode.opsi.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center gap-1.5">
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  Periode akademik ditampilkan
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={pilihanPeriode.periodeId === null ? "" : String(pilihanPeriode.periodeId)}
                  onValueChange={gantiPeriode}
                >
                  {pilihanPeriode.opsi.map((o) => (
                    <DropdownMenuRadioItem key={o.nilai} value={o.nilai} closeOnClick>
                      {o.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push("/account/password")}>
            <KeyRound aria-hidden="true" />
            Ubah kata sandi
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={sedangKeluar} onClick={() => mulaiKeluar(() => keluar())}>
            <LogOut aria-hidden="true" />
            {sedangKeluar ? "Sedang keluar…" : "Keluar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {galat && (
        <p role="alert" className="max-w-72 text-xs text-destructive">
          {galat}
        </p>
      )}
    </div>
  );
}
