"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/data/konfirmasi-aksi";
import { TabelData, type FiturTabel } from "@/components/data/tabel-data";
import { BidangIsian } from "@/components/formulir/bidang-isian";
import { DialogFormulir } from "@/components/formulir/dialog-formulir";
import { aktifkanPerguruanTinggi, nonaktifkanPerguruanTinggi, simpanPerguruanTinggi } from "../actions";
import { LencanaAktif } from "../_komponen/lencana-status";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "../_komponen/tombol";

export interface BarisPerguruanTinggi {
  id: number;
  nama: string;
  alamat: string | null;
  aktif: boolean;
  jumlahFakultas: number;
}

const kolom = createColumnHelper<FiturTabel, BarisPerguruanTinggi>();

export function TabelPerguruanTinggi({ data, bolehUbah }: { data: BarisPerguruanTinggi[]; bolehUbah: boolean }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("nama", { header: "Nama", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor((pt) => pt.alamat ?? "", {
          id: "alamat",
          header: "Alamat",
          cell: (info) => info.getValue() || <span className="text-muted-foreground">–</span>,
        }),
        kolom.accessor("jumlahFakultas", { header: "Fakultas", enableGlobalFilter: false }),
        kolom.accessor((pt) => (pt.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) =>
            bolehUbah && (
              <div className="flex items-center justify-end gap-1">
                <FormulirPerguruanTinggi awal={row.original} />
                <UbahStatusPerguruanTinggi pt={row.original} />
              </div>
            ),
        }),
      ]),
    [bolehUbah],
  );

  return (
    <TabelData
      label="Daftar perguruan tinggi"
      kolom={daftarKolom}
      data={data}
      idBaris={(pt) => String(pt.id)}
      placeholderCari="Cari nama atau alamat"
      pesanKosong="Belum ada perguruan tinggi."
      aksi={bolehUbah && <FormulirPerguruanTinggi />}
    />
  );
}

function FormulirPerguruanTinggi({ awal }: { awal?: BarisPerguruanTinggi }) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label="Tambah perguruan tinggi" />}
      judul={awal ? "Ubah perguruan tinggi" : "Tambah perguruan tinggi"}
      deskripsi="Identitas perguruan tinggi tampil pada sampul Portofolio Program Studi."
      aksi={simpanPerguruanTinggi}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} required maxLength={150} />
          <BidangIsian
            name="alamat"
            label="Alamat"
            defaultValue={nilai("alamat", awal?.alamat)}
            galat={galat.alamat}
            maxLength={1000}
          />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusPerguruanTinggi({ pt }: { pt: BarisPerguruanTinggi }) {
  return pt.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${pt.nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${pt.nama}?`}
      deskripsi="Perguruan tinggi nonaktif tetap tersimpan beserta fakultas dan riwayatnya, tetapi tidak dapat dipilih untuk fakultas baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanPerguruanTinggi(pt.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${pt.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${pt.nama}?`}
      deskripsi="Perguruan tinggi akan dapat dipilih lagi untuk fakultas baru."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanPerguruanTinggi(pt.id)}
    />
  );
}
