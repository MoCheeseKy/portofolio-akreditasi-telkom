import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LABEL_BOBOT, LABEL_MENGULANG } from "@/lib/constants/parameters";
import { bulatkan, jumlahkan, type Decimal } from "@/lib/calculations";
import { labelPeriode } from "@/lib/format/periods";
import { ambilRekapCpl, daftarPortofolioMkBelumDikunci, telusuriNilaiCpmk, type RekapSatuCpl } from "@/server/modules/portfolios/program/recap";

/*
 * Bagian 4 Portofolio Program Studi: Rekapitulasi Capaian CPL (KF-PPS-05 s.d. 08). Angka dihitung di server
 * (`server/program-portfolios/rekap.ts`); tampilan dibulatkan dua desimal.
 */

export const tampil = (nilai: Decimal) => bulatkan(nilai).toString().replace(".", ",");

export function Kartu({
  judul,
  id,
  keterangan,
  aksi,
  children,
}: {
  judul: string;
  id: string;
  keterangan?: ReactNode;
  aksi?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="type-subtitle-2-semibold">
            {judul}
          </h2>
          {keterangan && <p className="text-sm text-muted-foreground">{keterangan}</p>}
        </div>
        {aksi}
      </div>
      {children}
    </section>
  );
}

export function StatusCpl({ tercapai }: { tercapai: boolean | null }) {
  if (tercapai === null) return <Badge variant="outline">Belum diukur</Badge>;
  return tercapai ? <Badge variant="success">Tercapai</Badge> : <Badge variant="warning">Belum tercapai</Badge>;
}

/**
 * Bagian 4: daftar portofolio belum dikunci, ringkasan, lalu rincian kontributor per CPL. Portofolio FINAL
 * (`alasanPengecualian` bukan `undefined`) menampilkan salinan beku dan alasan pengecualiannya, bukan daftar terkini.
 */
export async function RekapCpl({ portofolioProdiId, alasanPengecualian }: { portofolioProdiId: number; alasanPengecualian?: string | null }) {
  const final = alasanPengecualian !== undefined;
  const [hasil, belumDikunci] = await Promise.all([
    ambilRekapCpl(portofolioProdiId),
    final ? Promise.resolve([]) : daftarPortofolioMkBelumDikunci(portofolioProdiId),
  ]);
  if (!hasil) return null;
  const standar = tampil(hasil.standar);

  return (
    <>
      {final ? (
        <Kartu
          judul="Pengecualian saat finalisasi"
          id="judul-pengecualian"
          keterangan="Rekapitulasi di bawah ini adalah salinan beku saat portofolio difinalkan (KF-HIT-04)."
        >
          {alasanPengecualian ? (
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">
                Portofolio difinalkan meskipun ada Portofolio Mata Kuliah kontributor yang belum dikunci (KF-PPS-18). Alasan Kaprodi:
              </p>
              <p className="text-sm whitespace-pre-line">{alasanPengecualian}</p>
            </div>
          ) : (
            <p className="text-sm text-success">Semua Portofolio Mata Kuliah kontributor sudah dikunci saat portofolio difinalkan.</p>
          )}
        </Kartu>
      ) : (
        <Kartu
          judul={`Portofolio Mata Kuliah belum dikunci (${belumDikunci.length})`}
          id="judul-belum-dikunci"
          keterangan="Mata kuliah kontributor yang diikuti angkatan ini hingga periode pelaporan. Nilainya belum masuk rekapitulasi sampai portofolionya dikunci."
        >
          {belumDikunci.length === 0 ? (
            <p className="text-sm text-success">Semua Portofolio Mata Kuliah kontributor sudah dikunci.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table aria-label="Portofolio Mata Kuliah belum dikunci">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Mata kuliah</TableHead>
                    <TableHead>Periode</TableHead>
                    <TableHead>Koordinator Mata Kuliah</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {belumDikunci.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="whitespace-normal">
                        <Link href={`/course-portfolios/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                          {p.mataKuliah.kode} {p.mataKuliah.nama}
                        </Link>
                      </TableCell>
                      <TableCell>{labelPeriode(p.periodeAkademik)}</TableCell>
                      <TableCell className={cn(!p.koordinator && "text-muted-foreground")}>{p.koordinator ?? "Belum ditetapkan"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Kartu>
      )}

      <Kartu
        judul="Ringkasan capaian CPL"
        id="judul-ringkasan-cpl"
        keterangan={
          <>
            Standar minimal capaian {standar}% · Pembobotan: {LABEL_BOBOT[hasil.metode]} · Mahasiswa mengulang: {LABEL_MENGULANG[hasil.aturan]}.{" "}
            {hasil.beku
              ? "Salinan beku saat portofolio difinalkan, dihitung dari Portofolio Mata Kuliah berstatus Dikunci hingga periode pelaporan."
              : "Dihitung dari Portofolio Mata Kuliah berstatus Dikunci hingga periode pelaporan."}
          </>
        }
      >
        {hasil.rekap.length === 0 ? (
          <p className="text-sm text-muted-foreground">Kurikulum ini belum memiliki CPL aktif.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table aria-label="Ringkasan capaian CPL">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>CPL</TableHead>
                  <TableHead className="text-right">Kontributor berdata</TableHead>
                  <TableHead className="text-right">Capaian</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hasil.rekap.map((r) => (
                  <TableRow key={r.cpl.id}>
                    <TableCell>
                      <a href={`#cpl-${r.cpl.id}`} className="font-mono text-xs text-primary underline-offset-4 hover:underline">
                        {r.cpl.kode}
                      </a>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.baris.filter((b) => b.rataRata !== null).length} dari {r.baris.length}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.persen ? `${tampil(r.persen)}%` : "–"}</TableCell>
                    <TableCell>
                      <StatusCpl tercapai={r.tercapai} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Kartu>

      {hasil.rekap.map((r) => (
        <RincianCpl key={r.cpl.id} rekap={r} portofolioProdiId={portofolioProdiId} />
      ))}
    </>
  );
}

/** KF-PPS-05: baris setiap CPMK kontributor dengan skor "skor (maksimum)", total, dan persentase capaian. */
function RincianCpl({ rekap: r, portofolioProdiId }: { rekap: RekapSatuCpl; portofolioProdiId: number }) {
  return (
    <section
      id={`cpl-${r.cpl.id}`}
      aria-labelledby={`judul-cpl-${r.cpl.id}`}
      className="flex scroll-mt-24 flex-col gap-4 rounded-xl bg-card p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-3xl flex-col gap-1">
          <h2 id={`judul-cpl-${r.cpl.id}`} className="type-subtitle-2-semibold">
            {r.cpl.kode}
          </h2>
          <p className="text-sm text-muted-foreground">{r.cpl.rumusan}</p>
        </div>
        <StatusCpl tercapai={r.tercapai} />
      </div>
      {r.baris.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada CPMK dengan keterkaitan yang disetujui ke CPL ini.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label={`Kontributor ${r.cpl.kode}`}>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Mata kuliah</TableHead>
                <TableHead>CPMK</TableHead>
                <TableHead className="text-right">Mahasiswa</TableHead>
                <TableHead className="text-right">Rata-rata angkatan</TableHead>
                <TableHead className="text-right">Skor (maksimum)</TableHead>
                <TableHead>
                  <span className="sr-only">Telusuri</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {r.baris.map((b) => (
                <TableRow key={b.cpmkId}>
                  <TableCell className="whitespace-normal">
                    <span className="font-mono text-xs">{b.mataKuliah.kode}</span> {b.mataKuliah.nama}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{b.kodeCpmk}</TableCell>
                  <TableCell className="text-right tabular-nums">{b.jumlahMahasiswa}</TableCell>
                  {b.rataRata && b.skor && b.bobotEfektif ? (
                    <>
                      <TableCell className="text-right tabular-nums">{tampil(b.rataRata)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {tampil(b.skor)} ({tampil(b.bobotEfektif)})
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/program-portfolios/${portofolioProdiId}?bagian=rekap&cpmk=${b.cpmkId}`}
                          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                          aria-label={`Telusuri nilai ${b.kodeCpmk} ${b.mataKuliah.kode}`}
                        >
                          Telusuri
                        </Link>
                      </TableCell>
                    </>
                  ) : (
                    <TableCell colSpan={3} className="text-sm text-muted-foreground">
                      Belum ada nilai dari portofolio Dikunci; tidak dihitung.
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4} className="font-medium">
                  Total
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {r.persen ? `${tampil(r.totalSkor)} (${tampil(r.totalMaks)})` : "–"}
                </TableCell>
                <TableCell />
              </TableRow>
              <TableRow>
                <TableCell colSpan={4} className="font-medium">
                  Capaian {r.cpl.kode}
                </TableCell>
                <TableCell className={cn("text-right font-semibold tabular-nums", r.tercapai === false && "text-warning")}>
                  {r.persen ? `${tampil(r.persen)}%` : "Belum diukur"}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </section>
  );
}

/** KF-PPS-08: nilai mahasiswa yang menjadi dasar rata-rata satu CPMK, dengan tautan ke Portofolio Mata Kuliahnya. */
export async function TelusurCpmk({ portofolioProdiId, cpmkId }: { portofolioProdiId: number; cpmkId: number }) {
  const data = await telusuriNilaiCpmk(portofolioProdiId, cpmkId);
  const kembali = (
    <Link href={`/program-portfolios/${portofolioProdiId}?bagian=rekap`} className={buttonVariants({ variant: "outline", size: "sm" })}>
      <ArrowLeft aria-hidden="true" />
      Kembali ke rekapitulasi
    </Link>
  );
  if (!data) {
    return (
      <Kartu judul="Penelusuran CPMK" id="judul-telusur" aksi={kembali}>
        <p className="text-sm text-muted-foreground">CPMK ini bukan kontributor CPL pada kurikulum portofolio ini.</p>
      </Kartu>
    );
  }
  const rata = data.mahasiswa.length > 0 ? jumlahkan(data.mahasiswa.map((m) => m.nilai)).dividedBy(data.mahasiswa.length) : null;
  return (
    <Kartu
      judul={`Penelusuran ${data.cpmk.kode} · ${data.cpmk.mataKuliah.kode} ${data.cpmk.mataKuliah.nama}`}
      id="judul-telusur"
      keterangan={
        <>
          {data.cpmk.rumusan} Nilai mahasiswa angkatan ini dari Portofolio Mata Kuliah Dikunci; bila mengulang, dipakai{" "}
          {LABEL_MENGULANG[data.aturan].toLowerCase()}.
        </>
      }
      aksi={kembali}
    >
      {data.mahasiswa.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada nilai dari Portofolio Mata Kuliah Dikunci.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label={`Nilai ${data.cpmk.kode}`}>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>NIM</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead className="text-right">Nilai CPMK</TableHead>
                <TableHead>Portofolio Mata Kuliah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.mahasiswa.map((m) => (
                <TableRow key={m.nim}>
                  <TableCell className="font-mono text-xs">{m.nim}</TableCell>
                  <TableCell className="whitespace-normal">{m.nama}</TableCell>
                  <TableCell className="text-right tabular-nums">{tampil(m.nilai)}</TableCell>
                  <TableCell>
                    <Link href={`/course-portfolios/${m.portofolioMkId}?bagian=analisis`} className="text-primary underline-offset-4 hover:underline">
                      Periode {labelPeriode(m.periode)}
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            {rata && (
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2} className="font-medium">
                    Rata-rata angkatan ({data.mahasiswa.length} mahasiswa)
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{tampil(rata)}</TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      )}
    </Kartu>
  );
}
