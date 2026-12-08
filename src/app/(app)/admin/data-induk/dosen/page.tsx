import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarProdi } from "@/server/data-induk/organisasi";
import { daftarDosen } from "@/server/data-induk/sivitas";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelDosen } from "./tabel-dosen";

export const metadata: Metadata = { title: "Dosen · Data Induk" };

export default async function HalamanDosen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, prodi] = await Promise.all([daftarDosen(fakultasId), daftarProdi(fakultasId)]);
  return (
    <TabelDosen
      // Dosen tanpa homebase hanya dapat dikelola Admin seluruh data.
      bolehTanpaHomebase={fakultasId === null}
      opsiProdi={prodi.filter((p) => p.aktif).map((p) => ({ nilai: String(p.id), label: p.nama }))}
      data={daftar.map((d) => ({
        id: d.id,
        kode: d.kode,
        nama: d.nama,
        nip: d.nip,
        nidn: d.nidn,
        sudahBerkataSandi: d.pengguna.akunAuth.length > 0,
        aktif: d.aktif,
        prodiId: d.prodi?.id ?? null,
        prodi: d.prodi?.nama ?? null,
      }))}
    />
  );
}
