"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import type { HasilAksi } from "@/lib/action-result";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

/** Baris data referensi bernama dengan status aktif (metode pembelajaran, teknik asesmen). */
export interface BarisReferensi {
  id: number;
  nama: string;
  aktif: boolean;
  jumlahPemakaian: number;
}

export interface KonfigurasiReferensi {
  /** Nama jenis dalam huruf kecil, misalnya "metode pembelajaran". */
  jenis: string;
  /** Judul kolom jumlah pemakaian, misalnya "CPMK". */
  labelPemakaian: string;
  contohNama: string;
  deskripsiFormulir: string;
  /** Akibat penonaktifan bagi pemakai, ditampilkan pada konfirmasi. */
  akibatNonaktif: string;
}

interface TabelReferensiProps {
  data: BarisReferensi[];
  bolehUbah: boolean;
  konfigurasi: KonfigurasiReferensi;
  simpan: (sebelumnya: unknown, formData: FormData) => Promise<HasilAksi<null>>;
  nonaktifkan: (id: number) => Promise<HasilAksi<null>>;
  aktifkan: (id: number) => Promise<HasilAksi<null>>;
}

const kolom = createColumnHelper<FiturTabel, BarisReferensi>();

const hurufAwalKapital = (teks: string) => teks.charAt(0).toUpperCase() + teks.slice(1);

export function TabelReferensi({ data, bolehUbah, konfigurasi, simpan, nonaktifkan, aktifkan }: TabelReferensiProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("nama", { header: "Nama", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("jumlahPemakaian", { header: konfigurasi.labelPemakaian, enableGlobalFilter: false }),
        kolom.accessor((r) => (r.aktif ? "Aktif" : "Nonaktif"), {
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
                <FormulirReferensi konfigurasi={konfigurasi} simpan={simpan} awal={row.original} />
                <UbahStatusReferensi konfigurasi={konfigurasi} baris={row.original} nonaktifkan={nonaktifkan} aktifkan={aktifkan} />
              </div>
            ),
        }),
      ]),
    [bolehUbah, konfigurasi, simpan, nonaktifkan, aktifkan],
  );

  return (
    <TabelData
      label={`Daftar ${konfigurasi.jenis}`}
      kolom={daftarKolom}
      data={data}
      idBaris={(r) => String(r.id)}
      placeholderCari="Cari nama"
      pesanKosong={`Belum ada ${konfigurasi.jenis}.`}
      aksi={bolehUbah && <FormulirReferensi konfigurasi={konfigurasi} simpan={simpan} />}
    />
  );
}

interface FormulirReferensiProps {
  konfigurasi: KonfigurasiReferensi;
  simpan: TabelReferensiProps["simpan"];
  awal?: BarisReferensi;
}

function FormulirReferensi({ konfigurasi, simpan, awal }: FormulirReferensiProps) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label={`Tambah ${konfigurasi.jenis}`} />}
      judul={`${awal ? "Ubah" : "Tambah"} ${konfigurasi.jenis}`}
      deskripsi={konfigurasi.deskripsiFormulir}
      aksi={simpan}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangIsian
            name="nama"
            label="Nama"
            defaultValue={nilai("nama", awal?.nama)}
            galat={galat.nama}
            placeholder={konfigurasi.contohNama}
            required
            maxLength={100}
          />
        </>
      )}
    </DialogFormulir>
  );
}

interface UbahStatusReferensiProps {
  konfigurasi: KonfigurasiReferensi;
  baris: BarisReferensi;
  nonaktifkan: TabelReferensiProps["nonaktifkan"];
  aktifkan: TabelReferensiProps["aktifkan"];
}

function UbahStatusReferensi({ konfigurasi, baris, nonaktifkan, aktifkan }: UbahStatusReferensiProps) {
  return baris.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${baris.nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${baris.nama}?`}
      deskripsi={`${hurufAwalKapital(konfigurasi.jenis)} nonaktif tetap tersimpan. ${konfigurasi.akibatNonaktif} Anda dapat mengaktifkannya kembali.`}
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkan(baris.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${baris.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${baris.nama}?`}
      deskripsi={`${hurufAwalKapital(konfigurasi.jenis)} ini akan dapat dipilih lagi.`}
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkan(baris.id)}
    />
  );
}
