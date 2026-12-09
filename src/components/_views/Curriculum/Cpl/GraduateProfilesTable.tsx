"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";
import { hapusProfilLulusan, simpanProfilLulusan } from "@/app/(main)/curriculum/cpl/actions";

export interface BarisProfilLulusan {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string | null;
  jumlahCpl: number;
}

const kolom = createColumnHelper<FiturTabel, BarisProfilLulusan>();

interface TabelProfilLulusanProps {
  kurikulumId: number;
  bolehTambah: boolean;
  data: BarisProfilLulusan[];
}

export function TabelProfilLulusan({ kurikulumId, bolehTambah, data }: TabelProfilLulusanProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
        kolom.accessor("nama", {
          header: "Nama",
          cell: ({ row }) => (
            <div className="flex max-w-xl flex-col whitespace-normal">
              <span className="font-medium">{row.original.nama}</span>
              {row.original.deskripsi && <span className="text-xs text-muted-foreground">{row.original.deskripsi}</span>}
            </div>
          ),
        }),
        kolom.accessor("jumlahCpl", { header: "CPL Turunan", enableGlobalFilter: false }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirProfilLulusan kurikulumId={kurikulumId} awal={row.original} />
              {row.original.jumlahCpl === 0 && <HapusProfilLulusan profil={row.original} />}
            </div>
          ),
        }),
      ]),
    [kurikulumId],
  );

  return (
    <TabelData
      label="Daftar Profil Lulusan"
      kolom={daftarKolom}
      data={data}
      idBaris={(p) => String(p.id)}
      placeholderCari="Cari kode atau nama profil lulusan"
      pesanKosong="Belum ada Profil Lulusan pada kurikulum ini."
      aksi={bolehTambah && <FormulirProfilLulusan kurikulumId={kurikulumId} />}
    />
  );
}

function FormulirProfilLulusan({ kurikulumId, awal }: { kurikulumId: number; awal?: BarisProfilLulusan }) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.kode}`} /> : <TombolTambah label="Tambah profil lulusan" />}
      judul={awal ? "Ubah profil lulusan" : "Tambah profil lulusan"}
      aksi={simpanProfilLulusan}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <input type="hidden" name="kurikulumId" value={kurikulumId} />
          <BidangIsian
            name="kode"
            label="Kode"
            defaultValue={nilai("kode", awal?.kode)}
            galat={galat.kode}
            keterangan="Unik dalam kurikulum ini, misalnya PL-1."
            maxLength={20}
          />
          <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} maxLength={150} />
          <BidangTeksPanjang
            name="deskripsi"
            label="Deskripsi (opsional)"
            defaultValue={nilai("deskripsi", awal?.deskripsi)}
            galat={galat.deskripsi}
            rows={3}
            maxLength={2000}
          />
        </>
      )}
    </DialogFormulir>
  );
}

function HapusProfilLulusan({ profil }: { profil: BarisProfilLulusan }) {
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Hapus ${profil.kode}`} ikon={Trash2} berbahaya />}
      judul={`Hapus ${profil.kode}?`}
      deskripsi={`${profil.nama} belum menjadi sumber turunan CPL mana pun sehingga dapat dihapus. Penghapusan tercatat di log audit.`}
      labelKonfirmasi="Hapus"
      varian="destructive"
      aksi={() => hapusProfilLulusan(profil.id)}
    />
  );
}
