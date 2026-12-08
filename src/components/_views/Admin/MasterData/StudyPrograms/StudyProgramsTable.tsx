"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import type { Jenjang } from "@/generated/prisma/enums";
import { aktifkanProdi, nonaktifkanProdi, simpanProdi } from "@/app/(main)/admin/master-data/actions";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisProdi {
  id: number;
  kode: string;
  nama: string;
  jenjang: Jenjang;
  aktif: boolean;
  fakultasId: number;
  fakultas: string;
}

const OPSI_JENJANG: OpsiPilihan[] = (["D3", "D4", "S1", "S2", "S3"] satisfies Jenjang[]).map((j) => ({ nilai: j, label: j }));

const kolom = createColumnHelper<FiturTabel, BarisProdi>();

export function TabelProdi({ data, opsiFakultas }: { data: BarisProdi[]; opsiFakultas: OpsiPilihan[] }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor("jenjang", { header: "Jenjang" }),
        kolom.accessor("fakultas", { header: "Fakultas" }),
        kolom.accessor((p) => (p.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirProdi awal={row.original} opsiFakultas={opsiFakultas} />
              <UbahStatusProdi prodi={row.original} />
            </div>
          ),
        }),
      ]),
    [opsiFakultas],
  );

  return (
    <TabelData
      label="Daftar program studi"
      kolom={daftarKolom}
      data={data}
      idBaris={(p) => String(p.id)}
      placeholderCari="Cari kode, nama, atau fakultas"
      pesanKosong="Belum ada program studi."
      aksi={<FormulirProdi opsiFakultas={opsiFakultas} />}
    />
  );
}

function FormulirProdi({ awal, opsiFakultas }: { awal?: BarisProdi; opsiFakultas: OpsiPilihan[] }) {
  // Fakultas asal tetap dapat dipilih walau sudah nonaktif, agar data lama dapat disimpan ulang.
  const opsi =
    awal && !opsiFakultas.some((o) => o.nilai === String(awal.fakultasId))
      ? [...opsiFakultas, { nilai: String(awal.fakultasId), label: `${awal.fakultas} (nonaktif)` }]
      : opsiFakultas;

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label="Tambah program studi" />}
      judul={awal ? "Ubah program studi" : "Tambah program studi"}
      aksi={simpanProdi}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangPilihan
            name="fakultasId"
            label="Fakultas"
            opsi={opsi}
            nilaiAwal={nilai("fakultasId", awal?.fakultasId ?? (opsi.length === 1 ? opsi[0]!.nilai : null))}
            galat={galat.fakultasId}
            pesanKosong="Belum ada fakultas aktif. Tambahkan atau aktifkan fakultas lebih dulu."
          />
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <BidangIsian
              name="kode"
              label="Kode"
              defaultValue={nilai("kode", awal?.kode)}
              galat={galat.kode}
              keterangan="Misalnya S1-IF."
              maxLength={20}
            />
            <BidangPilihan name="jenjang" label="Jenjang" opsi={OPSI_JENJANG} nilaiAwal={nilai("jenjang", awal?.jenjang)} galat={galat.jenjang} />
          </div>
          <BidangIsian
            name="nama"
            label="Nama"
            defaultValue={nilai("nama", awal?.nama)}
            galat={galat.nama}
            keterangan="Tulis lengkap dengan jenjang, misalnya S1 Informatika; nama ini tampil di portofolio dan pengalih peran."
            maxLength={150}
          />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusProdi({ prodi }: { prodi: BarisProdi }) {
  return prodi.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${prodi.nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${prodi.nama}?`}
      deskripsi="Program studi nonaktif tetap tersimpan beserta kurikulum dan portofolionya, tetapi tidak dipakai untuk data baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanProdi(prodi.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${prodi.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${prodi.nama}?`}
      deskripsi="Program studi akan dapat dipakai lagi untuk data baru."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanProdi(prodi.id)}
    />
  );
}
