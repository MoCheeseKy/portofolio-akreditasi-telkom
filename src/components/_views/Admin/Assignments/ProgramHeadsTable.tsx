"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { UserMinus } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihanCari } from "@/components/_shared/FormFields/ComboboxField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { formatTanggal } from "@/lib/format/date";
import { TombolKonfirmasi, TombolTambah } from "@/components/_shared/ActionButtons";
import { akhiriKaprodi, tetapkanKaprodi } from "@/app/(main)/admin/assignments/actions";

export type StatusPenugasan = "MENJABAT" | "DIJADWALKAN" | "BERAKHIR";

export interface BarisKaprodi {
  id: number;
  prodi: string;
  dosen: string;
  dosenNonaktif: boolean;
  tanggalMulai: string;
  tanggalSelesai: string | null;
  status: StatusPenugasan;
}

const LENCANA: Record<StatusPenugasan, { label: string; varian: "success" | "warning" | "secondary" }> = {
  MENJABAT: { label: "Menjabat", varian: "success" },
  DIJADWALKAN: { label: "Dijadwalkan", varian: "warning" },
  BERAKHIR: { label: "Berakhir", varian: "secondary" },
};

const kolom = createColumnHelper<FiturTabel, BarisKaprodi>();

interface TabelKaprodiProps {
  data: BarisKaprodi[];
  prodiTanpaKaprodi: OpsiPilihan[];
  opsiDosen: OpsiPilihan[];
  /** Tanggal hari ini (WIB), `YYYY-MM-DD`, sebagai bawaan tanggal mulai. */
  hariIni: string;
}

export function TabelKaprodi({ data, prodiTanpaKaprodi, opsiDosen, hariIni }: TabelKaprodiProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("prodi", { header: "Program Studi", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor("dosen", {
          header: "Kaprodi",
          cell: ({ row }) => (
            <span>
              {row.original.dosen}
              {row.original.dosenNonaktif && row.original.status !== "BERAKHIR" && (
                <span className="ml-2 text-xs text-destructive">(dosen nonaktif, peran tidak berlaku)</span>
              )}
            </span>
          ),
        }),
        kolom.accessor("tanggalMulai", { header: "Mulai", cell: (info) => formatTanggal(info.getValue()), enableGlobalFilter: false }),
        kolom.accessor((k) => k.tanggalSelesai ?? "", {
          id: "tanggalSelesai",
          header: "Selesai",
          cell: (info) => (info.getValue() ? formatTanggal(info.getValue()) : <span className="text-muted-foreground">–</span>),
          enableGlobalFilter: false,
        }),
        kolom.accessor((k) => LENCANA[k.status].label, {
          id: "status",
          header: "Status",
          cell: ({ row }) => <Badge variant={LENCANA[row.original.status].varian}>{LENCANA[row.original.status].label}</Badge>,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) =>
            row.original.status !== "BERAKHIR" && (
              <div className="flex justify-end">
                <AkhiriKaprodi baris={row.original} />
              </div>
            ),
        }),
      ]),
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      {prodiTanpaKaprodi.length > 0 && (
        <Alert>
          <AlertDescription>
            Program studi aktif tanpa Kaprodi: {prodiTanpaKaprodi.map((p) => p.label).join(", ")}. Tanpa Kaprodi, CPL dan keterkaitan
            CPMK–CPL program studi itu tidak dapat dikelola.
          </AlertDescription>
        </Alert>
      )}
      <TabelData
        label="Daftar penugasan Kaprodi"
        kolom={daftarKolom}
        data={data}
        idBaris={(k) => String(k.id)}
        placeholderCari="Cari program studi atau dosen"
        pesanKosong="Belum ada penugasan Kaprodi."
        aksi={<FormulirKaprodi opsiProdi={prodiTanpaKaprodi} opsiDosen={opsiDosen} hariIni={hariIni} />}
      />
    </div>
  );
}

function FormulirKaprodi({ opsiProdi, opsiDosen, hariIni }: { opsiProdi: OpsiPilihan[]; opsiDosen: OpsiPilihan[]; hariIni: string }) {
  return (
    <DialogFormulir
      pemicu={<TombolTambah label="Tetapkan Kaprodi" />}
      judul="Tetapkan Kaprodi"
      deskripsi="Dosen mendapat peran Kaprodi pada pengalih peran mulai tanggal mulai penugasan."
      aksi={tetapkanKaprodi}
      labelSimpan="Tetapkan"
    >
      {({ galat, nilai }) => (
        <>
          <BidangPilihan
            name="prodiId"
            label="Program studi"
            opsi={opsiProdi}
            nilaiAwal={nilai("prodiId", opsiProdi.length === 1 ? opsiProdi[0]!.nilai : null)}
            galat={galat.prodiId}
            pesanKosong="Semua program studi aktif sudah memiliki Kaprodi. Akhiri penugasan lama untuk menggantinya."
          />
          <BidangPilihanCari
            name="dosenId"
            label="Dosen"
            opsi={opsiDosen}
            nilaiAwal={nilai("dosenId")}
            placeholder="Ketik nama atau kode dosen"
            pesanTidakCocok="Dosen tidak ditemukan."
            galat={galat.dosenId}
            pesanKosong="Belum ada dosen aktif."
          />
          <BidangIsian
            name="tanggalMulai"
            label="Tanggal mulai"
            type="date"
            defaultValue={nilai("tanggalMulai", hariIni)}
            galat={galat.tanggalMulai}
          />
        </>
      )}
    </DialogFormulir>
  );
}

function AkhiriKaprodi({ baris }: { baris: BarisKaprodi }) {
  const dijadwalkan = baris.status === "DIJADWALKAN";
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Akhiri penugasan ${baris.dosen}`} ikon={UserMinus} berbahaya />}
      judul={dijadwalkan ? "Batalkan penugasan Kaprodi?" : "Akhiri penugasan Kaprodi?"}
      deskripsi={
        dijadwalkan
          ? `Penugasan ${baris.dosen} pada ${baris.prodi} belum dimulai dan akan dibatalkan. Riwayatnya tetap tersimpan.`
          : `${baris.dosen} berhenti menjabat Kaprodi ${baris.prodi} per hari ini dan kehilangan peran Kaprodi. Riwayat penugasan tetap tersimpan.`
      }
      labelKonfirmasi={dijadwalkan ? "Batalkan penugasan" : "Akhiri"}
      varian="destructive"
      aksi={() => akhiriKaprodi(baris.id)}
    />
  );
}
