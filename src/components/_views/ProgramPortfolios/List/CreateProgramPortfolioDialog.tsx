"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { BidangPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir, type BantuanFormulir } from "@/components/_shared/FormDialog";
import { DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { buatPortofolioProdi } from "@/app/(main)/program-portfolios/actions";

export interface OpsiBuat {
  kurikulum: { id: number; kode: string; nama: string; aktif: boolean; angkatan: number[] }[];
  periode: { id: number; label: string; aktif: boolean }[];
}

/** KF-PPS-01: dialog pembuatan Portofolio Program Studi; pilihan angkatan mengikuti kurikulum yang dipilih. */
export function BuatPortofolioProdi({ opsi }: { opsi: OpsiBuat }) {
  const router = useRouter();
  return (
    <DialogFormulir
      pemicu={<DialogTrigger render={<Button iconStart={<Plus aria-hidden="true" />} />}>Buat portofolio</DialogTrigger>}
      judul="Buat Portofolio Program Studi"
      deskripsi="Satu portofolio untuk satu angkatan pada satu kurikulum dan satu periode pelaporan. Capaian CPL dihitung dari Portofolio Mata Kuliah yang sudah dikunci."
      labelSimpan="Buat"
      aksi={async (sebelumnya, formData) => {
        const hasil = await buatPortofolioProdi(sebelumnya, formData);
        if (hasil.ok) router.push(`/program-portfolios/${hasil.data.id}`);
        return hasil;
      }}
    >
      {(bantuan) => <Isian opsi={opsi} bantuan={bantuan} />}
    </DialogFormulir>
  );
}

function Isian({ opsi, bantuan }: { opsi: OpsiBuat; bantuan: BantuanFormulir }) {
  const awal = bantuan.nilai("kurikulumId", opsi.kurikulum.find((k) => k.aktif)?.id ?? opsi.kurikulum[0]?.id);
  const [kurikulumId, setKurikulumId] = useState(awal ?? "");
  const angkatan = opsi.kurikulum.find((k) => String(k.id) === kurikulumId)?.angkatan ?? [];
  return (
    <>
      <BidangPilihan
        name="kurikulumId"
        label="Kurikulum"
        opsi={opsi.kurikulum.map((k) => ({ nilai: String(k.id), label: `${k.kode} · ${k.nama}${k.aktif ? "" : " (nonaktif)"}` }))}
        nilaiAwal={awal}
        galat={bantuan.galat.kurikulumId}
        pesanKosong="Program studi Anda belum memiliki kurikulum."
        onUbah={setKurikulumId}
      />
      <BidangPilihan
        key={kurikulumId}
        name="angkatan"
        label="Angkatan"
        opsi={angkatan.map((a) => ({ nilai: String(a), label: String(a) }))}
        nilaiAwal={kurikulumId === awal ? bantuan.nilai("angkatan") : undefined}
        galat={bantuan.galat.angkatan}
        keterangan="Hanya angkatan yang memiliki mahasiswa pada kurikulum ini."
        pesanKosong="Belum ada mahasiswa pada kurikulum ini. Minta Admin mengimpor data mahasiswa."
      />
      <BidangPilihan
        name="periodeAkademikId"
        label="Periode pelaporan"
        opsi={opsi.periode.map((p) => ({ nilai: String(p.id), label: `${p.label}${p.aktif ? " (aktif)" : ""}` }))}
        nilaiAwal={bantuan.nilai("periodeAkademikId", opsi.periode.find((p) => p.aktif)?.id ?? opsi.periode[0]?.id)}
        galat={bantuan.galat.periodeAkademikId}
        keterangan="Hanya periode yang belum ditutup."
        pesanKosong="Tidak ada periode yang belum ditutup."
      />
    </>
  );
}
