import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarTeknikAsesmen } from "@/server/data-induk/referensi";
import { aktifkanTeknikAsesmen, nonaktifkanTeknikAsesmen, simpanTeknikAsesmen } from "../actions";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelReferensi } from "../_komponen/tabel-referensi";

export const metadata: Metadata = { title: "Teknik Asesmen · Data Induk" };

export default async function HalamanTeknikAsesmen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>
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
