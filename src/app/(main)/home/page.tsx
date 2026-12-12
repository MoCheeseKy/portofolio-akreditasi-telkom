import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { PilihPeriode } from "@/components/_shared/PeriodSelector";
import { prisma } from "@/server/infra/db";
import { JENIS_PERAN } from "@/lib/constants/roles";
import { labelPeriode } from "@/lib/format/periods";
import { ambilPeranAktif, cekPeran } from "@/server/security/access/roles";
import { ambilPeriodeAktif, daftarPeriode } from "@/server/modules/master-data/academic/periods";
import { dasborKelengkapan, dasborKelengkapanProdi } from "@/server/modules/dashboard/queries/admin-quality";
import { dasborKaprodi } from "@/server/modules/dashboard/queries/program-head";
import { dasborDosen, dasborKoordinator } from "@/server/modules/dashboard/queries/lecturer-coordinator";
import { DasborKaprodi } from "@/components/_views/Home/ProgramHeadDashboard";
import { DasborMutu } from "@/components/_views/Home/QualityDashboard";
import { DasborDosen, DasborKoordinator } from "@/components/_views/Home/Dashboard";

export const metadata: Metadata = { title: "Beranda" };

/** UI-02: ringkasan sesuai peran aktif. Dosen dan Koordinator mendapat dasbor KF-LAP-07, Kaprodi KF-LAP-06, Admin dan Penjamin Mutu KF-LAP-08. */
export default async function Beranda({ searchParams }: PageProps<"/home">) {
  // Beranda terbuka untuk semua peran; pengguna tanpa peran mendapat petunjuk menghubungi Admin.
  const akses = await cekPeran(JENIS_PERAN);
  if (!akses.ok) {
    return (
      <Halaman judul="Beranda" subjudul="Ringkasan portofolio sesuai peran aktif Anda">
        <AksesDitolak judul="Belum ada peran" pesan={akses.pesan} />
      </Halaman>
    );
  }

  const lingkup = akses.data.lingkup;
  if (lingkup.jenis === "DOSEN") {
    const [{ dosenId }, periode] = await Promise.all([
      ambilPeranAktif(),
      prisma.periodeAkademik.findUniqueOrThrow({ where: { id: lingkup.periodeId }, select: { tahunAjaran: true, semester: true } }),
    ]);
    const data = dosenId === null ? [] : await dasborDosen(dosenId, lingkup.periodeId);
    return (
      <Halaman judul="Beranda" subjudul="Kemajuan input nilai dan status CPMK kelas yang Anda ampu" varian="polos">
        <DasborDosen data={data} periode={labelPeriode(periode)} />
      </Halaman>
    );
  }
  if (lingkup.jenis === "KOORDINATOR") {
    const data = await dasborKoordinator(lingkup.mataKuliahId, lingkup.periodeId);
    return (
      <Halaman judul="Beranda" subjudul="Kemajuan input nilai dan status CPMK mata kuliah yang Anda koordinasikan" varian="polos">
        <DasborKoordinator data={data} />
      </Halaman>
    );
  }

  if (lingkup.jenis === "ADMIN" || lingkup.jenis === "PENJAMIN_MUTU" || lingkup.jenis === "KAPRODI") {
    const [{ periode: diminta }, periode, periodeAktif] = await Promise.all([searchParams, daftarPeriode(), ambilPeriodeAktif()]);
    // Bawaan: periode aktif; bila belum ada, periode terbaru (sama dengan daftar portofolio).
    const dipilih = periode.find((p) => String(p.id) === diminta) ?? periode.find((p) => p.id === periodeAktif?.id) ?? periode[0] ?? null;
    const kaprodi = lingkup.jenis === "KAPRODI";
    return (
      <Halaman
        judul="Beranda"
        subjudul={
          kaprodi
            ? `Capaian CPL, Portofolio Mata Kuliah, dan rencana CQI (${akses.data.keterangan})`
            : lingkup.fakultasId === null
              ? "Kelengkapan portofolio per program studi"
              : `Kelengkapan portofolio per program studi (${akses.data.keterangan})`
        }
        aksi={
          periode.length > 0 ? (
            <PilihPeriode
              periodeId={dipilih?.id ?? null}
              opsi={periode.map((p) => ({ nilai: String(p.id), label: `${labelPeriode(p)}${p.ditutup ? " (ditutup)" : ""}` }))}
            />
          ) : undefined
        }
        varian="polos"
      >
        {!dipilih ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Belum ada periode akademik.</p>
        ) : kaprodi ? (
          <DasborKaprodi {...await dasborKaprodi(lingkup.prodiId, dipilih)} periode={labelPeriode(dipilih)} />
        ) : (
          <IsiDasborMutu fakultasId={lingkup.fakultasId} periodeId={dipilih.id} periode={labelPeriode(dipilih)} />
        )}
      </Halaman>
    );
  }
  return (
    <Halaman judul="Beranda" subjudul="Ringkasan portofolio sesuai peran aktif Anda">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/5">
          <LayoutDashboard aria-hidden="true" className="size-6 text-primary" />
        </div>
        <h2 className="type-subtitle-2-semibold text-foreground">Belum ada ringkasan untuk ditampilkan</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Ringkasan untuk peran {akses.data.label} ({akses.data.keterangan}) akan muncul di sini.
        </p>
      </div>
    </Halaman>
  );
}

async function IsiDasborMutu({ fakultasId, periodeId, periode }: { fakultasId: number | null; periodeId: number; periode: string }) {
  const [mk, prodi] = await Promise.all([dasborKelengkapan(fakultasId, periodeId), dasborKelengkapanProdi(fakultasId, periodeId)]);
  return <DasborMutu periode={periode} mk={mk} prodi={prodi} />;
}
