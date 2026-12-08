import type { Metadata } from "next";

import { cekPeran } from "@/server/access/roles";
import { daftarKurikulum } from "@/server/master-data/academic";
import { daftarMahasiswa } from "@/server/master-data/members";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelMahasiswa } from "@/components/_views/Admin/MasterData/Students/StudentsTable";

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
