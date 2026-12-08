import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";

import { AksesDitolak } from "@/components/tata-letak/akses-ditolak";
import { Halaman } from "@/components/tata-letak/halaman";
import { prisma } from "@/lib/db";
import { JENIS_PERAN } from "@/lib/peran";
import { labelPeriode } from "@/lib/periode";
import { ambilPeranAktif, cekPeran } from "@/server/akses/peran";
import { ambilPeriodeAktif, daftarPeriode } from "@/server/data-induk/periode";
import { dasborKelengkapan, dasborKelengkapanProdi } from "@/server/dasbor/admin-mutu";
import { dasborKaprodi } from "@/server/dasbor/kaprodi";
import { dasborDosen, dasborKoordinator } from "@/server/dasbor/dosen-koordinator";
import { DasborKaprodi } from "./dasbor-kaprodi";
import { DasborKelengkapan, DasborKelengkapanProdi } from "./dasbor-mutu";
import { DasborDosen, DasborKoordinator } from "./dasbor";

export const metadata: Metadata = { title: "Beranda" };

/** UI-02: ringkasan sesuai peran aktif. Dosen dan Koordinator mendapat dasbor KF-LAP-07, Kaprodi KF-LAP-06, Admin dan Penjamin Mutu KF-LAP-08. */
export default async function Beranda({ searchParams }: PageProps<"/beranda">) {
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
            ? `Capaian CPL, Portofolio Mata Kuliah, dan rencana CQI · ${akses.data.keterangan}`
            : `Kelengkapan portofolio per program studi · ${akses.data.keterangan}`
        }
        pilihanPeriode={{
          periodeId: dipilih?.id ?? null,
          opsi: periode.map((p) => ({ nilai: String(p.id), label: `${labelPeriode(p)}${p.ditutup ? " (ditutup)" : ""}` })),
        }}
        varian="polos"
      >
        {!dipilih ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Belum ada periode akademik.</p>
        ) : kaprodi ? (
          <DasborKaprodi {...await dasborKaprodi(lingkup.prodiId, dipilih)} periode={labelPeriode(dipilih)} />
        ) : (
          <div className="flex flex-col gap-6">
            <DasborKelengkapan {...await dasborKelengkapan(lingkup.fakultasId, dipilih.id)} periode={labelPeriode(dipilih)} />
            <DasborKelengkapanProdi {...await dasborKelengkapanProdi(lingkup.fakultasId, dipilih.id)} />
          </div>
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
