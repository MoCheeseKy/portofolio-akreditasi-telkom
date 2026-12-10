"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import type { PilihanTema } from "./theme.interface";
import { useTema } from "./ThemeProvider";

const OPSI_TEMA: readonly { nilai: PilihanTema; label: string; ikon: typeof Sun }[] = [
  { nilai: "light", label: "Terang", ikon: Sun },
  { nilai: "dark", label: "Gelap", ikon: Moon },
  { nilai: "system", label: "Sistem", ikon: Monitor },
];

/** Segmented control 3 pilihan (Terang / Gelap / Sistem) untuk menu profil pengguna. */
export function PemilihTemaMenu({ className }: { className?: string }) {
  const { tema, aturTema } = useTema();

  return (
    <div
      role="group"
      aria-label="Pilih tema tampilan"
      className={cn("grid grid-cols-3 gap-1 rounded-lg bg-muted p-1", className)}
    >
      {OPSI_TEMA.map(({ nilai, label, ikon: Ikon }) => {
        const aktif = tema === nilai;
        return (
          <button
            key={nilai}
            type="button"
            aria-pressed={aktif}
            onClick={() => aturTema(nilai)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-all",
              aktif
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Ikon aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Tombol ringkas untuk berganti antara tema Terang dan Gelap (misalnya di halaman masuk). */
export function TombolTemaRingkas({ className }: { className?: string }) {
  const { temaAktif, aturTema } = useTema();
  const berikutnya: PilihanTema = temaAktif === "dark" ? "light" : "dark";

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={() => aturTema(berikutnya)}
      aria-label="Ganti tema tampilan"
      title={temaAktif === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
      className={cn("bg-card/85 backdrop-blur-xs", className)}
    >
      {temaAktif === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
