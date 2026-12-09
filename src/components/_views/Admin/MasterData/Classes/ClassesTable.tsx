"use client";

import { useMemo } from "react";
import Link from "next/link";
import { createColumnHelper } from "@tanstack/react-table";
import { Trash2, Users } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StatusNilaiKelas } from "@/generated/prisma/enums";
import { hapusKelas, simpanKelas } from "@/app/(main)/admin/master-data/actions";
import { PilihPeriode } from "@/components/_shared/PeriodSelector";
import { DialogImpor } from "@/components/_views/Admin/MasterData/ImportDialog";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";
import { STATUS_NILAI } from "./class-labels";

export interface BarisKelas {
  id: number;
  kodeKelas: string;
  mataKuliahId: number;
  mataKuliah: string;
  periodeId: number;
  periodeDitutup: boolean;
  /** Kode dosen (atau nama bila tanpa kode), pengampu utama lebih dulu. */
  pengampu: string[];
  jumlahPeserta: number;
  statusNilai: StatusNilaiKelas;
  /** Belum memiliki peserta, dokumen, atau nilai yang diajukan; boleh dihapus atau dipindah. */
  kosong: boolean;
}

interface TabelKelasProps {
  data: BarisKelas[];
  periodeId: number | null;
  opsiPeriode: OpsiPilihan[];
  /** Periode yang belum ditutup: hanya di periode ini kelas boleh ditambah (KF-DI-06). */
  opsiPeriodeTerbuka: OpsiPilihan[];
  opsiMataKuliah: OpsiPilihan[];
}

const kolom = createColumnHelper<FiturTabel, BarisKelas>();

export function TabelKelas({ data, periodeId, opsiPeriode, opsiPeriodeTerbuka, opsiMataKuliah }: TabelKelasProps) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor("kodeKelas", {
          header: "Kode Kelas",
          cell: ({ row }) => (
            <Link href={`/admin/master-data/classes/${row.original.id}`} className="font-medium text-primary hover:underline">
              {row.original.kodeKelas}
            </Link>
          ),
        }),
        kolom.accessor("mataKuliah", { header: "Mata Kuliah" }),
        kolom.accessor((k) => k.pengampu.join(", "), {
          id: "pengampu",
          header: "Pengampu",
          cell: (info) => info.getValue() || <span className="text-muted-foreground">Belum ada</span>,
        }),
        kolom.accessor("jumlahPeserta", { header: "Peserta", enableGlobalFilter: false }),
        kolom.accessor((k) => STATUS_NILAI[k.statusNilai].label, {
          id: "statusNilai",
          header: "Nilai",
          cell: ({ row }) => {
            const { label, varian } = STATUS_NILAI[row.original.statusNilai];
            return <Badge variant={varian}>{label}</Badge>;
          },
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => {
            const k = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Kelola pengampu dan peserta ${k.kodeKelas}`}
                  title="Kelola pengampu dan peserta"
                  nativeButton={false}
                  render={<Link href={`/admin/master-data/classes/${k.id}`} />}
                >
                  <Users aria-hidden="true" />
                </Button>
                {!k.periodeDitutup && (
                  <>
                    <FormulirKelas awal={k} opsiMataKuliah={opsiMataKuliah} opsiPeriode={opsiPeriodeTerbuka} />
                    {k.kosong && <HapusKelas kelas={k} />}
                  </>
                )}
              </div>
            );
          },
        }),
      ]),
    [opsiMataKuliah, opsiPeriodeTerbuka],
  );

  return (
    <TabelData
      label="Daftar kelas"
      kolom={daftarKolom}
      data={data}
      idBaris={(k) => String(k.id)}
      placeholderCari="Cari kode kelas, mata kuliah, atau pengampu"
      pesanKosong="Belum ada kelas pada periode ini."
      aksi={
        <div className="flex flex-wrap items-center gap-2">
          <PilihPeriode periodeId={periodeId} opsi={opsiPeriode} />
          <DialogImpor jenis={["kelas", "dosen-pengampu", "peserta-kelas"]} judul="Impor data kelas" />
          <FormulirKelas opsiMataKuliah={opsiMataKuliah} opsiPeriode={opsiPeriodeTerbuka} periodeBawaan={periodeId} />
        </div>
      }
    />
  );
}

interface FormulirKelasProps {
  awal?: BarisKelas;
  opsiMataKuliah: OpsiPilihan[];
  opsiPeriode: OpsiPilihan[];
  periodeBawaan?: number | null;
}

function FormulirKelas({ awal, opsiMataKuliah, opsiPeriode, periodeBawaan }: FormulirKelasProps) {
  // Mata kuliah nonaktif tidak ditawarkan, kecuali yang sedang dipakai kelas ini.
  const opsiMk =
    awal && !opsiMataKuliah.some((o) => o.nilai === String(awal.mataKuliahId))
      ? [...opsiMataKuliah, { nilai: String(awal.mataKuliahId), label: `${awal.mataKuliah} (nonaktif)` }]
      : opsiMataKuliah;
  const periodeAwal = awal?.periodeId ?? periodeBawaan;
  const bolehPindah = !awal || awal.kosong;

  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah kelas ${awal.kodeKelas}`} /> : <TombolTambah label="Tambah kelas" />}
      judul={awal ? "Ubah kelas" : "Tambah kelas"}
      deskripsi="Dosen pengampu dan peserta diatur dari halaman kelas setelah kelas disimpan."
      aksi={simpanKelas}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          {/* Pilihan yang dinonaktifkan tidak ikut terkirim, jadi nilainya dikirim lewat isian tersembunyi. */}
          {!bolehPindah && (
            <>
              <input type="hidden" name="mataKuliahId" value={awal.mataKuliahId} />
              <input type="hidden" name="periodeAkademikId" value={awal.periodeId} />
            </>
          )}
          <BidangPilihan
            name={bolehPindah ? "mataKuliahId" : "mataKuliahId-tampil"}
            label="Mata kuliah"
            opsi={opsiMk}
            nilaiAwal={nilai("mataKuliahId", awal?.mataKuliahId)}
            galat={galat.mataKuliahId}
            disabled={!bolehPindah}
            keterangan={bolehPindah ? undefined : "Tidak dapat diubah karena kelas sudah memiliki peserta, dokumen, atau nilai."}
            pesanKosong="Belum ada mata kuliah aktif. Tambahkan atau aktifkan mata kuliah lebih dulu."
          />
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <BidangPilihan
              name={bolehPindah ? "periodeAkademikId" : "periodeAkademikId-tampil"}
              label="Periode akademik"
              opsi={opsiPeriode}
              nilaiAwal={nilai("periodeAkademikId", periodeAwal && opsiPeriode.some((o) => o.nilai === String(periodeAwal)) ? periodeAwal : undefined)}
              galat={galat.periodeAkademikId}
              disabled={!bolehPindah}
              pesanKosong="Semua periode sudah ditutup. Tambahkan periode baru lebih dulu."
            />
            <BidangIsian
              name="kodeKelas"
              label="Kode kelas"
              defaultValue={nilai("kodeKelas", awal?.kodeKelas)}
              galat={galat.kodeKelas}
              keterangan="Misalnya SI-48-01."
              maxLength={20}
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}

function HapusKelas({ kelas }: { kelas: BarisKelas }) {
  return (
    <KonfirmasiAksi
      pemicu={<TombolKonfirmasi label={`Hapus kelas ${kelas.kodeKelas}`} ikon={Trash2} berbahaya />}
      judul={`Hapus kelas ${kelas.kodeKelas}?`}
      deskripsi="Kelas ini belum memiliki peserta, dokumen, atau nilai, sehingga dapat dihapus beserta daftar pengampunya. Penghapusan tercatat di log audit."
      labelKonfirmasi="Hapus"
      varian="destructive"
      aksi={() => hapusKelas(kelas.id)}
    />
  );
}
