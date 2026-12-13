"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";

import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import type { AturanMengulang, MetodeBobotCpl } from "@/generated/prisma/enums";
import { LABEL_BOBOT, LABEL_MENGULANG } from "@/lib/constants/parameters";
import { LencanaAktif } from "@/components/_shared/StatusBadge";
import { TombolUbah } from "@/components/_shared/ActionButtons";
import { simpanParameterPenilaian } from "@/app/(main)/admin/parameters/actions";

interface NilaiParameter {
  /** Teks desimal dari kolom numeric, misalnya `"75"` atau `"62.5"`. */
  standarCapaian: string;
  batasNilaiCpmk: string;
  metodeBobotCpl: MetodeBobotCpl;
  aturanMengulang: AturanMengulang;
}

export interface BarisParameter {
  kurikulumId: number;
  kode: string;
  kurikulum: string;
  prodi: string;
  aktif: boolean;
  /** Kosong bila baris parameter kurikulum ini belum dibuat. */
  parameter: NilaiParameter | null;
}

/** Nilai bawaan SRS 2.5, dipakai sebagai isian awal bila parameter belum diatur. */
const BAWAAN: NilaiParameter = { standarCapaian: "75", batasNilaiCpmk: "60", metodeBobotCpl: "BOBOT", aturanMengulang: "TERAKHIR" };

const opsi = <K extends string>(label: Record<K, string>) =>
  (Object.entries(label) as [K, string][]).map(([nilai, teks]) => ({ nilai, label: teks }));

/** Angka desimal dengan koma sebagai pemisah, sesuai penulisan bahasa Indonesia. */
const angka = (teks: string) => teks.replace(".", ",");

const kolom = createColumnHelper<FiturTabel, BarisParameter>();

const belumDiatur = <Badge variant="warning">Belum diatur</Badge>;

export function TabelParameter({ data }: { data: BarisParameter[] }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor((k) => `${k.kode} ${k.kurikulum}`, {
          id: "kurikulum",
          header: "Kurikulum",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="font-medium">{row.original.kurikulum}</span>
              <span className="font-mono text-xs text-muted-foreground">{row.original.kode}</span>
            </div>
          ),
        }),
        kolom.accessor("prodi", { header: "Program Studi" }),
        kolom.accessor((k) => k.parameter?.standarCapaian ?? "", {
          id: "standarCapaian",
          header: "Standar (S)",
          cell: ({ row }) => (row.original.parameter ? `${angka(row.original.parameter.standarCapaian)}%` : belumDiatur),
          enableGlobalFilter: false,
        }),
        kolom.accessor((k) => k.parameter?.batasNilaiCpmk ?? "", {
          id: "batasNilaiCpmk",
          header: "Batas Nilai (T)",
          cell: ({ row }) => (row.original.parameter ? angka(row.original.parameter.batasNilaiCpmk) : belumDiatur),
          enableGlobalFilter: false,
        }),
        kolom.accessor((k) => (k.parameter ? LABEL_BOBOT[k.parameter.metodeBobotCpl] : ""), {
          id: "metodeBobotCpl",
          header: "Pembobotan ke CPL",
          cell: (info) => info.getValue() || belumDiatur,
        }),
        kolom.accessor((k) => (k.parameter ? LABEL_MENGULANG[k.parameter.aturanMengulang] : ""), {
          id: "aturanMengulang",
          header: "Nilai Mengulang",
          cell: (info) => info.getValue() || belumDiatur,
        }),
        kolom.accessor((k) => (k.aktif ? "Aktif" : "Nonaktif"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaAktif aktif={row.original.aktif} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <FormulirParameter baris={row.original} />
            </div>
          ),
        }),
      ]),
    [],
  );

  return (
    <TabelData
      label="Parameter penilaian per kurikulum"
      kolom={daftarKolom}
      data={data}
      idBaris={(k) => String(k.kurikulumId)}
      placeholderCari="Cari kurikulum atau program studi"
      pesanKosong="Belum ada kurikulum pada lingkup Anda."
    />
  );
}

function FormulirParameter({ baris }: { baris: BarisParameter }) {
  const awal = baris.parameter ?? BAWAAN;
  return (
    <DialogFormulir
      pemicu={<TombolUbah label={`Ubah parameter ${baris.kurikulum} (${baris.prodi})`} />}
      judul="Ubah parameter penilaian"
      deskripsi={`${baris.kurikulum} (${baris.prodi}). Portofolio yang sudah dikunci tidak terpengaruh.`}
      aksi={simpanParameterPenilaian}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="kurikulumId" value={baris.kurikulumId} />
          <div className="grid gap-4 sm:grid-cols-2">
            <BidangIsian
              name="standarCapaian"
              label="Standar minimal capaian (S, %)"
              inputMode="decimal"
              defaultValue={nilai("standarCapaian", angka(awal.standarCapaian))}
              galat={galat.standarCapaian}
              keterangan="Persentase mahasiswa yang harus mencapai CPMK atau CPL, 0–100. Bawaan 75."
              maxLength={6}
            />
            <BidangIsian
              name="batasNilaiCpmk"
              label="Batas nilai mencapai CPMK (T)"
              inputMode="decimal"
              defaultValue={nilai("batasNilaiCpmk", angka(awal.batasNilaiCpmk))}
              galat={galat.batasNilaiCpmk}
              keterangan="Nilai CPMK paling kecil agar mahasiswa dianggap mencapai, 0–100. Bawaan 60."
              maxLength={6}
            />
          </div>
          <BidangPilihan
            name="metodeBobotCpl"
            label="Pembobotan kontribusi CPMK ke CPL"
            opsi={opsi(LABEL_BOBOT)}
            nilaiAwal={nilai("metodeBobotCpl", awal.metodeBobotCpl)}
            galat={galat.metodeBobotCpl}
          />
          <BidangPilihan
            name="aturanMengulang"
            label="Nilai mahasiswa yang mengulang"
            opsi={opsi(LABEL_MENGULANG)}
            nilaiAwal={nilai("aturanMengulang", awal.aturanMengulang)}
            galat={galat.aturanMengulang}
          />
        </>
      )}
    </DialogFormulir>
  );
}
