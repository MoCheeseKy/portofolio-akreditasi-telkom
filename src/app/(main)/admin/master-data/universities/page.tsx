import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarPerguruanTinggi } from "@/server/modules/master-data/academic/organization";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelPerguruanTinggi } from "@/components/_views/Admin/MasterData/Universities/UniversitiesTable";

export const metadata: Metadata = { title: "Perguruan Tinggi · Data Induk" };

export default async function HalamanPerguruanTinggi() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Perguruan Tinggi" subjudul="Data induk perguruan tinggi penyelenggara program studi">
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
