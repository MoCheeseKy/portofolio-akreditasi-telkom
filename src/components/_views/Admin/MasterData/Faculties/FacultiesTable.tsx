"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { aktifkanFakultas, nonaktifkanFakultas, simpanFakultas } from "@/app/(main)/admin/master-data/actions";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisFakultas {
  id: number;
  kode: string;
  nama: string;
  aktif: boolean;
  perguruanTinggiId: number;
  perguruanTinggi: string;
  jumlahProdi: number;
}

interface TabelFakultasProps {
  data: BarisFakultas[];
  opsiPerguruanTinggi: OpsiPilihan[];
  /** Menambah fakultas hanya untuk Admin seluruh data. */
  bolehTambah: boolean;
}

const kolom = createColumnHelper<FiturTabel, BarisFakultas>();

export function TabelFakultas({ data, opsiPerguruanTinggi, bolehTambah }: TabelFakultasProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor("perguruanTinggi", { header: "Perguruan Tinggi" }),
        kolom.accessor("jumlahProdi", { header: "Program Studi", enableGlobalFilter: false }),
        kolom.accessor((f) => (f.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirFakultas awal={row.original} opsiPerguruanTinggi={opsiPerguruanTinggi} />
              <UbahStatusFakultas fakultas={row.original} />
            </div>
          ),
        }),
      ]),
    [opsiPerguruanTinggi],
  );

  return (
    <TabelData
      label="Daftar fakultas"
      kolom={daftarKolom}
      data={data}
      idBaris={(f) => String(f.id)}
      placeholderCari="Cari kode atau nama fakultas"
      pesanKosong="Belum ada fakultas."
      aksi={bolehTambah && <FormulirFakultas opsiPerguruanTinggi={opsiPerguruanTinggi} />}
    />
  );
}

function FormulirFakultas({ awal, opsiPerguruanTinggi }: { awal?: BarisFakultas; opsiPerguruanTinggi: OpsiPilihan[] }) {
  // Perguruan tinggi nonaktif tidak ditawarkan, kecuali yang sedang dipakai fakultas ini.
  const opsi =
    awal && !opsiPerguruanTinggi.some((o) => o.nilai === String(awal.perguruanTinggiId))
      ? [...opsiPerguruanTinggi, { nilai: String(awal.perguruanTinggiId), label: `${awal.perguruanTinggi} (nonaktif)` }]
      : opsiPerguruanTinggi;
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label="Tambah fakultas" />}
      judul={awal ? "Ubah fakultas" : "Tambah fakultas"}
      aksi={simpanFakultas}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangPilihan
            name="perguruanTinggiId"
            label="Perguruan tinggi"
            opsi={opsi}
            nilaiAwal={nilai("perguruanTinggiId", awal?.perguruanTinggiId ?? (opsi.length === 1 ? opsi[0]!.nilai : null))}
            galat={galat.perguruanTinggiId}
            pesanKosong="Belum ada perguruan tinggi aktif. Tambahkan atau aktifkan perguruan tinggi lebih dulu."
          />
          <BidangIsian
            name="kode"
            label="Kode"
            defaultValue={nilai("kode", awal?.kode)}
            galat={galat.kode}
            keterangan="Huruf kapital, angka, atau tanda hubung; misalnya FIF."
            maxLength={20}
          />
          <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} maxLength={150} />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusFakultas({ fakultas }: { fakultas: BarisFakultas }) {
  return fakultas.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${fakultas.nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${fakultas.nama}?`}
      deskripsi="Fakultas nonaktif tetap tersimpan beserta riwayatnya, tetapi tidak dapat dipilih untuk program studi baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanFakultas(fakultas.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${fakultas.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${fakultas.nama}?`}
      deskripsi="Fakultas akan dapat dipilih lagi untuk program studi baru. Perguruan tingginya harus aktif."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanFakultas(fakultas.id)}
    />
  );
}
