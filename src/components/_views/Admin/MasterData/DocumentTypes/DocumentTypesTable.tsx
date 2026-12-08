"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import type { LevelDokumen } from "@/generated/prisma/enums";
import { hapusJenisDokumen, simpanJenisDokumen } from "@/app/(main)/admin/master-data/actions";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisJenisDokumen {
  id: number;
  kode: string;
  nama: string;
  level: LevelDokumen;
  wajib: boolean;
  dibangkitkanSistem: boolean;
  jumlahDokumen: number;
}

const LABEL_LEVEL: Record<LevelDokumen, string> = {
  MATA_KULIAH: "Mata kuliah",
  PROGRAM_STUDI: "Program studi",
};

const OPSI_LEVEL: OpsiPilihan[] = [
  { nilai: "MATA_KULIAH", label: LABEL_LEVEL.MATA_KULIAH },
  { nilai: "PROGRAM_STUDI", label: LABEL_LEVEL.PROGRAM_STUDI },
];

const OPSI_WAJIB: OpsiPilihan[] = [
  { nilai: "WAJIB", label: "Wajib" },
  { nilai: "OPSIONAL", label: "Opsional" },
];

const kolom = createColumnHelper<FiturTabel, BarisJenisDokumen>();

export function TabelJenisDokumen({ data, bolehUbah }: { data: BarisJenisDokumen[]; bolehUbah: boolean }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kode", { header: "Kode", cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
        kolom.accessor("nama", { header: "Nama", cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        kolom.accessor((j) => LABEL_LEVEL[j.level], { id: "level", header: "Tingkat" }),
        kolom.accessor((j) => (j.wajib ? "Wajib" : "Opsional"), {
          id: "wajib",
          header: "Status",
          cell: ({ row }) =>
            row.original.wajib ? <Badge variant="default">Wajib</Badge> : <Badge variant="secondary">Opsional</Badge>,
        }),
        kolom.accessor((j) => (j.dibangkitkanSistem ? "Dibangkitkan Sistem" : "Diunggah"), {
          id: "sumber",
          header: "Sumber",
          cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
        }),
        kolom.accessor("jumlahDokumen", { header: "Dokumen", enableGlobalFilter: false }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) =>
            bolehUbah && (
              <div className="flex items-center justify-end gap-1">
                <FormulirJenisDokumen awal={row.original} />
                {!row.original.dibangkitkanSistem && row.original.jumlahDokumen === 0 && <HapusJenisDokumen jenis={row.original} />}
              </div>
            ),
        }),
      ]),
    [bolehUbah],
  );

  return (
    <TabelData
      label="Daftar jenis dokumen"
      kolom={daftarKolom}
      data={data}
      idBaris={(j) => String(j.id)}
      placeholderCari="Cari kode atau nama"
      pesanKosong="Belum ada jenis dokumen."
      aksi={bolehUbah && <FormulirJenisDokumen />}
    />
  );
}

function FormulirJenisDokumen({ awal }: { awal?: BarisJenisDokumen }) {
  const levelTerkunci = Boolean(awal?.dibangkitkanSistem) || (awal?.jumlahDokumen ?? 0) > 0;
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${awal.nama}`} /> : <TombolTambah label="Tambah jenis dokumen" />}
      judul={awal ? "Ubah jenis dokumen" : "Tambah jenis dokumen"}
      deskripsi="Jenis dokumen menjadi daftar periksa dokumen pendukung portofolio. Dokumen wajib harus terunggah sebelum portofolio dikunci atau difinalkan."
      aksi={simpanJenisDokumen}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          {awal && <input type="hidden" name="kode" value={awal.kode} />}
          <BidangIsian
            name={awal ? "kodeTampil" : "kode"}
            label="Kode"
            defaultValue={awal ? awal.kode : nilai("kode", undefined)}
            galat={galat.kode}
            placeholder="Misalnya MK_RPS"
            keterangan={awal ? "Kode tidak dapat diubah setelah dibuat." : "Huruf, angka, dan garis bawah. Kode tidak dapat diubah setelah dibuat."}
            disabled={Boolean(awal)}
            required
            maxLength={30}
          />
          <BidangIsian name="nama" label="Nama" defaultValue={nilai("nama", awal?.nama)} galat={galat.nama} required maxLength={150} />
          <div className="grid gap-4 sm:grid-cols-2">
            {levelTerkunci && <input type="hidden" name="level" value={awal!.level} />}
            <BidangPilihan
              name={levelTerkunci ? "levelTampil" : "level"}
              label="Tingkat"
              opsi={OPSI_LEVEL}
              nilaiAwal={nilai("level", awal?.level ?? "MATA_KULIAH")}
              galat={galat.level}
              keterangan={
                awal?.dibangkitkanSistem
                  ? "Tingkat dokumen bangkitan Sistem tetap."
                  : levelTerkunci
                    ? "Sudah ada dokumen dengan jenis ini."
                    : undefined
              }
              disabled={levelTerkunci}
            />
            {awal?.dibangkitkanSistem && <input type="hidden" name="wajib" value="OPSIONAL" />}
            <BidangPilihan
              name={awal?.dibangkitkanSistem ? "wajibTampil" : "wajib"}
              label="Status"
              opsi={OPSI_WAJIB}
              nilaiAwal={nilai("wajib", awal ? (awal.wajib ? "WAJIB" : "OPSIONAL") : "OPSIONAL")}
              galat={galat.wajib}
              keterangan={awal?.dibangkitkanSistem ? "Dokumen bangkitan Sistem selalu opsional." : undefined}
              disabled={awal?.dibangkitkanSistem}
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}

function HapusJenisDokumen({ jenis }: { jenis: BarisJenisDokumen }) {
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Hapus ${jenis.nama}`} ikon={Trash2} berbahaya />}
      judul={`Hapus jenis dokumen ${jenis.kode}?`}
      deskripsi="Jenis dokumen ini belum dipakai dokumen mana pun sehingga dapat dihapus. Penghapusan tercatat di log audit."
      labelKonfirmasi="Hapus"
      varian="destructive"
      aksi={() => hapusJenisDokumen(jenis.id)}
    />
  );
}
