"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";

import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import type { StatusMahasiswa } from "@/generated/prisma/enums";
import { simpanMahasiswa } from "@/app/(main)/admin/master-data/actions";
import { DialogImpor } from "@/components/_views/Admin/MasterData/ImportDialog";
import { TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisMahasiswa {
  id: number;
  nim: string;
  nama: string;
  angkatan: number;
  status: StatusMahasiswa;
  kurikulumId: number;
  kurikulum: string;
}

const STATUS: Record<StatusMahasiswa, { label: string; varian: "success" | "warning" | "secondary" | "outline" }> = {
  AKTIF: { label: "Aktif", varian: "success" },
  CUTI: { label: "Cuti", varian: "warning" },
  LULUS: { label: "Lulus", varian: "secondary" },
  KELUAR: { label: "Keluar", varian: "outline" },
};
const OPSI_STATUS: OpsiPilihan[] = Object.entries(STATUS).map(([nilai, { label }]) => ({ nilai, label }));

const kolom = createColumnHelper<FiturTabel, BarisMahasiswa>();

export function TabelMahasiswa({ data, opsiKurikulum }: { data: BarisMahasiswa[]; opsiKurikulum: OpsiPilihan[] }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("nim", { header: "NIM", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor((m) => String(m.angkatan), { id: "angkatan", header: "Angkatan" }),
        kolom.accessor("kurikulum", { header: "Kurikulum" }),
        kolom.accessor((m) => STATUS[m.status].label, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const { label, varian } = STATUS[row.original.status];
            return <Badge variant={varian}>{label}</Badge>;
          },
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirMahasiswa awal={row.original} opsiKurikulum={opsiKurikulum} />
            </div>
          ),
        }),
      ]),
    [opsiKurikulum],
  );

  return (
    <TabelData
      label="Daftar mahasiswa"
      kolom={daftarKolom}
      data={data}
      idBaris={(m) => String(m.id)}
      placeholderCari="Cari NIM, nama, angkatan, atau kurikulum"
      pesanKosong="Belum ada mahasiswa."
      aksi={
        <div className="flex flex-wrap gap-2">
          <DialogImpor jenis="mahasiswa" />
          <FormulirMahasiswa opsiKurikulum={opsiKurikulum} />
        </div>
      }
    />
  );
}

function FormulirMahasiswa({ awal, opsiKurikulum }: { awal?: BarisMahasiswa; opsiKurikulum: OpsiPilihan[] }) {
  // Kurikulum nonaktif tidak ditawarkan, kecuali kurikulum mahasiswa ini saat ini.
  const opsi =
    awal && !opsiKurikulum.some((o) => o.nilai === String(awal.kurikulumId))
      ? [...opsiKurikulum, { nilai: String(awal.kurikulumId), label: `${awal.kurikulum} (nonaktif)` }]
      : opsiKurikulum;

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nim} ${awal.nama}`} /> : <TombolTambah label="Tambah mahasiswa" />}
      judul={awal ? "Ubah mahasiswa" : "Tambah mahasiswa"}
      deskripsi="Mahasiswa yang berhenti tidak dihapus; ubah statusnya menjadi Keluar."
      aksi={simpanMahasiswa}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <BidangIsian name="nim" label="NIM" defaultValue={nilai("nim", awal?.nim)} galat={galat.nim} maxLength={20} />
            <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} maxLength={150} />
          </div>
          <BidangPilihan
            name="kurikulumId"
            label="Kurikulum"
            opsi={opsi}
            nilaiAwal={nilai("kurikulumId", awal?.kurikulumId ?? (opsi.length === 1 ? opsi[0]!.nilai : null))}
            galat={galat.kurikulumId}
            keterangan="Program studi mahasiswa mengikuti kurikulum yang dipilih."
            pesanKosong="Belum ada kurikulum aktif. Tambahkan atau aktifkan kurikulum lebih dulu."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <BidangIsian
              name="angkatan"
              label="Angkatan"
              type="number"
              inputMode="numeric"
              min={2000}
              max={2100}
              defaultValue={nilai("angkatan", awal?.angkatan)}
              galat={galat.angkatan}
            />
            <BidangPilihan
              name="status"
              label="Status"
              opsi={OPSI_STATUS}
              nilaiAwal={nilai("status", awal?.status ?? "AKTIF")}
              galat={galat.status}
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}
