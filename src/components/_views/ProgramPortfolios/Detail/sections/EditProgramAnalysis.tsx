"use client";

import { SuntingTeks } from "@/components/_shared/InlineTextEditor";
import { simpanAnalisisProdi, simpanKesimpulanProdi } from "@/app/(main)/program-portfolios/actions";

/** KF-PPS-10: penyunting penyebab utama atau keterangan tambahan pada bagian 5 Portofolio Program Studi. */
export function SuntingAnalisisProdi({
  portofolioProdiId,
  bidang,
  ...props
}: {
  portofolioProdiId: number;
  bidang: "penyebabUtama" | "keteranganTambahan";
  label: string;
  nilaiAwal: string | null;
  maks: number;
  petunjuk?: string;
}) {
  return (
    <SuntingTeks {...props} kunciGalat="teks" simpan={(teks, teksSebelum) => simpanAnalisisProdi({ portofolioProdiId, bidang, teks, teksSebelum })} />
  );
}

/** KF-PPS-13: penyunting kesimpulan umum bagian 7, diisi awal dengan kalimat bangkitan AB-13. */
export function SuntingKesimpulanProdi({
  portofolioProdiId,
  ...props
}: {
  portofolioProdiId: number;
  label: string;
  nilaiAwal: string | null;
  maks: number;
  petunjuk?: string;
  usulan: string;
}) {
  return (
    <SuntingTeks
      {...props}
      kunciGalat="teks"
      labelUsulan="Pakai kalimat bangkitan"
      simpan={(teks, teksSebelum) => simpanKesimpulanProdi({ portofolioProdiId, teks, teksSebelum })}
    />
  );
}
