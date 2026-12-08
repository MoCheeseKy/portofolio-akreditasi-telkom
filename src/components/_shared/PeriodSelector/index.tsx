"use client";

import type { OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { PilihParameterUrl } from "@/components/_shared/UrlParamSelector";

/** Penyaring periode lewat parameter URL `?periode=`, agar tautan dapat dibagikan. */
export function PilihPeriode({ periodeId, opsi }: { periodeId: number | null; opsi: OpsiPilihan[] }) {
  return <PilihParameterUrl parameter="periode" nilai={periodeId} opsi={opsi} label="Periode akademik" placeholder="Pilih periode" />;
}
