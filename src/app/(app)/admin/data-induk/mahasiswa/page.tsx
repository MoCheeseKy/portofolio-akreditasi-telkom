import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarKurikulum } from "@/server/data-induk/akademik";
import { daftarMahasiswa } from "@/server/data-induk/sivitas";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelMahasiswa } from "./tabel-mahasiswa";

export const metadata: Metadata = { title: "Mahasiswa · Data Induk" };

export default async function HalamanMahasiswa() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, kurikulum] = await Promise.all([daftarMahasiswa(fakultasId), daftarKurikulum(fakultasId)]);
  return (
    <TabelMahasiswa
      opsiKurikulum={kurikulum
        .filter((k) => k.aktif)
        .map((k) => ({ nilai: String(k.id), label: `${k.prodi.nama} — ${k.nama}` }))}
      data={daftar.map((m) => ({
        id: m.id,
        nim: m.nim,
        nama: m.nama,
        angkatan: m.angkatan,
        status: m.status,
        kurikulumId: m.kurikulum.id,
        kurikulum: `${m.prodi.nama} — ${m.kurikulum.nama}`,
      }))}
    />
  );
}
