import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarFakultas, daftarPerguruanTinggi } from "@/server/data-induk/organisasi";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelFakultas } from "./tabel-fakultas";

export const metadata: Metadata = { title: "Fakultas · Data Induk" };

export default async function HalamanFakultas() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, perguruanTinggi] = await Promise.all([daftarFakultas(fakultasId), daftarPerguruanTinggi()]);
  return (
    <TabelFakultas
      bolehTambah={fakultasId === null}
      opsiPerguruanTinggi={perguruanTinggi.filter((pt) => pt.aktif).map((pt) => ({ nilai: String(pt.id), label: pt.nama }))}
      data={daftar.map((f) => ({
        id: f.id,
        kode: f.kode,
        nama: f.nama,
        aktif: f.aktif,
        perguruanTinggiId: f.perguruanTinggi.id,
        perguruanTinggi: f.perguruanTinggi.nama,
        jumlahProdi: f._count.prodi,
      }))}
    />
  );
}
