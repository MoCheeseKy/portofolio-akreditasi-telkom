"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import type { SifatMk } from "@/generated/prisma/enums";
import { aktifkanMataKuliah, nonaktifkanMataKuliah, simpanMataKuliah } from "@/app/(main)/admin/master-data/actions";
import { DialogImpor } from "@/components/_views/Admin/MasterData/ImportDialog";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisMataKuliah {
  id: number;
  kode: string;
  nama: string;
  sks: number;
  semesterKe: number;
  sifat: SifatMk;
  aktif: boolean;
  kurikulumId: number;
  kurikulum: string;
}

const LABEL_SIFAT: Record<SifatMk, string> = { WAJIB: "Wajib", PILIHAN: "Pilihan" };
const OPSI_SIFAT: OpsiPilihan[] = Object.entries(LABEL_SIFAT).map(([nilai, label]) => ({ nilai, label }));

const kolom = createColumnHelper<FiturTabel, BarisMataKuliah>();

export function TabelMataKuliah({ data, opsiKurikulum }: { data: BarisMataKuliah[]; opsiKurikulum: OpsiPilihan[] }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor("sks", { header: "SKS", enableGlobalFilter: false }),
        kolom.accessor("semesterKe", { header: "Semester", enableGlobalFilter: false }),
        kolom.accessor((mk) => LABEL_SIFAT[mk.sifat], { id: "sifat", header: "Sifat" }),
        kolom.accessor("kurikulum", { header: "Kurikulum" }),
        kolom.accessor((mk) => (mk.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirMataKuliah awal={row.original} opsiKurikulum={opsiKurikulum} />
              <UbahStatusMataKuliah mataKuliah={row.original} />
            </div>
          ),
        }),
      ]),
    [opsiKurikulum],
  );

  return (
    <TabelData
      label="Daftar mata kuliah"
      kolom={daftarKolom}
      data={data}
      idBaris={(mk) => String(mk.id)}
      placeholderCari="Cari kode, nama, atau kurikulum"
      pesanKosong="Belum ada mata kuliah."
      aksi={
        <div className="flex flex-wrap gap-2">
          <DialogImpor jenis="mata-kuliah" />
          <FormulirMataKuliah opsiKurikulum={opsiKurikulum} />
        </div>
      }
    />
  );
}

function FormulirMataKuliah({ awal, opsiKurikulum }: { awal?: BarisMataKuliah; opsiKurikulum: OpsiPilihan[] }) {
  // Kurikulum nonaktif tidak ditawarkan, kecuali yang sedang dipakai mata kuliah ini.
  const opsi =
    awal && !opsiKurikulum.some((o) => o.nilai === String(awal.kurikulumId))
      ? [...opsiKurikulum, { nilai: String(awal.kurikulumId), label: `${awal.kurikulum} (nonaktif)` }]
      : opsiKurikulum;

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.kode} ${awal.nama}`} /> : <TombolTambah label="Tambah mata kuliah" />}
      judul={awal ? "Ubah mata kuliah" : "Tambah mata kuliah"}
      aksi={simpanMataKuliah}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangPilihan
            name="kurikulumId"
            label="Kurikulum"
            opsi={opsi}
            nilaiAwal={nilai("kurikulumId", awal?.kurikulumId ?? (opsi.length === 1 ? opsi[0]!.nilai : null))}
            galat={galat.kurikulumId}
            keterangan={awal ? "Kurikulum hanya dapat diubah selama mata kuliah belum memiliki CPMK atau kelas." : undefined}
            pesanKosong="Belum ada kurikulum aktif. Tambahkan atau aktifkan kurikulum lebih dulu."
          />
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <BidangIsian
              name="kode"
              label="Kode"
              defaultValue={nilai("kode", awal?.kode)}
              galat={galat.kode}
              keterangan="Unik dalam satu kurikulum."
              maxLength={20}
            />
            <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} maxLength={150} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <BidangIsian
              name="sks"
              label="SKS"
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              defaultValue={nilai("sks", awal?.sks)}
              galat={galat.sks}
            />
            <BidangIsian
              name="semesterKe"
              label="Semester"
              type="number"
              inputMode="numeric"
              min={1}
              max={14}
              defaultValue={nilai("semesterKe", awal?.semesterKe)}
              galat={galat.semesterKe}
            />
            <BidangPilihan
              name="sifat"
              label="Sifat"
              opsi={OPSI_SIFAT}
              nilaiAwal={nilai("sifat", awal?.sifat ?? "WAJIB")}
              galat={galat.sifat}
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusMataKuliah({ mataKuliah }: { mataKuliah: BarisMataKuliah }) {
  const nama = `${mataKuliah.kode} ${mataKuliah.nama}`;
  return mataKuliah.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${nama}?`}
      deskripsi="Mata kuliah nonaktif tetap tersimpan beserta CPMK, kelas, dan portofolionya, tetapi tidak dipakai untuk data baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanMataKuliah(mataKuliah.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${nama}?`}
      deskripsi="Mata kuliah akan dapat dipakai lagi untuk data baru. Kurikulumnya harus aktif."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanMataKuliah(mataKuliah.id)}
    />
  );
}
