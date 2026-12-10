"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "cn";

import type { JenisPeran, PilihanPeran } from "@/lib/constants/roles";
import { Merek } from "./brand";
import { InfoPeriodeAktif } from "./period-info";
import { Navigasi } from "./navigation";
import { PengalihPeran } from "./role-switcher";
import { TombolKeluar } from "./logout-button";

const JEDA_BENTANG_HOVER_MS = 250;

interface BilahSampingProps {
  peranAktif: JenisPeran | null;
  periodeAktif: string | null;
  daftarPeran: readonly PilihanPeran[];
  kunciPeranAktif: string | null;
}

/**
 * Bilah samping layar lebar (≥ 1024px): 256px saat terbentang, rel 48px saat
 * diciutkan, dan terbentang sementara saat kursor diam di atasnya.
 */
export function BilahSamping({ peranAktif, periodeAktif, daftarPeran, kunciPeranAktif }: BilahSampingProps) {
  const [diciutkan, setDiciutkan] = useState(false);
  const [hover, setHover] = useState(false);
  const pewaktu = useRef<ReturnType<typeof setTimeout> | null>(null);
  const terbentang = !diciutkan || hover;

  const batalkanPewaktu = () => {
    if (pewaktu.current) clearTimeout(pewaktu.current);
    pewaktu.current = null;
  };

  useEffect(() => batalkanPewaktu, []);

  return (
    <aside
      onMouseEnter={() => {
        if (!diciutkan) return;
        batalkanPewaktu();
        pewaktu.current = setTimeout(() => setHover(true), JEDA_BENTANG_HOVER_MS);
      }}
      onMouseLeave={() => {
        batalkanPewaktu();
        setHover(false);
      }}
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
        terbentang ? "w-64" : "w-12",
      )}
    >
      <div className={cn("flex items-center justify-between gap-2 px-4 pt-4 pb-3", !terbentang && "justify-center px-2")}>
        {terbentang ? (
          <Merek />
        ) : (
          <button
            type="button"
            onClick={() => setDiciutkan(false)}
            aria-label="Bentangkan bilah samping"
            className="rounded-lg transition-colors hover:bg-sidebar-accent"
          >
            <Merek ringkas />
          </button>
        )}
        {terbentang && (
          <button
            type="button"
            onClick={() => {
              setDiciutkan((nilai) => !nilai);
              setHover(false);
            }}
            aria-label={diciutkan ? "Bentangkan bilah samping" : "Ciutkan bilah samping"}
            aria-expanded={!diciutkan}
            className="group shrink-0 rounded-lg border border-transparent p-1 transition-colors hover:border-primary/40 hover:bg-sidebar-accent"
          >
            <ChevronLeft
              aria-hidden="true"
              className={cn(
                "size-4 text-sidebar-foreground transition-[transform,color] duration-200 group-hover:text-primary",
                diciutkan && "rotate-180",
              )}
            />
          </button>
        )}
      </div>

      {/* Blok konteks aktif: Pengalih peran & Periode akademik aktif tepat di bawah logo */}
      <div className="flex flex-col gap-2 border-b border-sidebar-border pb-3">
        <PengalihPeran daftarPeran={daftarPeran} kunciPeranAktif={kunciPeranAktif} ciut={!terbentang} />
        <InfoPeriodeAktif label={periodeAktif} ciut={!terbentang} />
      </div>

      <div className="flex-1 overflow-y-auto pt-2 pb-4">
        <Navigasi peranAktif={peranAktif} ciut={!terbentang} />
      </div>
      <TombolKeluar ciut={!terbentang} />
    </aside>
  );
}
