import type { ReactNode } from "react";

import { BilahAtasSeluler } from "@/components/tata-letak/bilah-atas-seluler";
import { BilahSamping } from "@/components/tata-letak/bilah-samping";
import { PenjagaSesi } from "@/components/tata-letak/penjaga-sesi";
import { labelPeriode } from "@/lib/periode";
import { ambilPeranAktif } from "@/server/akses/peran";
import { ambilPeriodeAktif } from "@/server/data-induk/periode";

/**
 * Kerangka halaman setelah masuk: bilah samping (≥ 1024px) atau bilah atas dengan laci menu
 * (< 1024px), dan kolom isi yang dapat digulir.
 */
export default async function TataLetakAplikasi({ children }: { children: ReactNode }) {
  // Menu disaring menurut peran aktif (KF-AUT-05). Mengganti peran memuat ulang tata letak ini.
  const [konteks, periode] = await Promise.all([ambilPeranAktif(), ambilPeriodeAktif()]);
  const peranAktif = konteks.aktif?.jenis ?? null;
  const periodeAktif = periode ? labelPeriode(periode) : null;

  return (
    <div className="flex min-h-screen bg-background">
      <PenjagaSesi />
      <BilahSamping peranAktif={peranAktif} periodeAktif={periodeAktif} />
      <div className="flex min-w-0 flex-1 flex-col">
        <BilahAtasSeluler peranAktif={peranAktif} periodeAktif={periodeAktif} />
        {children}
      </div>
    </div>
  );
}
