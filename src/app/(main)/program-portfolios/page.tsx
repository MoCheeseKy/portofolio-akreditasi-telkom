import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JenisPeran } from "@/lib/constants/roles";
import { labelPeriode } from "@/lib/format/periods";
import { LENCANA_STATUS_PORTOFOLIO_PRODI } from "@/lib/constants/portfolios";
import { cekPeran } from "@/server/security/access/roles";
import { daftarPortofolioProdi, syaratLingkupPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { opsiBuatPortofolioProdi } from "@/server/modules/portfolios/program/lifecycle";
import { BuatPortofolioProdi } from "@/components/_views/ProgramPortfolios/List/CreateProgramPortfolioDialog";

export const metadata: Metadata = { title: "Portofolio Program Studi" };

const PERAN: readonly JenisPeran[] = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI"];

/** UI-12: daftar Portofolio Program Studi menurut lingkup peran aktif; Kaprodi dapat membuat portofolio (KF-PPS-01). */
export default async function HalamanDaftarPortofolioProdi() {
  const akses = await cekPeran(PERAN);
  const syarat = akses.ok ? syaratLingkupPortofolioProdi(akses.data.lingkup) : null;
  if (!akses.ok || !syarat) {
    return (
      <Halaman judul="Portofolio Program Studi" subjudul="Capaian CPL satu angkatan pada satu kurikulum dan satu periode pelaporan">
        <AksesDitolak pesan={akses.ok ? "Peran aktif Anda tidak memiliki Portofolio Program Studi." : akses.pesan} />
      </Halaman>
    );
  }

  const lingkup = akses.data.lingkup;
  const [daftar, opsi] = await Promise.all([
    daftarPortofolioProdi(syarat),
    lingkup.jenis === "KAPRODI" ? opsiBuatPortofolioProdi(lingkup.prodiId) : null,
  ]);

  return (
    <Halaman
      judul="Portofolio Program Studi"
      subjudul={`Capaian CPL satu angkatan pada satu kurikulum dan satu periode pelaporan · ${akses.data.keterangan}`}
      aksi={opsi && <BuatPortofolioProdi opsi={opsi} />}
      varian="polos"
    >
      <section aria-labelledby="judul-daftar" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="judul-daftar" className="type-subtitle-2-semibold">
            Daftar portofolio
          </h2>
          <span className="text-xs text-muted-foreground">{daftar.length} portofolio</span>
        </div>
        {daftar.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-14 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <GraduationCap aria-hidden="true" className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Belum ada Portofolio Program Studi</p>
              <p className="text-xs text-muted-foreground">
                {opsi ? "Pilih Buat portofolio di kanan atas untuk memulai." : "Portofolio Program Studi dibuat oleh Kaprodi."}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table aria-label="Daftar Portofolio Program Studi">
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Kurikulum</TableHead>
                  <TableHead className="px-4 py-3 text-right">Angkatan</TableHead>
                  <TableHead className="px-4 py-3">Periode pelaporan</TableHead>
                  {lingkup.jenis !== "KAPRODI" && <TableHead className="px-4 py-3">Program studi</TableHead>}
                  <TableHead className="px-4 py-3">Status</TableHead>
                  <TableHead className="px-4 py-3">
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daftar.map((p) => (
                  <TableRow key={p.id} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      <span className="mr-1.5 font-mono text-xs text-muted-foreground">{p.kurikulum.kode}</span>
                      <span className="font-medium text-foreground">{p.kurikulum.nama}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right font-medium tabular-nums">{p.angkatan}</TableCell>
                    <TableCell className="px-4 py-3.5 text-muted-foreground">{labelPeriode(p.periodeAkademik)}</TableCell>
                    {lingkup.jenis !== "KAPRODI" && (
                      <TableCell className="px-4 py-3.5 whitespace-normal text-muted-foreground">{p.prodi.nama}</TableCell>
                    )}
                    <TableCell className="px-4 py-3.5">
                      <Badge variant={LENCANA_STATUS_PORTOFOLIO_PRODI[p.status].varian}>{LENCANA_STATUS_PORTOFOLIO_PRODI[p.status].label}</Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">
                      <Link
                        href={`/program-portfolios/${p.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                        aria-label={`Buka portofolio ${p.kurikulum.kode} angkatan ${p.angkatan}`}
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
    </Halaman>
  );
}
