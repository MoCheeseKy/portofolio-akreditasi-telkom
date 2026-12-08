import type { Metadata } from "next";

import { cekPeran } from "@/server/access/roles";
import { daftarMetodePembelajaran } from "@/server/master-data/reference";
import { aktifkanMetodePembelajaran, nonaktifkanMetodePembelajaran, simpanMetodePembelajaran } from "../actions";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelReferensi } from "@/components/_views/Admin/MasterData/ReferenceTable";

export const metadata: Metadata = { title: "Metode Pembelajaran · Data Induk" };

export default async function HalamanMetodePembelajaran() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>
      {akses.ok && <Isi bolehUbah={fakultasLingkup(akses.data.lingkup) === null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ bolehUbah }: { bolehUbah: boolean }) {
  const daftar = await daftarMetodePembelajaran();
  return (
    <TabelReferensi
      bolehUbah={bolehUbah}
      data={daftar.map((m) => ({ id: m.id, nama: m.nama, aktif: m.aktif, jumlahPemakaian: m._count.cpmk }))}
      konfigurasi={{
        jenis: "metode pembelajaran",
        labelPemakaian: "CPMK",
        contohNama: "Misalnya Studi Kasus",
        deskripsiFormulir: "Metode pembelajaran dipilih Koordinator Mata Kuliah untuk setiap CPMK.",
        akibatNonaktif: "CPMK yang sudah memakainya tidak berubah, tetapi metode ini tidak dapat dipilih lagi.",
      }}
      simpan={simpanMetodePembelajaran}
      nonaktifkan={nonaktifkanMetodePembelajaran}
      aktifkan={aktifkanMetodePembelajaran}
    />
  );
}
