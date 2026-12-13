"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { kunciPortofolioMk } from "@/app/(main)/course-portfolios/[id]/actions";

interface KunciPortofolioProps {
  portofolioMkId: number;
  /** Syarat SRS 8 yang belum terpenuhi; kosong berarti portofolio dapat dikunci. */
  syarat: string[];
}

/**
 * KF-PMK-19: tombol Kunci portofolio untuk Koordinator; nonaktif beserta daftar syarat yang belum terpenuhi
 * (SRS 9.1). Susunan elemen tetap sama apa pun isi `syarat`, agar dialog yang sedang terbuka tetap menampilkan
 * alasan penolakan server ketika halaman dimuat ulang dengan syarat terbaru.
 */
export function KunciPortofolio({ portofolioMkId, syarat }: KunciPortofolioProps) {
  const router = useRouter();
  const siap = syarat.length === 0;
  const kunci = async () => {
    const hasil = await kunciPortofolioMk({ portofolioMkId });
    // Ditolak karena isi berubah sejak halaman dibuka: perbarui daftar syarat di balik dialog.
    if (!hasil.ok && hasil.kode === "SYARAT_BELUM_TERPENUHI") router.refresh();
    return hasil;
  };
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={siap ? undefined : "font-medium"}>
          {siap ? "Semua syarat penguncian terpenuhi." : `${syarat.length} syarat penguncian belum terpenuhi.`}
        </span>
        <KonfirmasiAksi
          pemicu={
            <AlertDialogTrigger render={<Button size="sm" iconStart={<Lock aria-hidden="true" />} disabled={!siap} />}>
              Kunci portofolio
            </AlertDialogTrigger>
          }
          judul="Kunci Portofolio Mata Kuliah?"
          deskripsi="Hasil perhitungan, bobot CPMK, serta batas nilai dan standar capaian yang berlaku akan dibekukan, lalu daftar nilai dan rekap nilai CPMK (XLSX) serta PDF portofolio dibangkitkan ke bagian 6. Setelah dikunci, seluruh isi portofolio hanya dapat dibaca; pembukaan kunci hanya dapat dilakukan Admin dengan alasan tertulis."
          labelKonfirmasi="Kunci"
          aksi={kunci}
        />
      </div>
      {!siap && (
        <details className="group">
          <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">
            <span className="group-open:hidden">Tampilkan rincian</span>
            <span className="hidden group-open:inline">Sembunyikan rincian</span>
          </summary>
          <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
            {syarat.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
