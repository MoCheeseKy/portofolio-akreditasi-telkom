import type { Metadata } from "next";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { KartuBagian } from "@/components/_shared/SectionCard";
import { TabBagian } from "@/components/_shared/SectionTabs";
import { labelPeriode } from "@/lib/format/periods";
import { keTeksTanggal, tanggalHariIni } from "@/lib/format/date";
import { daftarKoordinator, daftarPenugasanKaprodi } from "@/server/modules/master-data/config/assignments";
import { cekPeran } from "@/server/security/access/roles";
import { daftarProdi } from "@/server/modules/master-data/academic/organization";
import { ambilPeriodeAktif, daftarPeriode } from "@/server/modules/master-data/academic/periods";
import { daftarDosen } from "@/server/modules/master-data/academic/members";
import { fakultasLingkup } from "@/components/_views/Admin/admin-scope";
import { TabelKaprodi, type StatusPenugasan } from "@/components/_views/Admin/Assignments/ProgramHeadsTable";
import { TabelKoordinator } from "@/components/_views/Admin/Assignments/CoordinatorsTable";

export const metadata: Metadata = { title: "Penugasan" };

/** UI-04: penetapan Kaprodi per program studi dan Koordinator Mata Kuliah per periode (KF-AUT-07, 08). */
export default async function HalamanPenugasan({ searchParams }: PageProps<"/admin/assignments">) {
  const akses = await cekPeran(["ADMIN"]);
  const { periode } = await searchParams;
  return (
    <Halaman judul="Penugasan" subjudul="Tetapkan Kaprodi dan Koordinator Mata Kuliah; peran mereka mengikuti penugasan ini" varian="polos">
      {akses.ok ? (
        <Isi fakultasId={fakultasLingkup(akses.data.lingkup)} periodeDiminta={typeof periode === "string" ? periode : null} />
      ) : (
        <AksesDitolak pesan={akses.pesan} />
      )}
    </Halaman>
  );
}

async function Isi({ fakultasId, periodeDiminta }: { fakultasId: number | null; periodeDiminta: string | null }) {
  const [kaprodi, prodi, dosen, periode, periodeAktif] = await Promise.all([
    daftarPenugasanKaprodi(fakultasId),
    daftarProdi(fakultasId),
    daftarDosen(null),
    daftarPeriode(),
    ambilPeriodeAktif(),
  ]);
  const dipilih =
    periode.find((p) => String(p.id) === periodeDiminta) ?? periode.find((p) => p.id === periodeAktif?.id) ?? periode[0] ?? null;
  const koordinator = dipilih ? await daftarKoordinator(fakultasId, dipilih.id) : [];

  const hariIni = tanggalHariIni();
  const statusKaprodi = (mulai: Date, selesai: Date | null): StatusPenugasan =>
    selesai ? "BERAKHIR" : mulai > hariIni ? "DIJADWALKAN" : "MENJABAT";
  const prodiBerkaprodi = new Set(kaprodi.filter((k) => k.tanggalSelesai === null).map((k) => k.prodi.id));
  const opsiDosen = dosen
    .filter((d) => d.aktif)
    .map((d) => ({ nilai: String(d.id), label: d.kode ? `${d.kode} - ${d.nama}` : d.nama }));

  return (
    <TabBagian
      awal={periodeDiminta !== null ? "koordinator" : "kaprodi"}
      tab={[
        {
          nilai: "kaprodi",
          label: "Kaprodi",
          lencana: kaprodi.length,
          isi: (
            <KartuBagian
              id="judul-kaprodi"
              judul="Kaprodi"
              keterangan="Satu program studi hanya memiliki satu Kaprodi yang menjabat. Akhiri penugasan lama sebelum menetapkan Kaprodi baru."
            >
              <TabelKaprodi
                data={kaprodi.map((k) => ({
                  id: k.id,
                  prodi: k.prodi.nama,
                  dosen: k.dosen.kode ? `${k.dosen.kode} - ${k.dosen.nama}` : k.dosen.nama,
                  dosenNonaktif: !k.dosen.aktif,
                  tanggalMulai: keTeksTanggal(k.tanggalMulai),
                  tanggalSelesai: k.tanggalSelesai ? keTeksTanggal(k.tanggalSelesai) : null,
                  status: statusKaprodi(k.tanggalMulai, k.tanggalSelesai),
                }))}
                prodiTanpaKaprodi={prodi
                  .filter((p) => p.aktif && !prodiBerkaprodi.has(p.id))
                  .map((p) => ({ nilai: String(p.id), label: p.nama }))}
                opsiDosen={opsiDosen}
                hariIni={keTeksTanggal(hariIni)}
              />
            </KartuBagian>
          ),
        },
        {
          nilai: "koordinator",
          label: "Koordinator Mata Kuliah",
          lencana: koordinator.length,
          isi: (
            <KartuBagian
              id="judul-koordinator"
              judul="Koordinator Mata Kuliah"
              keterangan="Satu Koordinator untuk setiap mata kuliah pada satu periode, mencakup seluruh kelas paralelnya. Daftar memuat mata kuliah yang memiliki kelas pada periode terpilih."
            >
              <TabelKoordinator
                periodeId={dipilih?.id ?? null}
                periodeDitutup={dipilih?.ditutup ?? false}
                labelPeriodeDipilih={dipilih ? labelPeriode(dipilih) : null}
                opsiPeriode={periode.map((p) => ({ nilai: String(p.id), label: `${labelPeriode(p)}${p.ditutup ? " (ditutup)" : ""}` }))}
                opsiDosen={opsiDosen}
                data={koordinator.map((mk) => {
                  const pengampu = new Map(mk.kelas.flatMap((k) => k.kelasDosen.map((kd) => [kd.dosen.id, kd.dosen.kode ?? kd.dosen.nama] as const)));
                  // PRD 5: mata kuliah dengan satu kelas mengusulkan dosen pengampu utamanya sebagai Koordinator.
                  const utama = mk.kelas.length === 1 ? mk.kelas[0]!.kelasDosen.filter((kd) => kd.peran === "UTAMA") : [];
                  const k = mk.penugasanKoordinator[0]?.dosen ?? null;
                  return {
                    mataKuliahId: mk.id,
                    kode: mk.kode,
                    nama: mk.nama,
                    kurikulum: mk.kurikulum.kode,
                    kelas: mk.kelas.map((kl) => kl.kodeKelas),
                    pengampu: [...pengampu.values()],
                    koordinatorId: k?.id ?? null,
                    koordinator: k ? (k.kode ? `${k.kode} - ${k.nama}` : k.nama) : null,
                    usulanId: utama.length === 1 ? utama[0]!.dosen.id : null,
                  };
                })}
              />
            </KartuBagian>
          ),
        },
      ]}
    />
  );
}
