"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, KeyRound, LogOut, Palette } from "lucide-react";

import { keluar } from "@/app/(auth)/actions";
import { PemilihTemaMenu } from "@/components/_shared/Theme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Inisial untuk avatar, misalnya "Ratna Wulandari" → "RW". Gelar di belakang koma diabaikan. */
export function inisial(nama: string): string {
  const bagian = nama
    .split(",")[0]!
    .replace(/^(dr|prof|ir)\.?\s+/i, "")
    .trim()
    .split(/\s+/);
  return ((bagian[0]?.[0] ?? "") + (bagian.length > 1 ? (bagian.at(-1)?.[0] ?? "") : "")).toUpperCase() || "?";
}

interface ProfilPenggunaProps {
  nama: string;
  namaPengguna: string;
}

/**
 * Menu profil di kepala halaman. Fokus pada identitas akun, tema tampilan, ubah kata sandi, dan keluar.
 * Pengalih peran dan info periode aktif berada di bagian atas bilah samping.
 */
export function ProfilPengguna({ nama, namaPengguna }: ProfilPenggunaProps) {
  const [sedangKeluar, mulaiKeluar] = useTransition();
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-10 max-w-60 items-center gap-2.5 rounded-lg border border-border bg-card px-2.5 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label={`Menu akun ${nama}`}
      >
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
        >
          {inisial(nama)}
        </span>
        <span className="truncate text-sm font-medium text-foreground">{nama}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
            <span className="truncate text-sm font-semibold text-foreground">{nama}</span>
            <span className="truncate font-mono text-xs font-normal text-muted-foreground">{namaPengguna}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-1.5">
            <Palette aria-hidden="true" className="size-3.5" />
            Tampilan
          </DropdownMenuLabel>
          <div className="px-1.5 pt-0.5 pb-1.5">
            <PemilihTemaMenu />
          </div>
        </DropdownMenuGroup>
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
  );
}
