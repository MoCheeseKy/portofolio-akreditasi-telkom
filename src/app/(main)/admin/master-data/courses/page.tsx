import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarKurikulum, daftarMataKuliah } from "@/server/modules/master-data/academic/academic";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelMataKuliah } from "@/components/_views/Admin/MasterData/Courses/CoursesTable";

export const metadata: Metadata = { title: "Mata Kuliah · Data Induk" };

export default async function HalamanMataKuliah() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Mata Kuliah" subjudul="Daftar mata kuliah per kurikulum beserta SKS, semester, dan sifatnya">{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
  );
}

async function Isi({ fakultasId }: { fakultasId: number | null }) {
  const [daftar, kurikulum] = await Promise.all([daftarMataKuliah(fakultasId), daftarKurikulum(fakultasId)]);
  return (
    <TabelMataKuliah
      opsiKurikulum={kurikulum
        .filter((k) => k.aktif)
        .map((k) => ({ nilai: String(k.id), label: `${k.prodi.nama} — ${k.nama}` }))}
      data={daftar.map((mk) => ({
        id: mk.id,
        kode: mk.kode,
        nama: mk.nama,
        sks: mk.sks,
        semesterKe: mk.semesterKe,
        sifat: mk.sifat,
        aktif: mk.aktif,
        kurikulumId: mk.kurikulum.id,
        kurikulum: `${mk.kurikulum.prodi.nama} — ${mk.kurikulum.nama}`,
      }))}
    />
  );
}
