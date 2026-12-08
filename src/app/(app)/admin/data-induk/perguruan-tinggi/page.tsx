import type { Metadata } from "next";

import { cekPeran } from "@/server/akses/peran";
import { daftarPerguruanTinggi } from "@/server/data-induk/organisasi";
import { HalamanDataInduk } from "../_komponen/halaman-data-induk";
import { fakultasLingkup } from "../_komponen/lingkup-admin";
import { TabelPerguruanTinggi } from "./tabel-perguruan-tinggi";

export const metadata: Metadata = { title: "Perguruan Tinggi · Data Induk" };

export default async function HalamanPerguruanTinggi() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>
      {akses.ok && <Isi bolehUbah={fakultasLingkup(akses.data.lingkup) === null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ bolehUbah }: { bolehUbah: boolean }) {
  const daftar = await daftarPerguruanTinggi();
  return (
    <TabelPerguruanTinggi
      bolehUbah={bolehUbah}
      data={daftar.map((pt) => ({
        id: pt.id,
        nama: pt.nama,
        alamat: pt.alamat,
        aktif: pt.aktif,
        jumlahFakultas: pt._count.fakultas,
      }))}
    />
  );
}
