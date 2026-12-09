"use client";

import { SuntingTeks } from "@/components/_shared/InlineTextEditor";
import { simpanAnalisisMk, simpanCatatanKelas } from "@/app/(main)/course-portfolios/[id]/actions";

interface SuntingAnalisisProps {
  /** `kelas`: catatan dosen pengampu; `mk`: analisis singkat Koordinator (KF-PMK-11). */
  jenis: "kelas" | "mk";
  id: number;
  label: string;
  /** Teks tersimpan saat halaman dibuka. */
  nilaiAwal: string | null;
  maks: number;
  petunjuk?: string;
}

/** Penyunting catatan analisis pada bagian 4 Portofolio Mata Kuliah. */
export function SuntingAnalisis({ jenis, id, ...props }: SuntingAnalisisProps) {
  return jenis === "kelas" ? (
    <SuntingTeks {...props} kunciGalat="catatan" simpan={(catatan, catatanSebelum) => simpanCatatanKelas({ kelasId: id, catatan, catatanSebelum })} />
  ) : (
    <SuntingTeks
      {...props}
      kunciGalat="analisis"
      simpan={(analisis, analisisSebelum) => simpanAnalisisMk({ portofolioMkId: id, analisis, analisisSebelum })}
    />
  );
}
