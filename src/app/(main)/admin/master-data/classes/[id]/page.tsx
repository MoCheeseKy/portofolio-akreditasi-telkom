import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { labelPeriode } from "@/lib/format/periods";
import { AksesDitolak as GalatAksesDitolak } from "@/server/shared/errors";
import { cekPeran, wajibLingkup } from "@/server/security/access/roles";
import { alasanHanyaBaca, ambilKelas } from "@/server/modules/master-data/academic/classes";
import { daftarDosen } from "@/server/modules/master-data/academic/members";
import { HalamanDataInduk } from "@/components/_views/Admin/MasterData/MasterDataPage";
import { STATUS_NILAI } from "@/components/_views/Admin/MasterData/Classes/class-labels";
import { BagianPengampu } from "@/components/_views/Admin/MasterData/ClassDetail/ClassLecturers";
import { BagianPeserta } from "@/components/_views/Admin/MasterData/ClassDetail/ClassStudents";

export const metadata: Metadata = { title: "Kelas - Data Induk" };

export default async function HalamanDetailKelas({ params }: PageProps<"/admin/master-data/classes/[id]">) {
  const akses = await cekPeran(["ADMIN"]);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <HalamanDataInduk akses={akses} judul="Rincian Kelas" subjudul="Kelola dosen pengampu dan daftar peserta kelas">{akses.ok && <Isi id={id} />}</HalamanDataInduk>;
}

async function Isi({ id }: { id: number }) {
  try {
    await wajibLingkup({ jenis: "kelas", id });
  } catch (galat) {
    if (galat instanceof GalatAksesDitolak) {
      // Kelas yang tidak ada juga ditolak oleh pemeriksaan lingkup; bedakan agar pesannya tepat.
      if (!(await ambilKelas(id))) notFound();
      return <AksesDitolak pesan={galat.message} />;
    }
    throw galat;
  }
  const kelas = await ambilKelas(id);
  if (!kelas) notFound();

  const [hanyaBaca, dosen] = await Promise.all([alasanHanyaBaca(kelas.mataKuliah.id, kelas.periodeAkademik.id), daftarDosen(null)]);
  const status = STATUS_NILAI[kelas.statusNilai];
  const pengampuIds = new Set(kelas.kelasDosen.map((p) => p.dosen.id));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href={`/admin/master-data/classes?periode=${kelas.periodeAkademik.id}`}
          className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Daftar kelas
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="type-subtitle-1-semibold text-foreground">
            {kelas.mataKuliah.kode} {kelas.mataKuliah.nama} - Kelas {kelas.kodeKelas}
          </h2>
          <Badge variant={status.varian}>Nilai {status.label.toLowerCase()}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {kelas.mataKuliah.kurikulum.prodi.nama}, Periode {labelPeriode(kelas.periodeAkademik)}
        </p>
      </div>

      {hanyaBaca && (
        <Alert>
          <Lock aria-hidden="true" />
          <AlertDescription>{hanyaBaca}</AlertDescription>
        </Alert>
      )}

      <div className="border-t border-border pt-6">
        <BagianPengampu
          kelasId={kelas.id}
          hanyaBaca={hanyaBaca !== null}
          data={kelas.kelasDosen.map((p) => ({ dosenId: p.dosen.id, nama: p.dosen.nama, kode: p.dosen.kode, nip: p.dosen.nip, peran: p.peran }))}
          opsiDosen={dosen
            .filter((d) => d.aktif && !pengampuIds.has(d.id))
            .map((d) => ({ nilai: String(d.id), label: d.kode ? `${d.kode} - ${d.nama}` : d.nama }))}
        />
      </div>

      <div className="border-t border-border pt-6">
        <BagianPeserta
          kelasId={kelas.id}
          hanyaBaca={hanyaBaca !== null}
          data={kelas.kelasMahasiswa.map((p) => ({
            id: p.id,
            nim: p.mahasiswa.nim,
            nama: p.mahasiswa.nama,
            angkatan: p.mahasiswa.angkatan,
            prodi: p.mahasiswa.prodi.nama,
            status: p.status,
          }))}
        />
      </div>
    </div>
  );
}
