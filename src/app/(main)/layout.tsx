import type { ReactNode } from "react";

import MainLayout from "@/components/_layouts/MainLayout";
import { labelPeriode } from "@/lib/format/periods";
import { ambilPeranAktif } from "@/server/security/access/roles";
import { ambilPeriodeAktif } from "@/server/modules/master-data/academic/periods";

/**
 * Kerangka halaman setelah masuk: membaca peran dan periode aktif di server lalu meneruskannya
 * ke komponen tata letak utama.
 */
export default async function TataLetakAplikasi({ children }: { children: ReactNode }) {
  // Menu disaring menurut peran aktif (KF-AUT-05). Mengganti peran memuat ulang tata letak ini.
  const [konteks, periode] = await Promise.all([ambilPeranAktif(), ambilPeriodeAktif()]);
  const peranAktif = konteks.aktif?.jenis ?? null;
  const periodeAktif = periode ? labelPeriode(periode) : null;

  return (
    <MainLayout peranAktif={peranAktif} periodeAktif={periodeAktif}>
      {children}
    </MainLayout>
  );
}
