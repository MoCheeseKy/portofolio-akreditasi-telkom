"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleOff, RotateCcw, Trash2 } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangCentang } from "@/components/_shared/FormFields/CheckboxField";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type { AspekCpl } from "@/generated/prisma/enums";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";
import { aktifkanCpl, hapusCpl, nonaktifkanCpl, simpanCpl } from "@/app/(main)/curriculum/cpl/actions";
import { LABEL_ASPEK } from "@/lib/constants/cpl";

export interface BarisCpl {
  id: number;
  kode: string;
  rumusan: string;
  aspek: AspekCpl;
  urutan: number | null;
  aktif: boolean;
  profil: { id: number; kode: string }[];
  /** Sudah dikaitkan dengan CPMK atau masuk rekap/CQI, sehingga tidak dapat dihapus (KF-DI-02). */
  dipakai: boolean;
}

const OPSI_ASPEK = (Object.entries(LABEL_ASPEK) as [AspekCpl, string][]).map(([nilai, label]) => ({ nilai, label }));

const kolom = createColumnHelper<FiturTabel, BarisCpl>();

interface TabelCplProps {
  kurikulumId: number;
  bolehTambah: boolean;
  opsiProfil: OpsiPilihan[];
  data: BarisCpl[];
}

export function TabelCpl({ kurikulumId, bolehTambah, opsiProfil, data }: TabelCplProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor((c) => c.urutan ?? Number.MAX_SAFE_INTEGER, {
          id: "urutan",
          header: "No.",
          cell: ({ row }) => row.original.urutan ?? <span className="text-muted-foreground">–</span>,
          enableGlobalFilter: false,
        }),
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
        kolom.accessor("rumusan", {
          header: "Rumusan",
          cell: (info) => <p className="max-w-xl whitespace-normal">{info.getValue()}</p>,
        }),
        kolom.accessor((c) => LABEL_ASPEK[c.aspek], { id: "aspek", header: "Aspek" }),
        kolom.accessor((c) => c.profil.map((p) => p.kode).join(", "), {
          id: "profil",
          header: "Sumber Turunan",
          cell: (info) => info.getValue() || <Badge variant="warning">Belum ada</Badge>,
        }),
        kolom.accessor((c) => (c.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex items-center justify-end gap-1">
              <FormulirCpl kurikulumId={kurikulumId} opsiProfil={opsiProfil} awal={row.original} />
              <UbahStatusCpl cpl={row.original} />
              {!row.original.dipakai && <HapusCpl cpl={row.original} />}
            </div>
          ),
        }),
      ]),
    [kurikulumId, opsiProfil],
  );

  const tanpaSumber = data.filter((c) => c.aktif && c.profil.length === 0);

  return (
    <div className="flex flex-col gap-4">
      {tanpaSumber.length > 0 && (
        <Alert>
          <AlertDescription>
            CPL aktif tanpa sumber turunan Profil Lulusan: {tanpaSumber.map((c) => c.kode).join(", ")}. Lengkapi lewat tombol ubah.
          </AlertDescription>
        </Alert>
      )}
      <TabelData
        label="Daftar CPL"
        kolom={daftarKolom}
        data={data}
        idBaris={(c) => String(c.id)}
        placeholderCari="Cari kode, rumusan, aspek, atau profil lulusan"
        pesanKosong="Belum ada CPL pada kurikulum ini."
        aksi={bolehTambah && <FormulirCpl kurikulumId={kurikulumId} opsiProfil={opsiProfil} urutanBerikut={urutanBerikut(data)} />}
      />
    </div>
  );
}

/** Nomor urut setelah CPL bernomor terbesar, sebagai isian awal CPL baru. */
function urutanBerikut(data: BarisCpl[]): number {
  return Math.min(999, Math.max(0, ...data.map((c) => c.urutan ?? 0)) + 1);
}

interface FormulirCplProps {
  kurikulumId: number;
  opsiProfil: OpsiPilihan[];
  awal?: BarisCpl;
  urutanBerikut?: number;
}

function FormulirCpl({ kurikulumId, opsiProfil, awal, urutanBerikut }: FormulirCplProps) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.kode}`} /> : <TombolTambah label="Tambah CPL" />}
      judul={awal ? "Ubah CPL" : "Tambah CPL"}
      aksi={simpanCpl}
    >
      {({ galat, nilai, nilaiDaftar }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <input type="hidden" name="kurikulumId" value={kurikulumId} />
          <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
            <BidangIsian
              name="kode"
              label="Kode"
              defaultValue={nilai("kode", awal?.kode)}
              galat={galat.kode}
              keterangan="Unik dalam kurikulum ini, misalnya CPL-01."
              maxLength={20}
            />
            <BidangIsian
              name="urutan"
              label="Urutan"
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              defaultValue={nilai("urutan", awal ? awal.urutan : urutanBerikut)}
              galat={galat.urutan}
            />
          </div>
          <BidangTeksPanjang
            name="rumusan"
            label="Rumusan"
            defaultValue={nilai("rumusan", awal?.rumusan)}
            galat={galat.rumusan}
            rows={4}
            maxLength={2000}
          />
          <BidangPilihan name="aspek" label="Aspek" opsi={OPSI_ASPEK} nilaiAwal={nilai("aspek", awal?.aspek)} galat={galat.aspek} />
          <BidangCentang
            name="profilLulusanId"
            label="Sumber turunan (Profil Lulusan)"
            opsi={opsiProfil}
            nilaiAwal={nilaiDaftar("profilLulusanId", awal?.profil.map((p) => String(p.id)) ?? [])}
            galat={galat.profilLulusanId}
            keterangan="Pilih satu atau lebih Profil Lulusan yang menurunkan CPL ini."
            pesanKosong="Belum ada Profil Lulusan pada kurikulum ini. Tambahkan lebih dulu agar sumber turunan dapat dipilih."
          />
        </>
      )}
    </DialogFormulir>
  );
}

function UbahStatusCpl({ cpl }: { cpl: BarisCpl }) {
  return cpl.aktif ? (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Nonaktifkan ${cpl.kode}`} ikon={CircleOff} berbahaya />}
      judul={`Nonaktifkan ${cpl.kode}?`}
      deskripsi="CPL nonaktif tetap tersimpan beserta keterkaitan dan riwayat portofolionya, tetapi tidak dapat dipilih untuk keterkaitan CPMK baru. Anda dapat mengaktifkannya kembali."
      labelKonfirmasi="Nonaktifkan"
      varian="destructive"
      aksi={() => nonaktifkanCpl(cpl.id)}
    />
  ) : (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Aktifkan ${cpl.kode}`} ikon={RotateCcw} />}
      judul={`Aktifkan kembali ${cpl.kode}?`}
      deskripsi="CPL akan dapat dipilih lagi untuk keterkaitan CPMK. Kurikulumnya harus aktif."
      labelKonfirmasi="Aktifkan"
      aksi={() => aktifkanCpl(cpl.id)}
    />
  );
}

function HapusCpl({ cpl }: { cpl: BarisCpl }) {
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Hapus ${cpl.kode}`} ikon={Trash2} berbahaya />}
      judul={`Hapus ${cpl.kode}?`}
      deskripsi="CPL ini belum dikaitkan dengan CPMK mana pun sehingga dapat dihapus beserta sumber turunannya. Penghapusan tercatat di log audit."
      labelKonfirmasi="Hapus"
      varian="destructive"
      aksi={() => hapusCpl(cpl.id)}
    />
  );
}
