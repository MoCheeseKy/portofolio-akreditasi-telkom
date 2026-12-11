import type { ReactNode } from "react";

import type { JenisPeran, PilihanPeran } from "@/lib/constants/roles";
import { BilahAtasSeluler } from "./navigation/mobile-header";
import { BilahProgresNavigasi } from "./navigation/navigation-progress";
import { BilahSamping } from "./navigation/sidebar";
import { PenjagaSesi } from "./session-guard";

interface MainLayoutProps {
  peranAktif: JenisPeran | null;
  periodeAktif: string | null;
  daftarPeran: readonly PilihanPeran[];
  kunciPeranAktif: string | null;
  children: ReactNode;
}

/**
 * Kerangka halaman setelah masuk: bilah samping (≥ 1024px) atau bilah atas dengan laci menu
 * (< 1024px), dan kolom isi yang dapat digulir.
 */
export default function MainLayout({ peranAktif, periodeAktif, daftarPeran, kunciPeranAktif, children }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <BilahProgresNavigasi />
      <PenjagaSesi />
      <BilahSamping peranAktif={peranAktif} periodeAktif={periodeAktif} daftarPeran={daftarPeran} kunciPeranAktif={kunciPeranAktif} />
      <div className="flex min-w-0 flex-1 flex-col">
        <BilahAtasSeluler peranAktif={peranAktif} periodeAktif={periodeAktif} daftarPeran={daftarPeran} kunciPeranAktif={kunciPeranAktif} />
        {children}
      </div>
    </div>
  );
}
