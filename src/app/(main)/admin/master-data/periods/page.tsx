import type { Metadata } from "next";

import { keTeksTanggal } from "@/lib/date";
import { cekPeran } from "@/server/access/roles";
import { daftarPeriode } from "@/server/master-data/periods";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelPeriode } from "@/components/_views/Admin/MasterData/Periods/PeriodsTable";

export const metadata: Metadata = { title: "Periode Akademik · Data Induk" };

export default async function HalamanPeriode() {
  const akses = await cekPeran(["ADMIN"]);
  return (
    <HalamanDataInduk akses={akses}>
      {akses.ok && <Isi bolehUbah={fakultasLingkup(akses.data.lingkup) === null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ bolehUbah }: { bolehUbah: boolean }) {
  const daftar = await daftarPeriode();
  return (
    <TabelPeriode
      bolehUbah={bolehUbah}
      data={daftar.map((p) => ({
        id: p.id,
        tahunAjaran: p.tahunAjaran,
        semester: p.semester,
        tanggalMulai: keTeksTanggal(p.tanggalMulai),
        tanggalSelesai: keTeksTanggal(p.tanggalSelesai),
        tenggatNilai: p.tenggatNilai ? keTeksTanggal(p.tenggatNilai) : null,
        aktif: p.aktif,
        ditutup: p.ditutup,
        jumlahKelas: p._count.kelas,
      }))}
    />
  );
}
