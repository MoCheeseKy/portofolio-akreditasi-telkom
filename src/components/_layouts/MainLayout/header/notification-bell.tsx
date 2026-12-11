"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "cn";

import { tandaiDibaca } from "@/app/(main)/notifications/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { BarisNotifikasi } from "@/lib/types/notifications.interface";

interface LoncengNotifikasiProps {
  belumDibaca: number;
  baris: BarisNotifikasi[];
}

/** Label jumlah pada lencana; di atas 99 ditulis "99+". */
export const labelJumlah = (n: number) => (n > 99 ? "99+" : String(n));

/** KF-PDK-04, UI-02: notifikasi aplikasi terbaru di kepala halaman. */
export function LoncengNotifikasi({ belumDibaca, baris }: LoncengNotifikasiProps) {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const [sedang, mulai] = useTransition();

  const tandai = (id?: number) =>
    mulai(async () => {
      const hasil = await tandaiDibaca(id === undefined ? {} : { id });
      setGalat(hasil.ok ? null : hasil.pesan);
    });

  const buka = (n: BarisNotifikasi) => {
    if (!n.dibaca) tandai(n.id);
    if (n.tautan) router.push(n.tautan);
  };

  const label = belumDibaca > 0 ? `Notifikasi, ${belumDibaca} belum dibaca` : "Notifikasi";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative flex size-10 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label={label}
      >
        <Bell aria-hidden="true" className="size-5 text-foreground" />
        {belumDibaca > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground"
          >
            {labelJumlah(belumDibaca)}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <DropdownMenuGroup>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <DropdownMenuLabel className="p-0 text-sm font-semibold text-foreground">Notifikasi</DropdownMenuLabel>
            {belumDibaca > 0 && (
              <button
                type="button"
                onClick={() => tandai()}
                disabled={sedang}
                className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-primary hover:bg-muted disabled:opacity-50"
              >
                <CheckCheck aria-hidden="true" className="size-3.5" />
                Tandai semua dibaca
              </button>
            )}
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="my-0" />
        {galat && (
          <p role="alert" className="px-3 py-2 text-xs text-destructive">
            {galat}
          </p>
        )}
        {baris.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">Belum ada notifikasi.</p>
        ) : (
          <DropdownMenuGroup className="max-h-96 overflow-y-auto p-1">
            {baris.map((n) => (
              <DropdownMenuItem key={n.id} onClick={() => buka(n)} className="flex-col items-start gap-0.5 px-2.5 py-2">
                <span className="flex w-full items-start gap-2">
                  <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.dibaca ? "bg-transparent" : "bg-primary")} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm", n.dibaca ? "text-foreground" : "font-semibold text-foreground")}>
                      {n.judul}
                      {!n.dibaca && <span className="sr-only"> (belum dibaca)</span>}
                    </span>
                    {n.isi && <span className="mt-0.5 line-clamp-3 block text-xs text-muted-foreground">{n.isi}</span>}
                    <span className="mt-1 block text-[11px] text-muted-foreground">{n.waktu} WIB</span>
                  </span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
