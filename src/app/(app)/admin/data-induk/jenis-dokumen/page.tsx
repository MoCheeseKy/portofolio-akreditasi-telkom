import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarJenisDokumen } from "@/server/data-induk/referensi";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelJenisDokumen } from "./tabel-jenis-dokumen";

export const metadata: Metadata = { title: "Jenis Dokumen · Data Induk" };

export default async function HalamanJenisDokumen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>
      {akses.ok && <Isi bolehUbah={fakultasLingkup(akses.data.lingkup) === null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ bolehUbah }: { bolehUbah: boolean }) {
  const daftar = await daftarJenisDokumen();
  return (
    <TabelJenisDokumen
      bolehUbah={bolehUbah}
      data={daftar.map((j) => ({
        id: j.id,
        kode: j.kode,
        nama: j.nama,
        level: j.level,
        wajib: j.wajib,
        dibangkitkanSistem: j.dibangkitkanSistem,
        jumlahDokumen: j._count.dokumen,
      }))}
    />
  );
}
