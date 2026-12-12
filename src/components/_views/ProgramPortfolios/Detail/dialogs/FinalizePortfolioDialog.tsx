"use client";

import { BadgeCheck } from "lucide-react";

import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { finalkanPortofolioProdi } from "@/app/(main)/program-portfolios/actions";

interface FinalkanPortofolioProps {
  portofolioProdiId: number;
  /** Syarat SRS 8 yang belum terpenuhi; kosong berarti portofolio dapat difinalkan. */
  syarat: string[];
  /** Portofolio Mata Kuliah kontributor yang belum dikunci; bila ada, alasan pengecualian wajib (KF-PPS-18). */
  belumDikunci: string[];
  maksAlasan: number;
}

/**
 * KF-PPS-17, 18: tombol Finalkan untuk Kaprodi; nonaktif beserta daftar syarat yang belum terpenuhi. Dialog
 * meminta alasan pengecualian bila masih ada Portofolio Mata Kuliah kontributor yang belum dikunci.
 */
export function FinalkanPortofolio({ portofolioProdiId, syarat, belumDikunci, maksAlasan }: FinalkanPortofolioProps) {
  const siap = syarat.length === 0;
  const pengecualian = belumDikunci.length > 0;
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={siap ? undefined : "font-medium"}>
          {!siap
            ? `${syarat.length} syarat finalisasi belum terpenuhi.`
            : pengecualian
              ? `Syarat finalisasi terpenuhi; ${belumDikunci.length} Portofolio Mata Kuliah kontributor belum dikunci dan perlu alasan pengecualian.`
              : "Semua syarat finalisasi terpenuhi."}
        </span>
        <DialogFormulir
          pemicu={
            <DialogTrigger render={<Button size="sm" iconStart={<BadgeCheck aria-hidden="true" />} disabled={!siap} />}>
              Finalkan portofolio
            </DialogTrigger>
          }
          judul="Finalkan Portofolio Program Studi?"
          deskripsi="Rekapitulasi capaian CPL dan standar capaian yang berlaku dibekukan, lalu lampiran rekap nilai CPMK dan matriks (XLSX) disimpan ke bagian 8. Setelah difinalkan, seluruh isi portofolio hanya dapat dibaca; pembukaan hanya dapat dilakukan Admin dengan alasan tertulis."
          aksi={finalkanPortofolioProdi}
          labelSimpan="Finalkan"
        >
          {({ galat, nilai }) => (
            <>
              <input type="hidden" name="portofolioProdiId" value={portofolioProdiId} />
              {pengecualian && (
                <>
                  <div className="flex flex-col gap-1 text-sm">
                    <p className="font-medium">Portofolio Mata Kuliah kontributor yang belum dikunci</p>
                    <ul className="flex list-disc flex-col gap-0.5 pl-5 text-muted-foreground">
                      {belumDikunci.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                    <p className="text-muted-foreground">Nilainya tidak masuk rekapitulasi yang dibekukan.</p>
                  </div>
                  <BidangTeksPanjang
                    name="alasanPengecualian"
                    label="Alasan pengecualian"
                    defaultValue={nilai("alasanPengecualian")}
                    galat={galat.alasanPengecualian}
                    rows={4}
                    maxLength={maksAlasan}
                    placeholder="Misalnya: nilai mata kuliah ini baru tersedia semester depan, sedangkan portofolio dibutuhkan untuk asesmen lapangan."
                    required
                  />
                </>
              )}
            </>
          )}
        </DialogFormulir>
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
