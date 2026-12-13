import type { Metadata } from "next";

import { labelPeriode } from "@/lib/format/periods";
import { cekPeran } from "@/server/security/access/roles";
import { daftarMataKuliah } from "@/server/modules/master-data/academic/academic";
import { daftarKelas } from "@/server/modules/master-data/academic/classes";
import { ambilPeriodeAktif, daftarPeriode } from "@/server/modules/master-data/academic/periods";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelKelas } from "@/components/_views/Admin/MasterData/Classes/ClassesTable";

export const metadata: Metadata = { title: "Kelas - Data Induk" };

export default async function HalamanKelas({ searchParams }: PageProps<"/admin/master-data/classes">) {
  const akses = await cekPeran(["ADMIN"]);
  const { periode } = await searchParams;
  return (
    <HalamanDataInduk akses={akses} judul="Kelas" subjudul="Daftar kelas per periode akademik beserta pengampu dan pesertanya">
      {akses.ok && <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} periodeDiminta={typeof periode === "string" ? periode : null} />}
    </HalamanDataInduk>
  );
}

async function Isi({ fakultasId, periodeDiminta }: { fakultasId: number | null; periodeDiminta: string | null }) {
  const [periode, periodeAktif, mataKuliah] = await Promise.all([daftarPeriode(), ambilPeriodeAktif(), daftarMataKuliah(fakultasId)]);
  // Bawaan: periode aktif; bila belum ada, periode terbaru.
  const dipilih =
    periode.find((p) => String(p.id) === periodeDiminta) ?? periode.find((p) => p.id === periodeAktif?.id) ?? periode[0] ?? null;
  const kelas = dipilih ? await daftarKelas(fakultasId, dipilih.id) : [];

  return (
    <TabelKelas
      periodeId={dipilih?.id ?? null}
      opsiPeriode={periode.map((p) => ({ nilai: String(p.id), label: `${labelPeriode(p)}${p.ditutup ? " (ditutup)" : ""}` }))}
      opsiPeriodeTerbuka={periode.filter((p) => !p.ditutup).map((p) => ({ nilai: String(p.id), label: labelPeriode(p) }))}
      opsiMataKuliah={mataKuliah
        .filter((mk) => mk.aktif)
        .map((mk) => ({ nilai: String(mk.id), label: `${mk.kode} ${mk.nama} (${mk.kurikulum.nama})` }))}
      data={kelas.map((k) => ({
        id: k.id,
        kodeKelas: k.kodeKelas,
        mataKuliahId: k.mataKuliah.id,
        mataKuliah: `${k.mataKuliah.kode} ${k.mataKuliah.nama}`,
        periodeId: k.periodeAkademik.id,
        periodeDitutup: k.periodeAkademik.ditutup,
        pengampu: k.kelasDosen.map((p) => p.dosen.kode ?? p.dosen.nama),
        jumlahPeserta: k._count.kelasMahasiswa,
        statusNilai: k.statusNilai,
        kosong: k.statusNilai === "DRAF" && k._count.kelasMahasiswa === 0 && k._count.dokumen === 0,
      }))}
    />
  );
}
