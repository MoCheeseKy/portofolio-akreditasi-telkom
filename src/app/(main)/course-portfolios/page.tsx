import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PilihPeriode } from "@/components/_shared/PeriodSelector";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Prisma } from "@/generated/prisma/client";
import type { JenisPeran } from "@/lib/constants/roles";
import { labelPeriode } from "@/lib/format/periods";
import { LENCANA_STATUS_PORTOFOLIO_MK } from "@/lib/constants/portfolios";
import { ambilPeranAktif, cekPeran } from "@/server/security/access/roles";
import { ambilPeriodeAktif, daftarPeriode } from "@/server/modules/master-data/academic/periods";
import { daftarPortofolioMk, syaratLingkupPortofolio } from "@/server/modules/portfolios/course/queries";

export const metadata: Metadata = { title: "Portofolio Mata Kuliah" };

const PERAN: readonly JenisPeran[] = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"];

/**
 * Daftar Portofolio Mata Kuliah menurut lingkup peran aktif (UI-09, KF-PMK-01). Koordinator langsung
 * dialihkan ke portofolio mata kuliah pada peran aktifnya; Dosen melihat periode perannya.
 */
export default async function HalamanDaftarPortofolioMk({ searchParams }: PageProps<"/course-portfolios">) {
  const [akses, { dosenId }, { periode }] = await Promise.all([cekPeran(PERAN), ambilPeranAktif(), searchParams]);
  const syarat = akses.ok ? syaratLingkupPortofolio(akses.data.lingkup, dosenId) : null;

  if (akses.ok && akses.data.lingkup.jenis === "KOORDINATOR" && syarat) {
    const [milik] = await daftarPortofolioMk(syarat, null);
    if (milik) redirect(`/course-portfolios/${milik.id}`);
  }

  return (
    <Halaman judul="Portofolio Mata Kuliah" subjudul="Satu portofolio untuk setiap mata kuliah yang memiliki kelas pada suatu periode" varian="polos">
      {akses.ok && syarat ? (
        <Isi syarat={syarat} periodeTetap={akses.data.lingkup.jenis === "DOSEN" ? akses.data.lingkup.periodeId : null} periodeDiminta={typeof periode === "string" ? periode : null} />
      ) : (
        <AksesDitolak pesan={akses.ok ? "Peran aktif Anda tidak memiliki Portofolio Mata Kuliah." : akses.pesan} />
      )}
    </Halaman>
  );
}

async function Isi({
  syarat,
  periodeTetap,
  periodeDiminta,
}: {
  syarat: Prisma.PortofolioMkWhereInput;
  /** Periode peran Dosen; tidak dapat diganti di halaman ini. */
  periodeTetap: number | null;
  periodeDiminta: string | null;
}) {
  const [periode, periodeAktif] = await Promise.all([daftarPeriode(), ambilPeriodeAktif()]);
  // Bawaan: periode aktif; bila belum ada, periode terbaru.
  const dipilih =
    periode.find((p) => p.id === periodeTetap) ??
    periode.find((p) => String(p.id) === periodeDiminta) ??
    periode.find((p) => p.id === periodeAktif?.id) ??
    periode[0] ??
    null;
  const daftar = dipilih ? await daftarPortofolioMk(syarat, dipilih.id) : [];

  return (
    <section aria-labelledby="judul-daftar" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="judul-daftar" className="type-subtitle-2-semibold">
          {dipilih ? `Periode ${labelPeriode(dipilih)}` : "Belum ada periode akademik"}
        </h2>
        {periodeTetap === null && periode.length > 0 && (
          <PilihPeriode
            periodeId={dipilih?.id ?? null}
            opsi={periode.map((p) => ({ nilai: String(p.id), label: `${labelPeriode(p)}${p.ditutup ? " (ditutup)" : ""}` }))}
          />
        )}
      </div>
      {daftar.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada Portofolio Mata Kuliah pada periode ini. Portofolio dibuat otomatis ketika mata kuliah mendapat kelas.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Daftar Portofolio Mata Kuliah">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Mata kuliah</TableHead>
                <TableHead>Program studi</TableHead>
                <TableHead className="text-right">Kelas</TableHead>
                <TableHead>Rencana penilaian</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftar.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">{p.mataKuliah.kode}</TableCell>
                  <TableCell className="whitespace-normal">{p.mataKuliah.nama}</TableCell>
                  <TableCell className="whitespace-normal">{p.mataKuliah.kurikulum.prodi.nama}</TableCell>
                  <TableCell className="text-right">{p.jumlahKelas}</TableCell>
                  <TableCell>
                    {p._count.komponenPenilaian > 0 ? `${p._count.komponenPenilaian} komponen` : <span className="text-muted-foreground">Belum disusun</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={LENCANA_STATUS_PORTOFOLIO_MK[p.status].varian}>{LENCANA_STATUS_PORTOFOLIO_MK[p.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/course-portfolios/${p.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      aria-label={`Buka portofolio ${p.mataKuliah.kode} ${p.mataKuliah.nama}`}
                    >
                      Buka
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
