"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { aktifkanKurikulum, nonaktifkanKurikulum, simpanKurikulum } from "@/app/(main)/admin/master-data/actions";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisKurikulum {
  id: number;
  kode: string;
  nama: string;
  tahunPenerapan: number;
  aktif: boolean;
  prodiId: number;
  prodi: string;
  jumlahMataKuliah: number;
}

const kolom = createColumnHelper<FiturTabel, BarisKurikulum>();

/** Nama kurikulum lengkap dengan program studinya, karena nama kurikulum dapat sama antarprodi. */
const namaLengkap = (k: BarisKurikulum) => `${k.nama} (${k.prodi})`;

export function TabelKurikulum({ data, opsiProdi }: { data: BarisKurikulum[]; opsiProdi: OpsiPilihan[] }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("prodi", { header: "Program Studi" }),
        kolom.accessor("tahunPenerapan", { header: "Tahun Penerapan" }),
        kolom.accessor("jumlahMataKuliah", { header: "Mata Kuliah", enableGlobalFilter: false }),
        kolom.accessor((k) => (k.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirKurikulum awal={row.original} opsiProdi={opsiProdi} />
              <UbahStatusKurikulum kurikulum={row.original} />
            </div>
          ),
        }),
      ]),
    [opsiProdi],
  );

  return (
    <TabelData
      label="Daftar kurikulum"
      kolom={daftarKolom}
      data={data}
      idBaris={(k) => String(k.id)}
      placeholderCari="Cari kode, nama kurikulum, atau program studi"
      pesanKosong="Belum ada kurikulum."
      aksi={<FormulirKurikulum opsiProdi={opsiProdi} />}
    />
  );
}

function FormulirKurikulum({ awal, opsiProdi }: { awal?: BarisKurikulum; opsiProdi: OpsiPilihan[] }) {
  // Program studi nonaktif tidak ditawarkan, kecuali yang sedang dipakai kurikulum ini.
  const opsi =
    awal && !opsiProdi.some((o) => o.nilai === String(awal.prodiId))
      ? [...opsiProdi, { nilai: String(awal.prodiId), label: `${awal.prodi} (nonaktif)` }]
      : opsiProdi;

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${namaLengkap(awal)}`} /> : <TombolTambah label="Tambah kurikulum" />}
      judul={awal ? "Ubah kurikulum" : "Tambah kurikulum"}
      deskripsi={awal ? undefined : "Kurikulum baru mendapat parameter penilaian bawaan (S = 75%, T = 60) yang dapat diubah kemudian."}
      aksi={simpanKurikulum}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangPilihan
            name="prodiId"
            label="Program studi"
            opsi={opsi}
            nilaiAwal={nilai("prodiId", awal?.prodiId ?? (opsi.length === 1 ? opsi[0]!.nilai : null))}
            galat={galat.prodiId}
            pesanKosong="Belum ada program studi aktif. Tambahkan atau aktifkan program studi lebih dulu."
          />
          <BidangIsian
            name="kode"
            label="Kode"
            defaultValue={nilai("kode", awal?.kode)}
            galat={galat.kode}
            keterangan="Kunci impor kolom kode_kurikulum, misalnya IF-2024. Unik di seluruh perguruan tinggi."
            maxLength={20}
          />
          <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
            <BidangIsian
              name="nama"
              label="Nama"
              defaultValue={nilai("nama", awal?.nama)}
              galat={galat.nama}
              keterangan="Misalnya Kurikulum 2024."
              maxLength={100}
            />
            <BidangIsian
              name="tahunPenerapan"
              label="Tahun penerapan"
              type="number"
              inputMode="numeric"
              min={2000}
              max={2100}
              defaultValue={nilai("tahunPenerapan", awal?.tahunPenerapan)}
              galat={galat.tahunPenerapan}
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusKurikulum({ kurikulum }: { kurikulum: BarisKurikulum }) {
  const nama = namaLengkap(kurikulum);
  return kurikulum.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${nama}?`}
      deskripsi="Kurikulum nonaktif tetap tersimpan beserta mata kuliah, CPL, dan portofolionya, tetapi tidak dapat dipilih untuk mata kuliah baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanKurikulum(kurikulum.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${nama}?`}
      deskripsi="Kurikulum akan dapat dipilih lagi untuk mata kuliah baru. Program studinya harus aktif."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanKurikulum(kurikulum.id)}
    />
  );
}
