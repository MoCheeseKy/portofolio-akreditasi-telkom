import Link from "next/link";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LENCANA_STATUS_CQI } from "@/lib/constants/cqi";
import { LENCANA_STATUS_PORTOFOLIO_MK } from "@/lib/constants/portfolios";
import { LENCANA_STATUS_PORTOFOLIO_PRODI } from "@/lib/constants/portfolios";
import type { BarisKelengkapan, PortofolioTertahan } from "@/server/modules/dashboard/queries/admin-quality";
import { LABEL_TAHAPAN, TAHAPAN_DRAF } from "@/server/modules/dashboard/metrics/completeness";
import type { BarisCqi, CapaianKurikulum, CapaianSel } from "@/server/modules/dashboard/queries/program-head";
import { BilahDikunci, VARIAN_TAHAPAN } from "./QualityDashboard";

/*
 * Tampilan dasbor Kaprodi (KF-LAP-06, UI-02). Angka disusun di server (`server/dasbor/kaprodi.ts`).
 */

const kelasTautan = "font-medium text-primary underline-offset-4 hover:underline";

interface DasborKaprodiProps {
  periode: string;
  capaian: CapaianKurikulum[];
  kelengkapan: BarisKelengkapan | null;
  tertahan: PortofolioTertahan[];
  cqi: { jumlah: number; baris: BarisCqi[] };
}

export function DasborKaprodi({ periode, capaian, kelengkapan, tertahan, cqi }: DasborKaprodiProps) {
  const jumlah = kelengkapan?.jumlah ?? 0;
  const dikunci = kelengkapan?.dikunci ?? 0;
  const angkatanBerportofolio = capaian.flatMap((k) => k.baris).filter((b) => b.portofolio);
  const belumTercapai = angkatanBerportofolio.reduce((n, b) => n + Object.values(b.capaian).filter((c) => c.tercapai === false).length, 0);
  const urutTertahan = [...tertahan].sort((a, b) => TAHAPAN_DRAF.indexOf(a.tahapan) - TAHAPAN_DRAF.indexOf(b.tahapan));

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Portofolio Mata Kuliah", nilai: String(jumlah), keterangan: `Periode ${periode}` },
          { label: "Dikunci", nilai: String(dikunci), keterangan: `${jumlah - dikunci} masih Draf` },
          {
            label: "CPL belum tercapai",
            nilai: String(belumTercapai),
            keterangan: `Dari ${angkatanBerportofolio.length} angkatan yang memiliki Portofolio Program Studi`,
          },
          { label: "CQI belum selesai", nilai: String(cqi.jumlah), keterangan: "Mata kuliah dan program studi" },
        ].map((b) => (
          <div key={b.label} className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-sm">
            <dt className="text-sm text-muted-foreground">{b.label}</dt>
            <dd className="type-heading-5 text-foreground tabular-nums">{b.nilai}</dd>
            <dd className="text-xs text-muted-foreground">{b.keterangan}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="capaian-angkatan" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h2 id="capaian-angkatan" className="type-subtitle-2-semibold">
            Capaian CPL per angkatan
          </h2>
          <p className="text-sm text-muted-foreground">
            Diambil dari Portofolio Program Studi terbaru setiap angkatan hingga periode {periode}. Portofolio Final memakai angka yang dibekukan saat
            finalisasi; portofolio Draf dihitung dari Portofolio Mata Kuliah yang sudah dikunci.
          </p>
        </div>
        {capaian.length === 0 ? (
          <p className="text-sm text-muted-foreground">Program studi ini belum memiliki kurikulum.</p>
        ) : (
          capaian.map((k) => <TabelCapaian key={k.kurikulum.id} data={k} />)
        )}
      </section>

      <section aria-labelledby="status-portofolio-mk" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h2 id="status-portofolio-mk" className="type-subtitle-2-semibold">
            Portofolio Mata Kuliah per status
          </h2>
          <p className="text-sm text-muted-foreground">
            Periode {periode}. Portofolio Draf dikelompokkan menurut hambatan pertama yang masih ada, sama dengan dasbor Admin dan Penjamin Mutu.
          </p>
        </div>
        {jumlah === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada Portofolio Mata Kuliah pada periode ini.</p>
        ) : (
          <>
            <BilahDikunci dikunci={dikunci} jumlah={jumlah} />
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {TAHAPAN_DRAF.map((t) => (
                <div key={t} className="flex flex-col gap-1 rounded-lg border border-border p-3">
                  <dt className="text-sm text-muted-foreground">{LABEL_TAHAPAN[t].label}</dt>
                  <dd className={cn("type-subtitle-1-semibold tabular-nums", (kelengkapan?.tahapan[t] ?? 0) === 0 && "text-muted-foreground")}>
                    {kelengkapan?.tahapan[t] ?? 0}
                  </dd>
                  <dd className="text-xs text-muted-foreground">{LABEL_TAHAPAN[t].keterangan}</dd>
                </div>
              ))}
            </dl>
            {urutTertahan.length > 0 && (
              <Table aria-label="Portofolio Mata Kuliah belum dikunci">
                <TableHeader>
                  <TableRow>
                    <TableHead>Mata kuliah belum dikunci</TableHead>
                    <TableHead>Tahapan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {urutTertahan.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <Link href={`/course-portfolios/${p.id}`} className={kelasTautan}>
                          {p.mataKuliah.kode} {p.mataKuliah.nama}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={VARIAN_TAHAPAN[p.tahapan]}>{LABEL_TAHAPAN[p.tahapan].label}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="cqi-belum-selesai" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h2 id="cqi-belum-selesai" className="type-subtitle-2-semibold">
            Rencana CQI belum selesai ({cqi.jumlah})
          </h2>
          <p className="text-sm text-muted-foreground">
            CQI mata kuliah dan rencana perbaikan program studi berstatus Direncanakan atau Berjalan, dari seluruh periode. Status CQI mata kuliah
            diperbarui Koordinator pada portofolio periode berikutnya.
            {cqi.jumlah > cqi.baris.length && ` Ditampilkan ${cqi.baris.length} terbaru.`}
          </p>
        </div>
        {cqi.baris.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada rencana CQI yang belum selesai.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table aria-label="Rencana CQI belum selesai">
              <TableHeader>
                <TableRow>
                  <TableHead>Sumber</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead>Masalah</TableHead>
                  <TableHead>Penanggung jawab</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cqi.baris.map((c) => {
                  const lencana =
                    c.sumber === "MK" ? LENCANA_STATUS_PORTOFOLIO_MK[c.statusPortofolio] : LENCANA_STATUS_PORTOFOLIO_PRODI[c.statusPortofolio];
                  return (
                    <TableRow key={c.kunci}>
                      <TableCell className="min-w-56 align-top whitespace-normal">
                        <Link href={c.tautan} className={kelasTautan}>
                          {c.pemilik}
                        </Link>
                        <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          {c.sumber === "MK" ? "CQI mata kuliah" : "Rencana perbaikan"} · <Badge variant={lencana.varian}>{lencana.label}</Badge>
                        </span>
                      </TableCell>
                      <TableCell className="align-top whitespace-nowrap">{c.periode}</TableCell>
                      <TableCell className="max-w-md min-w-56 align-top whitespace-normal">
                        {c.kode && <span className="mr-1 font-mono text-xs">{c.kode}</span>}
                        <span className="whitespace-pre-line">{c.masalah}</span>
                      </TableCell>
                      <TableCell className="align-top whitespace-normal">{c.penanggungJawab}</TableCell>
                      <TableCell className="align-top whitespace-normal">{c.waktu}</TableCell>
                      <TableCell className="align-top">
                        <Badge variant={LENCANA_STATUS_CQI[c.status].varian}>{LENCANA_STATUS_CQI[c.status].label}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function SelCapaian({ sel }: { sel: CapaianSel | undefined }) {
  if (!sel) return <span className="text-muted-foreground">–</span>;
  if (sel.persen === null) return <span className="text-muted-foreground">Belum diukur</span>;
  return (
    <span className={cn("font-medium tabular-nums", sel.tercapai ? "text-success" : "text-destructive")}>
      {sel.persen}%<span className="sr-only">{sel.tercapai ? ", tercapai" : ", belum tercapai"}</span>
    </span>
  );
}

function TabelCapaian({ data }: { data: CapaianKurikulum }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">
        Kurikulum {data.kurikulum.kode} · {data.kurikulum.nama}
      </h3>
      {data.baris.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada mahasiswa maupun Portofolio Program Studi pada kurikulum ini.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label={`Capaian CPL per angkatan kurikulum ${data.kurikulum.kode}`}>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Angkatan</TableHead>
                <TableHead>Portofolio Program Studi</TableHead>
                {data.cpl.map((c) => (
                  <TableHead key={c.id} className="text-right">
                    {c.kode}
                    {!c.aktif && <span className="block text-xs font-normal text-muted-foreground">nonaktif</span>}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.baris.map((b) => (
                <TableRow key={b.angkatan}>
                  <TableCell className="align-top">
                    <span className="font-medium tabular-nums">{b.angkatan}</span>
                    <span className="block text-xs text-muted-foreground">{b.jumlahMahasiswa} mahasiswa</span>
                  </TableCell>
                  <TableCell className="align-top whitespace-normal">
                    {b.portofolio ? (
                      <>
                        <Link href={`/program-portfolios/${b.portofolio.id}?bagian=rekap`} className={kelasTautan}>
                          {b.portofolio.periode}
                        </Link>
                        <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Badge variant={LENCANA_STATUS_PORTOFOLIO_PRODI[b.portofolio.status].varian}>
                            {LENCANA_STATUS_PORTOFOLIO_PRODI[b.portofolio.status].label}
                          </Badge>
                          S = {b.portofolio.standar}%
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">Belum ada portofolio</span>
                    )}
                  </TableCell>
                  {data.cpl.map((c) => (
                    <TableCell key={c.id} className="text-right align-top">
                      {b.portofolio ? <SelCapaian sel={b.capaian[c.id]} /> : <span className="text-muted-foreground">–</span>}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
