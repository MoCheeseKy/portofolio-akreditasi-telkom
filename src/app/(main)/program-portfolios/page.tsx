import type { Metadata } from "next";
import Link from "next/link";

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
      <section aria-labelledby="judul-daftar" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <h2 id="judul-daftar" className="type-subtitle-2-semibold">
          Daftar portofolio ({daftar.length})
        </h2>
        {daftar.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {opsi
              ? "Belum ada Portofolio Program Studi. Pilih Buat portofolio untuk memulai."
              : "Belum ada Portofolio Program Studi. Portofolio dibuat oleh Kaprodi."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table aria-label="Daftar Portofolio Program Studi">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Kurikulum</TableHead>
                  <TableHead className="text-right">Angkatan</TableHead>
                  <TableHead>Periode pelaporan</TableHead>
                  {lingkup.jenis !== "KAPRODI" && <TableHead>Program studi</TableHead>}
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daftar.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-normal">
                      <span className="font-mono text-xs">{p.kurikulum.kode}</span> {p.kurikulum.nama}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{p.angkatan}</TableCell>
                    <TableCell>{labelPeriode(p.periodeAkademik)}</TableCell>
                    {lingkup.jenis !== "KAPRODI" && <TableCell className="whitespace-normal">{p.prodi.nama}</TableCell>}
                    <TableCell>
                      <Badge variant={LENCANA_STATUS_PORTOFOLIO_PRODI[p.status].varian}>{LENCANA_STATUS_PORTOFOLIO_PRODI[p.status].label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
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
