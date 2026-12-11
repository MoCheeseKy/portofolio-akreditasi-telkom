import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarJenisDokumen } from "@/server/modules/master-data/config/reference";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelJenisDokumen } from "@/components/_views/Admin/MasterData/DocumentTypes/DocumentTypesTable";

export const metadata: Metadata = { title: "Jenis Dokumen · Data Induk" };

export default async function HalamanJenisDokumen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Jenis Dokumen" subjudul="Referensi jenis dokumen pendukung wajib dan opsional pada portofolio">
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
