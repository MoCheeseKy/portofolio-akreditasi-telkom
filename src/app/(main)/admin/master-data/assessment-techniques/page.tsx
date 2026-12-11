import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarTeknikAsesmen } from "@/server/modules/master-data/config/reference";
import { aktifkanTeknikAsesmen, nonaktifkanTeknikAsesmen, simpanTeknikAsesmen } from "../actions";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelReferensi } from "@/components/_views/Admin/MasterData/ReferenceTable";

export const metadata: Metadata = { title: "Teknik Asesmen · Data Induk" };

export default async function HalamanTeknikAsesmen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Teknik Asesmen" subjudul="Referensi teknik asesmen untuk rencana penilaian mata kuliah">
      {akses.ok && <Isi bolehUbah={fakultasLingkup(akses.data.lingkup) === null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ bolehUbah }: { bolehUbah: boolean }) {
  const daftar = await daftarTeknikAsesmen();
  return (
    <TabelReferensi
      bolehUbah={bolehUbah}
      data={daftar.map((t) => ({ id: t.id, nama: t.nama, aktif: t.aktif, jumlahPemakaian: t._count.komponenPenilaian }))}
      konfigurasi={{
        jenis: "teknik asesmen",
        labelPemakaian: "Komponen Penilaian",
        contohNama: "Misalnya Kuis",
        deskripsiFormulir: "Teknik asesmen dipilih Koordinator Mata Kuliah untuk setiap komponen penilaian.",
        akibatNonaktif: "Komponen penilaian yang sudah memakainya tidak berubah, tetapi teknik ini tidak dapat dipilih lagi.",
      }}
      simpan={simpanTeknikAsesmen}
      nonaktifkan={nonaktifkanTeknikAsesmen}
      aktifkan={aktifkanTeknikAsesmen}
    />
  );
}
