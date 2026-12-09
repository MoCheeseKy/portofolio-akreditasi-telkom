"use client";

import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { CircleCheck, Lock } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { TabelData, type FiturTabel } from "@/components/_shared/DataTable";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { Badge } from "@/components/ui/badge";
import type { Semester } from "@/generated/prisma/enums";
import { labelPeriode } from "@/lib/format/periods";
import { formatTanggal } from "@/lib/format/date";
import { aktifkanPeriode, simpanPeriode, tutupPeriode } from "@/app/(main)/admin/master-data/actions";
import { TombolKonfirmasi, TombolTambah, TombolUbah } from "@/components/_shared/ActionButtons";

export interface BarisPeriode {
  id: number;
  tahunAjaran: string;
  semester: Semester;
  /** `YYYY-MM-DD` */
  tanggalMulai: string;
  tanggalSelesai: string;
  tenggatNilai: string | null;
  aktif: boolean;
  ditutup: boolean;
  jumlahKelas: number;
}

const OPSI_SEMESTER: OpsiPilihan[] = [
  { nilai: "GANJIL", label: "Ganjil" },
  { nilai: "GENAP", label: "Genap" },
  { nilai: "PENDEK", label: "Pendek" },
];

const kolom = createColumnHelper<FiturTabel, BarisPeriode>();

function LencanaPeriode({ periode }: { periode: BarisPeriode }) {
  if (periode.aktif) return <Badge variant="success">Aktif</Badge>;
  if (periode.ditutup)
    return (
      <Badge variant="secondary">
        <Lock aria-hidden="true" />
        Ditutup
      </Badge>
    );
  return <Badge variant="outline">Belum ditutup</Badge>;
}

export function TabelPeriode({ data, bolehUbah }: { data: BarisPeriode[]; bolehUbah: boolean }) {
  const daftarKolom = useMemo(
    () =>
      kolom.columns([
        kolom.accessor((p) => labelPeriode(p), {
          id: "periode",
          header: "Periode",
          cell: (info) => <span className="font-medium">{info.getValue()}</span>,
        }),
        kolom.accessor("tanggalMulai", {
          header: "Masa Perkuliahan",
          enableGlobalFilter: false,
          cell: ({ row }) => `${formatTanggal(row.original.tanggalMulai)} – ${formatTanggal(row.original.tanggalSelesai)}`,
        }),
        kolom.accessor((p) => p.tenggatNilai ?? "", {
          id: "tenggatNilai",
          header: "Tenggat Nilai",
          enableGlobalFilter: false,
          cell: ({ row }) =>
            row.original.tenggatNilai ? formatTanggal(row.original.tenggatNilai) : <span className="text-muted-foreground">–</span>,
        }),
        kolom.accessor("jumlahKelas", { header: "Kelas", enableGlobalFilter: false }),
        kolom.accessor((p) => (p.aktif ? "Aktif" : p.ditutup ? "Ditutup" : "Belum ditutup"), {
          id: "status",
          header: "Status",
          cell: ({ row }) => <LencanaPeriode periode={row.original} />,
        }),
        kolom.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          cell: ({ row }) => bolehUbah && !row.original.ditutup && <AksiPeriode periode={row.original} />,
        }),
      ]),
    [bolehUbah],
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Hanya satu periode yang aktif. Periode yang ditutup menjadi hanya-baca secara permanen dan tidak dapat dibuka kembali.
      </p>
      <TabelData
        label="Daftar periode akademik"
        kolom={daftarKolom}
        data={data}
        idBaris={(p) => String(p.id)}
        placeholderCari="Cari tahun ajaran atau semester"
        pesanKosong="Belum ada periode akademik."
        aksi={bolehUbah && <FormulirPeriode />}
      />
    </div>
  );
}

function AksiPeriode({ periode }: { periode: BarisPeriode }) {
  const label = labelPeriode(periode);
  return (
    <div className="flex items-center justify-end gap-1">
      <FormulirPeriode awal={periode} />
      {!periode.aktif && (
        <>
          <KonfirmasiAksi
            pemicu={<TombolKonfirmasi label={`Jadikan ${label} periode aktif`} ikon={CircleCheck} />}
            judul={`Jadikan ${label} periode aktif?`}
            deskripsi="Periode yang aktif saat ini akan berhenti menjadi periode aktif. Hanya satu periode yang dapat aktif."
            labelKonfirmasi="Jadikan aktif"
            aksi={() => aktifkanPeriode(periode.id)}
          />
          <KonfirmasiAksi
            pemicu={<TombolKonfirmasi label={`Tutup periode ${label}`} ikon={Lock} berbahaya />}
            judul={`Tutup periode ${label}?`}
            deskripsi={
              <>
                Seluruh data pada periode ini (kelas, nilai, dan portofolio) menjadi hanya-baca.{" "}
                <strong className="font-semibold text-foreground">Penutupan tidak dapat dibatalkan.</strong>
              </>
            }
            labelKonfirmasi="Tutup periode"
            varian="destructive"
            aksi={() => tutupPeriode(periode.id)}
          />
        </>
      )}
    </div>
  );
}

function FormulirPeriode({ awal }: { awal?: BarisPeriode }) {
  return (
    <DialogFormulir
      pemicu={awal ? <TombolUbah label={`Ubah ${labelPeriode(awal)}`} /> : <TombolTambah label="Tambah periode" />}
      judul={awal ? "Ubah periode akademik" : "Tambah periode akademik"}
      deskripsi={awal ? undefined : "Periode baru belum aktif. Jadikan aktif dari daftar setelah disimpan."}
      aksi={simpanPeriode}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          <div className="grid gap-4 sm:grid-cols-2">
            <BidangIsian
              name="tahunAjaran"
              label="Tahun ajaran"
              placeholder="2026/2027"
              defaultValue={nilai("tahunAjaran", awal?.tahunAjaran)}
              galat={galat.tahunAjaran}
              maxLength={9}
            />
            <BidangPilihan
              name="semester"
              label="Semester"
              opsi={OPSI_SEMESTER}
              nilaiAwal={nilai("semester", awal?.semester)}
              galat={galat.semester}
            />
            <BidangIsian
              name="tanggalMulai"
              label="Tanggal mulai"
              type="date"
              defaultValue={nilai("tanggalMulai", awal?.tanggalMulai)}
              galat={galat.tanggalMulai}
            />
            <BidangIsian
              name="tanggalSelesai"
              label="Tanggal selesai"
              type="date"
              defaultValue={nilai("tanggalSelesai", awal?.tanggalSelesai)}
              galat={galat.tanggalSelesai}
            />
          </div>
          <BidangIsian
            name="tenggatNilai"
            label="Tenggat input nilai (opsional)"
            type="date"
            defaultValue={nilai("tenggatNilai", awal?.tenggatNilai)}
            galat={galat.tenggatNilai}
            keterangan="Dipakai untuk pengingat tenggat kepada dosen pengampu."
          />
        </>
      )}
    </DialogFormulir>
  );
}
