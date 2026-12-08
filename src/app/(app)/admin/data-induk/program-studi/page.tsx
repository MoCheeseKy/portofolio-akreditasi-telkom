import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarFakultas, daftarProdi } from "@/server/data-induk/organisasi";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelProdi } from "./tabel-prodi";

export const metadata: Metadata = { title: "Program Studi · Data Induk" };

export default async function HalamanProdi() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, fakultas] = await Promise.all([daftarProdi(fakultasId), daftarFakultas(fakultasId)]);
  return (
    <TabelProdi
      opsiFakultas={fakultas.filter((f) => f.aktif).map((f) => ({ nilai: String(f.id), label: `${f.kode} — ${f.nama}` }))}
      data={daftar.map((p) => ({
        id: p.id,
        kode: p.kode,
        nama: p.nama,
        jenjang: p.jenjang,
        aktif: p.aktif,
        fakultasId: p.fakultas.id,
        fakultas: p.fakultas.nama,
      }))}
    />
  );
}
