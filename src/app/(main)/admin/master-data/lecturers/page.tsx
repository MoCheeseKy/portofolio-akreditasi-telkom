import type { Metadata } from "next";

import { cekPeran } from "@/server/security/access/roles";
import { daftarProdi } from "@/server/modules/master-data/academic/organization";
import { daftarDosen } from "@/server/modules/master-data/academic/members";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelDosen } from "@/components/_views/Admin/MasterData/Lecturers/LecturersTable";

export const metadata: Metadata = { title: "Dosen - Data Induk" };

export default async function HalamanDosen() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses} judul="Dosen" subjudul="Data induk dosen, homebase program studi, dan akun masuk">{akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} />}</HalamanDataInduk>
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
