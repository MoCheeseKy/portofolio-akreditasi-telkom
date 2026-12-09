"use client";

import { LockOpen } from "lucide-react";

import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { bukaFinalPortofolioProdi } from "@/app/(main)/program-portfolios/actions";

/** KF-PDK-03: Admin membuka Portofolio Program Studi yang sudah difinalkan dengan alasan tertulis. */
export function BukaFinalPortofolio({ portofolioProdiId, maksAlasan }: { portofolioProdiId: number; maksAlasan: number }) {
  return (
    <DialogFormulir
      pemicu={
        <DialogTrigger render={<Button variant="outline" size="sm" iconStart={<LockOpen aria-hidden="true" />} />}>Buka finalisasi</DialogTrigger>
      }
      judul="Buka finalisasi Portofolio Program Studi"
      deskripsi="Status portofolio kembali Draf sehingga Kaprodi dapat mengubah isinya dan memfinalkan ulang. Salinan beku rekapitulasi CPL dilepas dan lampiran bangkitan Sistem dihapus; keduanya dibuat ulang saat difinalkan kembali. Alasan tercatat di log audit."
      aksi={bukaFinalPortofolioProdi}
      labelSimpan="Buka finalisasi"
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioProdiId" value={portofolioProdiId} />
          <BidangTeksPanjang
            name="alasan"
            label="Alasan pembukaan"
            defaultValue={nilai("alasan")}
            galat={galat.alasan}
            rows={4}
            maxLength={maksAlasan}
            placeholder="Misalnya: Portofolio Mata Kuliah IF1201 baru dikunci dan perlu masuk rekapitulasi."
            required
          />
        </>
      )}
    </DialogFormulir>
  );
}
