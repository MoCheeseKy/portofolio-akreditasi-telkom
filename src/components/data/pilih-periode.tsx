"use client";

import type { OpsiPilihan } from "@/components/formulir/bidang-pilihan";
import { PilihParameterUrl } from "./pilih-parameter-url";

/** Penyaring periode lewat parameter URL `?periode=`, agar tautan dapat dibagikan. */
export function PilihPeriode({ periodeId, opsi }: { periodeId: number | null; opsi: OpsiPilihan[] }) {
  return <PilihParameterUrl parameter="periode" nilai={periodeId} opsi={opsi} label="Periode akademik" placeholder="Pilih periode" />;
}
