"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, KeyRound, RotateCcw } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import { aktifkanDosen, aturKataSandiDosen, nonaktifkanDosen, simpanDosen } from "@/app/(main)/admin/master-data/actions";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolAksi, TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisDosen {
  id: number;
  kode: string;
  nama: string;
  nip: string | null;
  nidn: string | null;
  /** Akun sudah memiliki kata sandi. */
  sudahBerkataSandi: boolean;
  aktif: boolean;
  prodiId: number | null;
  prodi: string | null;
}

interface TabelDosenProps {
  data: BarisDosen[];
  opsiProdi: OpsiPilihan[];
  bolehTanpaHomebase: boolean;
}

const kolom = createColumnHelper<FiturTabel, BarisDosen>();
const kosong = <span className="text-muted-foreground">–</span>;

export function TabelDosen({ data, opsiProdi, bolehTanpaHomebase }: TabelDosenProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", {
          header: "Kode",
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor((d) => d.nip ?? "", {
          id: "nip",
          header: "NIP",
          cell: (info) => info.getValue() || kosong,
        }),
        kolom.accessor((d) => d.prodi ?? "", {
          id: "prodi",
          header: "Homebase",
          cell: (info) => info.getValue() || kosong,
        }),
        kolom.accessor((d) => (d.sudahBerkataSandi ? "Siap" : "Belum berkata sandi"), {
          id: "akun",
          header: "Akun",
          cell: ({ row }) =>
            row.original.sudahBerkataSandi ? <Badge variant="success">Siap</Badge> : <Badge variant="warning">Belum berkata sandi</Badge>,
        }),
        kolom.accessor((d) => (d.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirDosen awal={row.original} opsiProdi={opsiProdi} bolehTanpaHomebase={bolehTanpaHomebase} />
              <FormulirKataSandi dosen={row.original} />
              <UbahStatusDosen dosen={row.original} />
            </div>
          ),
        }),
      ]),
    [opsiProdi, bolehTanpaHomebase],
  );

  return (
    <TabelData
      label="Daftar dosen"
      kolom={daftarKolom}
      data={data}
      idBaris={(d) => String(d.id)}
      placeholderCari="Cari kode, nama, atau NIP"
      pesanKosong="Belum ada dosen."
      aksi={<FormulirDosen opsiProdi={opsiProdi} bolehTanpaHomebase={bolehTanpaHomebase} />}
    />
  );
}

function FormulirDosen({ awal, opsiProdi, bolehTanpaHomebase }: { awal?: BarisDosen } & Omit<TabelDosenProps, "data">) {
  // Program studi nonaktif tidak ditawarkan, kecuali homebase dosen ini saat ini.
  const opsi = [
    ...(bolehTanpaHomebase ? [{ nilai: "", label: "Tanpa homebase" }] : []),
    ...opsiProdi,
    ...(awal?.prodiId && !opsiProdi.some((o) => o.nilai === String(awal.prodiId))
      ? [{ nilai: String(awal.prodiId), label: `${awal.prodi} (nonaktif)` }]
      : []),
  ];

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label="Tambah dosen" />}
      judul={awal ? "Ubah dosen" : "Tambah dosen"}
      deskripsi={awal ? undefined : "Dosen masuk dengan kode dosen dan kata sandi awal ini. Sampaikan kata sandinya langsung kepada dosen."}
      aksi={simpanDosen}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} maxLength={150} />
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <BidangIsian
              name="kode"
              label="Kode dosen"
              defaultValue={nilai("kode", awal?.kode)}
              galat={galat.kode}
              keterangan="Misalnya JTI; dipakai untuk masuk."
              maxLength={10}
            />
            <BidangIsian name="nip" label="NIP (opsional)" defaultValue={nilai("nip", awal?.nip)} galat={galat.nip} maxLength={30} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <BidangIsian name="nidn" label="NIDN (opsional)" defaultValue={nilai("nidn", awal?.nidn)} galat={galat.nidn} maxLength={20} />
            <BidangPilihan
              name="prodiId"
              label="Homebase"
              opsi={opsi}
              nilaiAwal={nilai("prodiId", awal ? (awal.prodiId ?? "") : bolehTanpaHomebase ? "" : opsi[0]?.nilai)}
              galat={galat.prodiId}
              pesanKosong="Belum ada program studi aktif di fakultas Anda."
            />
          </div>
          {!awal && (
            <BidangIsian
              name="kataSandi"
              label="Kata sandi awal"
              type="password"
              autoComplete="new-password"
              galat={galat.kataSandi}
              keterangan="Minimal 8 karakter, berisi huruf dan angka."
              maxLength={128}
            />
          )}
        </>
      )}
    </DialogFormulir>
  );
}

function FormulirKataSandi({ dosen }: { dosen: BarisDosen }) {
  return (
    <DialogFormulir
      pemicu={<TombolAksi label={`Atur kata sandi ${dosen.nama}`} ikon={KeyRound} />}
      judul={`Atur kata sandi ${dosen.kode}`}
      deskripsi={`Kata sandi baru untuk ${dosen.nama}${dosen.nama.endsWith(".") ? "" : "."} Semua sesi masuk dosen ini akan diakhiri. Sampaikan kata sandi baru langsung kepada dosen.`}
      aksi={aturKataSandiDosen}
    >
      {({ galat }) => (
        <>
          <input type="hidden" name="id" value={dosen.id} />
          <BidangIsian
            name="kataSandi"
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            galat={galat.kataSandi}
            keterangan="Minimal 8 karakter, berisi huruf dan angka."
            maxLength={128}
          />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusDosen({ dosen }: { dosen: BarisDosen }) {
  return dosen.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${dosen.nama}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${dosen.nama}?`}
      deskripsi="Dosen nonaktif kehilangan peran Dosen, Koordinator, dan Kaprodi, tetapi riwayat dan portofolionya tetap tersimpan. Akunnya masih dapat masuk bila memiliki peran lain. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanDosen(dosen.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${dosen.nama}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${dosen.nama}?`}
      deskripsi="Peran dosen yang penugasannya masih berlaku akan tersedia lagi."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanDosen(dosen.id)}
    />
  );
}
