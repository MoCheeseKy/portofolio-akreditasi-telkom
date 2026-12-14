"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { UserCheck, UserMinus } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { PilihPeriode } from "@/components/_shared/PeriodSelector";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangPilihanCari } from "@/components/_shared/FormFields/ComboboxField";
import { type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { TombolKonfirmasi } from "@/components/_shared/ActionButtons";
import { akhiriKoordinator, tetapkanKoordinator } from "@/app/(main)/admin/assignments/actions";

export interface BarisKoordinator {
  mataKuliahId: number;
  kode: string;
  nama: string;
  kurikulum: string;
  kelas: string[];
  pengampu: string[];
  koordinatorId: number | null;
  koordinator: string | null;
  /** Dosen pengampu utama bila mata kuliah hanya memiliki satu kelas (PRD 5). */
  usulanId: number | null;
}

interface TabelKoordinatorProps {
  data: BarisKoordinator[];
  periodeId: number | null;
  periodeDitutup: boolean;
  labelPeriodeDipilih: string | null;
  opsiPeriode: OpsiPilihan[];
  opsiDosen: OpsiPilihan[];
}

const kolom = createColumnHelper<FiturTabel, BarisKoordinator>();

export function TabelKoordinator({ data, periodeId, periodeDitutup, labelPeriodeDipilih, opsiPeriode, opsiDosen }: TabelKoordinatorProps) {
  const bolehUbah = periodeId !== null && !periodeDitutup;
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor((mk) => `${mk.kode} ${mk.nama}`, {
          id: "mataKuliah",
          header: "Mata Kuliah",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-medium">
                {row.original.kode} {row.original.nama}
              </span>
              <span className="text-xs text-muted-foreground">Kurikulum {row.original.kurikulum}</span>
            </div>
          ),
        }),
        kolom.accessor((mk) => mk.kelas.join(", "), {
          id: "kelas",
          header: "Kelas",
          cell: (info) => info.getValue() || <span className="text-muted-foreground">Belum ada kelas</span>,
        }),
        kolom.accessor((mk) => mk.pengampu.join(", "), {
          id: "pengampu",
          header: "Pengampu",
          cell: (info) => info.getValue() || <span className="text-muted-foreground">–</span>,
        }),
        kolom.accessor((mk) => mk.koordinator ?? "Belum ditetapkan", {
          id: "koordinator",
          header: "Koordinator",
          cell: ({ row }) => row.original.koordinator ?? <Badge variant="warning">Belum ditetapkan</Badge>,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) =>
            bolehUbah && (
              <div className="flex items-center justify-end gap-1">
                <FormulirKoordinator baris={row.original} periodeId={periodeId} opsiDosen={opsiDosen} />
                {row.original.koordinatorId !== null && <AkhiriKoordinator baris={row.original} periodeId={periodeId} />}
              </div>
            ),
        }),
      ]),
    [bolehUbah, periodeId, opsiDosen],
  );

  return (
    <div className="flex flex-col gap-4">
      {periodeDitutup && labelPeriodeDipilih && (
        <Alert>
          <AlertDescription>Periode {labelPeriodeDipilih} sudah ditutup sehingga penugasan Koordinatornya hanya dapat dibaca (KF-DI-06).</AlertDescription>
        </Alert>
      )}
      <TabelData
        label="Daftar Koordinator Mata Kuliah"
        kolom={daftarKolom}
        data={data}
        idBaris={(mk) => String(mk.mataKuliahId)}
        placeholderCari="Cari mata kuliah, kelas, atau dosen"
        pesanKosong={periodeId === null ? "Belum ada periode akademik." : "Belum ada mata kuliah yang memiliki kelas pada periode ini."}
        aksi={<PilihPeriode periodeId={periodeId} opsi={opsiPeriode} />}
      />
    </div>
  );
}

function FormulirKoordinator({ baris, periodeId, opsiDosen }: { baris: BarisKoordinator; periodeId: number; opsiDosen: OpsiPilihan[] }) {
  const label = baris.koordinatorId === null ? `Tetapkan Koordinator ${baris.kode}` : `Ganti Koordinator ${baris.kode}`;
  const awal = baris.koordinatorId ?? baris.usulanId;
  return (
    <DialogFormulir
      pemicu={
        <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} title={label} />}>
          <UserCheck aria-hidden="true" />
        </DialogTrigger>
      }
      judul={baris.koordinatorId === null ? "Tetapkan Koordinator" : "Ganti Koordinator"}
      deskripsi={`${baris.kode} ${baris.nama}. Koordinator mengelola CPMK, rencana penilaian, verifikasi nilai seluruh kelas paralel, dan penguncian portofolio.`}
      aksi={tetapkanKoordinator}
      labelSimpan="Tetapkan"
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="mataKuliahId" value={baris.mataKuliahId} />
          <input type="hidden" name="periodeAkademikId" value={periodeId} />
          <BidangPilihanCari
            name="dosenId"
            label="Dosen"
            opsi={opsiDosen}
            nilaiAwal={nilai("dosenId", awal)}
            placeholder="Ketik nama atau kode dosen"
            pesanTidakCocok="Dosen tidak ditemukan."
            galat={galat.dosenId}
            keterangan={
              baris.koordinatorId === null && baris.usulanId !== null
                ? "Diisi dengan dosen pengampu utama karena mata kuliah ini hanya memiliki satu kelas."
                : undefined
            }
            pesanKosong="Belum ada dosen aktif."
          />
        </>
      )}
    </DialogFormulir>
  );
}

function AkhiriKoordinator({ baris, periodeId }: { baris: BarisKoordinator; periodeId: number }) {
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Akhiri Koordinator ${baris.kode}`} ikon={UserMinus} berbahaya />}
      judul={`Akhiri Koordinator ${baris.kode}?`}
      deskripsi={`${baris.koordinator} kehilangan peran Koordinator ${baris.kode} pada periode ini. Penghapusan penugasan tercatat di log audit.`}
      labelKonfirmasi="Akhiri"
      varian="destructive"
      aksi={() => akhiriKoordinator(baris.mataKuliahId, periodeId)}
    />
  );
}
