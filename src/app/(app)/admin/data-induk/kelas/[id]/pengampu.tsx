"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { UserMinus } from "lucide-react";

import { KonfirmasiAksi } from "@/components/data/konfirmasi-aksi";
import { TabelData, type FiturTabel } from "@/components/data/tabel-data";
import { BidangPilihan, type OpsiPilihan } from "@/components/formulir/bidang-pilihan";
import { DialogFormulir } from "@/components/formulir/dialog-formulir";
import type { PeranPengampu } from "@/generated/prisma/enums";
import { aturDosenPengampu, hapusDosenPengampu } from "../../actions";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "../../_komponen/tombol";
import { LABEL_PERAN_PENGAMPU } from "../label";

export interface BarisPengampu {
  dosenId: number;
  nama: string;
  kode: string;
  nip: string | null;
  peran: PeranPengampu;
}

const OPSI_PERAN: OpsiPilihan[] = Object.entries(LABEL_PERAN_PENGAMPU).map(([nilai, label]) => ({ nilai, label }));
const kolom = createColumnHelper<FiturTabel, BarisPengampu>();

interface BagianPengampuProps {
  kelasId: number;
  data: BarisPengampu[];
  /** Dosen aktif yang belum menjadi pengampu kelas ini. */
  opsiDosen: OpsiPilihan[];
  hanyaBaca: boolean;
}

export function BagianPengampu({ kelasId, data, opsiDosen, hanyaBaca }: BagianPengampuProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor((p) => p.kode ?? "", {
          id: "kode",
          header: "Kode",
          cell: (info) => <span className="font-medium">{info.getValue() || "–"}</span>,
        }),
        kolom.accessor("nama", { header: "Nama" }),
        kolom.accessor((p) => p.nip ?? "–", { id: "nip", header: "NIP" }),
        kolom.accessor((p) => LABEL_PERAN_PENGAMPU[p.peran], { id: "peran", header: "Peran" }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) =>
            !hanyaBaca && (
              <div className="flex items-center justify-end gap-1">
                <FormulirPengampu kelasId={kelasId} awal={row.original} opsiDosen={opsiDosen} />
                <KonfirmasiAksi
                  pemicu={<TombolKonfirmasi label={`Lepas ${row.original.nama} dari kelas`} ikon={UserMinus} berbahaya />}
                  judul={`Lepas ${row.original.nama}?`}
                  deskripsi="Dosen ini tidak lagi menjadi pengampu kelas dan kehilangan akses ke kelas ini. Anda dapat menambahkannya kembali."
                  labelKonfirmasi="Lepas"
                  varian="destructive"
                  aksi={() => hapusDosenPengampu(kelasId, row.original.dosenId)}
                />
              </div>
            ),
        }),
      ]),
    [kelasId, opsiDosen, hanyaBaca],
  );

  return (
    <section aria-labelledby="judul-pengampu" className="flex flex-col gap-3">
      <h3 id="judul-pengampu" className="type-subtitle-2-semibold text-foreground">
        Dosen pengampu
      </h3>
      <TabelData
        label="Dosen pengampu"
        kolom={daftarKolom}
        data={data}
        idBaris={(p) => String(p.dosenId)}
        placeholderCari="Cari kode atau nama dosen"
        pesanKosong="Belum ada dosen pengampu."
        aksi={!hanyaBaca && <FormulirPengampu kelasId={kelasId} opsiDosen={opsiDosen} />}
      />
    </section>
  );
}

function FormulirPengampu({ kelasId, awal, opsiDosen }: { kelasId: number; awal?: BarisPengampu; opsiDosen: OpsiPilihan[] }) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah peran ${awal.nama}`} /> : <TombolTambah label="Tambah pengampu" />}
      judul={awal ? "Ubah peran pengampu" : "Tambah dosen pengampu"}
      deskripsi={awal ? awal.nama : "Hanya dosen aktif yang dapat ditambahkan."}
      aksi={aturDosenPengampu}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="kelasId" value={kelasId} />
          {awal ? (
            <input type="hidden" name="dosenId" value={awal.dosenId} />
          ) : (
            <BidangPilihan
              name="dosenId"
              label="Dosen"
              opsi={opsiDosen}
              nilaiAwal={nilai("dosenId", undefined)}
              galat={galat.dosenId}
              pesanKosong="Semua dosen aktif sudah menjadi pengampu kelas ini."
            />
          )}
          <BidangPilihan name="peran" label="Peran" opsi={OPSI_PERAN} nilaiAwal={nilai("peran", awal?.peran ?? "UTAMA")} galat={galat.peran} />
        </>
      )}
    </DialogFormulir>
  );
}
