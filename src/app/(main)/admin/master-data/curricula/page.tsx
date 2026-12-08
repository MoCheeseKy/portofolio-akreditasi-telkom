import type { Metadata } from "next";

import { cekPeran } from "@/server/access/roles";
import { daftarKurikulum } from "@/server/master-data/academic";
import { daftarProdi } from "@/server/master-data/organization";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelKurikulum } from "@/components/_views/Admin/MasterData/Curricula/CurriculaTable";

export const metadata: Metadata = { title: "Kurikulum · Data Induk" };

export default async function HalamanKurikulum() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, prodi] = await Promise.all([daftarKurikulum(fakultasId), daftarProdi(fakultasId)]);
  return (
    <TabelKurikulum
      opsiProdi={prodi.filter((p) => p.aktif).map((p) => ({ nilai: String(p.id), label: p.nama }))}
      data={daftar.map((k) => ({
        id: k.id,
        kode: k.kode,
        nama: k.nama,
        tahunPenerapan: k.tahunPenerapan,
        aktif: k.aktif,
        prodiId: k.prodi.id,
        prodi: k.prodi.nama,
        jumlahMataKuliah: k._count.mataKuliah,
      }))}
    />
  );
}
