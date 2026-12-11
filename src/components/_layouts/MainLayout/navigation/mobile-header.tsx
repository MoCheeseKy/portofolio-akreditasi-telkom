"use client";

import { useState } from "react";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { JenisPeran, PilihanPeran } from "@/lib/constants/roles";
import { Merek, NAMA_APLIKASI } from "./brand";
import { InfoPeriodeAktif } from "./period-info";
import { Navigasi } from "./navigation";
import { PengalihPeran } from "./role-switcher";
import { TombolKeluar } from "./logout-button";

interface BilahAtasSelulerProps {
  peranAktif: JenisPeran | null;
  periodeAktif: string | null;
  daftarPeran: readonly PilihanPeran[];
  kunciPeranAktif: string | null;
}

/** Bilah atas dan laci menu untuk layar < 1024px (KNF-15, mulai lebar 360px). */
export function BilahAtasSeluler({ peranAktif, periodeAktif, daftarPeran, kunciPeranAktif }: BilahAtasSelulerProps) {
  const [terbuka, setTerbuka] = useState(false);

  return (
    <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-sidebar-border bg-sidebar px-3 lg:hidden">
      <Sheet open={terbuka} onOpenChange={setTerbuka}>
        <Button variant="ghost" size="icon" aria-label="Buka menu" aria-expanded={terbuka} onClick={() => setTerbuka(true)}>
          <Menu />
        </Button>
        <SheetContent side="left" className="gap-0 bg-sidebar p-0 data-[side=left]:w-72">
          <SheetTitle className="sr-only">Menu {NAMA_APLIKASI}</SheetTitle>
          <SheetDescription className="sr-only">Navigasi utama aplikasi</SheetDescription>
          <div className="px-4 pt-4 pb-3 pr-12">
            <Merek />
          </div>
          <div className="flex flex-col gap-2 border-b border-sidebar-border pb-3">
            <PengalihPeran daftarPeran={daftarPeran} kunciPeranAktif={kunciPeranAktif} onGanti={() => setTerbuka(false)} />
            <InfoPeriodeAktif label={periodeAktif} />
          </div>
          <div className="flex-1 overflow-y-auto pt-2 pb-4">
            <Navigasi peranAktif={peranAktif} onPilih={() => setTerbuka(false)} />
          </div>
          <TombolKeluar />
        </SheetContent>
      </Sheet>
      <Merek />
    </div>
  );
}
