"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { RotateCcw, UserX } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import type { StatusPeserta } from "@/generated/prisma/enums";
import { aturPesertaKelas, aturStatusPeserta } from "@/app/(main)/admin/master-data/actions";
import { TombolKonfirmasi, TombolTambah } from "@/components/_shared/ActionButtons";
import { STATUS_PESERTA } from "../Classes/class-labels";

export interface BarisPeserta {
  id: number;
  nim: string;
  nama: string;
  angkatan: number;
  prodi: string;
  status: StatusPeserta;
}

const kolom = createColumnHelper<FiturTabel, BarisPeserta>();

export function BagianPeserta({ kelasId, data, hanyaBaca }: { kelasId: number; data: BarisPeserta[]; hanyaBaca: boolean }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("nim", { header: "NIM", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor((p) => String(p.angkatan), { id: "angkatan", header: "Angkatan" }),
        kolom.accessor("prodi", { header: "Program Studi" }),
        kolom.accessor((p) => STATUS_PESERTA[p.status].label, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const { label, varian } = STATUS_PESERTA[row.original.status];
            return <Badge variant={varian}>{label}</Badge>;
          },
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => !hanyaBaca && <div className="flex justify-end"><UbahStatusPeserta peserta={row.original} /></div>,
        }),
      ]),
    [hanyaBaca],
  );

  const aktif = data.filter((p) => p.status === "AKTIF").length;

  return (
    <section aria-labelledby="judul-peserta" className="flex flex-col gap-3">
      <h3 id="judul-peserta" className="type-subtitle-2-semibold text-foreground">
        Peserta kelas{" "}
        <span className="font-normal text-muted-foreground">
          ({aktif} aktif{data.length > aktif ? `, ${data.length - aktif} mundur` : ""})
        </span>
      </h3>
      <TabelData
        label="Peserta kelas"
        kolom={daftarKolom}
        data={data}
        idBaris={(p) => String(p.id)}
        placeholderCari="Cari NIM atau nama"
        pesanKosong="Belum ada peserta."
        aksi={!hanyaBaca && <FormulirPeserta kelasId={kelasId} />}
      />
    </section>
  );
}

function FormulirPeserta({ kelasId }: { kelasId: number }) {
  return (
    <DialogFormulir
      pemicu={<TombolTambah label="Tambah peserta" />}
      judul="Tambah peserta"
      deskripsi="Mahasiswa harus sudah terdaftar di data induk. NIM yang sudah menjadi peserta dilewati."
      aksi={aturPesertaKelas}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="kelasId" value={kelasId} />
          <BidangTeksPanjang
            name="daftarNim"
            label="NIM"
            rows={6}
            className="font-mono"
            defaultValue={nilai("daftarNim", undefined)}
            galat={galat.daftarNim}
            keterangan="Satu NIM per baris, atau pisahkan dengan spasi atau koma. Bisa ditempel langsung dari Excel."
          />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusPeserta({ peserta }: { peserta: BarisPeserta }) {
  return peserta.status === "AKTIF" ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Tandai ${peserta.nama} mundur`} ikon={UserX} berbahaya />}
      judul={`Tandai ${peserta.nama} mundur?`}
      deskripsi="Peserta yang mundur tetap tercatat, tetapi tidak wajib dinilai dan tidak dihitung dalam capaian CPMK dan CPL. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Tandai mundur"
      varian="destructive"
      aksi={() => aturStatusPeserta(peserta.id, "MUNDUR")}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan kembali ${peserta.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${peserta.nama}?`}
      deskripsi="Peserta akan kembali wajib dinilai dan dihitung dalam capaian."
      labelKonfirmasi="Aktifkan"
      aksi={() => aturStatusPeserta(peserta.id, "AKTIF")}
    />
  );
}
