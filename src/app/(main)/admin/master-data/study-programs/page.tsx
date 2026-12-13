import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarFakultas, daftarProdi } from "@/server/modules/master-data/academic/organization";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelProdi } from "@/components/_views/Admin/MasterData/StudyPrograms/StudyProgramsTable";

export const metadata: Metadata = { title: "Program Studi - Data Induk" };

export default async function HalamanProdi() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Program Studi" subjudul="Data induk program studi per jenjang dan fakultas">{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, fakultas] = await Promise.all([daftarProdi(fakultasId), daftarFakultas(fakultasId)]);
  return (
    <TabelProdi
      opsiFakultas={fakultas.filter((f) => f.aktif).map((f) => ({ nilai: String(f.id), label: `${f.kode} - ${f.nama}` }))}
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
