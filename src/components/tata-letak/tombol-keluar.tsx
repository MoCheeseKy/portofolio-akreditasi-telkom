"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { cn } from "cn";

import { keluar } from "@/app/(auth)/actions";

/** Tombol Keluar di kaki bilah samping (pola App-SoC `SidebarFooter`). */
export function TombolKeluar({ ciut = false }: { ciut?: boolean }) {
  const [sedangKeluar, mulai] = useTransition();

  return (
    <div className="border-t border-sidebar-border p-2">
      <button
        type="button"
        title="Keluar"
        disabled={sedangKeluar}
        onClick={() => mulai(() => keluar())}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg p-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50",
          ciut && "justify-center",
        )}
      >
        <LogOut aria-hidden="true" className="size-4 shrink-0" />
        <span className={cn(ciut && "sr-only")}>{sedangKeluar ? "Sedang keluar…" : "Keluar"}</span>
      </button>
    </div>
  );
}
