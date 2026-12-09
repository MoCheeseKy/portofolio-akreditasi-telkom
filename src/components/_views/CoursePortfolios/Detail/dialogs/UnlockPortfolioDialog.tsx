"use client";

import { LockOpen } from "lucide-react";

import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { bukaKunciPortofolioMk } from "@/app/(main)/course-portfolios/[id]/actions";

/** KF-PDK-03: Admin membuka kunci Portofolio Mata Kuliah dengan alasan tertulis. */
export function BukaKunciPortofolio({ portofolioMkId, maksAlasan }: { portofolioMkId: number; maksAlasan: number }) {
  return (
    <DialogFormulir
      pemicu={<DialogTrigger render={<Button variant="outline" size="sm" iconStart={<LockOpen aria-hidden="true" />} />}>Buka kunci</DialogTrigger>}
      judul="Buka kunci Portofolio Mata Kuliah"
      deskripsi="Status portofolio kembali Draf dan nilai semua kelas kembali Diajukan sehingga Koordinator Mata Kuliah perlu memverifikasi dan mengunci ulang. Salinan beku hasil perhitungan dilepas dan dokumen bangkitan Sistem dihapus; keduanya dibuat ulang saat dikunci kembali. Alasan tercatat di log audit."
      aksi={bukaKunciPortofolioMk}
      labelSimpan="Buka kunci"
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioMkId" value={portofolioMkId} />
          <BidangTeksPanjang
            name="alasan"
            label="Alasan pembukaan kunci"
            defaultValue={nilai("alasan")}
            galat={galat.alasan}
            rows={4}
            maxLength={maksAlasan}
            placeholder="Misalnya: nilai kelas IF-48-02 salah input dan perlu diperbaiki."
            required
          />
        </>
      )}
    </DialogFormulir>
  );
}
