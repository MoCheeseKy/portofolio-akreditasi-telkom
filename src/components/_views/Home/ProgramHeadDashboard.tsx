import Link from "next/link";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LENCANA_STATUS_CQI } from "@/lib/constants/cqi";
import { LENCANA_STATUS_PORTOFOLIO_MK, LENCANA_STATUS_PORTOFOLIO_PRODI } from "@/lib/constants/portfolios";
import type { BarisKelengkapan, PortofolioTertahan } from "@/server/modules/dashboard/queries/admin-quality";
import { LABEL_TAHAPAN, TAHAPAN_DRAF } from "@/server/modules/dashboard/metrics/completeness";
import type { BarisCqi, CapaianKurikulum, CapaianSel } from "@/server/modules/dashboard/queries/program-head";
import { TabDasbor, TombolKeteranganTahapan } from "./DashboardTabs";
import { BilahDikunci, VARIAN_TAHAPAN } from "./QualityDashboard";
import { DeretMetrik, KartuPanel } from "./StatCard";

/*
 * Tampilan dasbor Kaprodi (KF-LAP-06, UI-02). Angka disusun di server (`server/modules/dashboard/queries/program-head`).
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
      <DeretMetrik
        butir={[
          { label: "Portofolio Mata Kuliah", nilai: jumlah, keterangan: `Periode ${periode}` },
          { label: "Dikunci", nilai: dikunci, keterangan: `${jumlah - dikunci} masih Draf` },
          {
            label: "CPL belum tercapai",
            nilai: belumTercapai,
            keterangan: `Dari ${angkatanBerportofolio.length} angkatan berportofolio`,
            sorot: belumTercapai > 0,
          },
          {
            label: "CQI belum selesai",
            nilai: cqi.jumlah,
            keterangan: "Mata kuliah dan program studi",
            sorot: cqi.jumlah > 0,
          },
        ]}
      />

      <TabDasbor
        tab={[
          {
            nilai: "cpl",
            label: "Capaian CPL",
            isi: (
              <KartuPanel
                id="capaian-angkatan"
                judul="Capaian CPL per angkatan"
                deskripsi={`Diambil dari Portofolio Program Studi terbaru setiap angkatan hingga periode ${periode}. Portofolio Final memakai angka saat finalisasi; Draf dihitung dari Portofolio MK yang sudah dikunci.`}
              >
                {capaian.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
                    Program studi ini belum memiliki kurikulum.
                  </p>
                ) : (
                  <div className="flex flex-col gap-5">
                    {capaian.map((k) => (
                      <TabelCapaian key={k.kurikulum.id} data={k} />
                    ))}
                  </div>
                )}
              </KartuPanel>
            ),
          },
          {
            nilai: "mk",
            label: "Portofolio Mata Kuliah",
            lencana: urutTertahan.length,
            isi: (
              <KartuPanel
                id="status-portofolio-mk"
                judul="Portofolio Mata Kuliah per status"
                deskripsi={`Periode ${periode}. Portofolio Draf dikelompokkan menurut hambatan pertama yang masih ada.`}
                aksi={
                  <TombolKeteranganTahapan
                    judul="Tahapan Portofolio Mata Kuliah"
                    deskripsi="Setiap portofolio Draf dikelompokkan pada hambatan pertama yang belum terpenuhi."
                    daftar={TAHAPAN_DRAF.map((t) => ({ label: LABEL_TAHAPAN[t].label, keterangan: LABEL_TAHAPAN[t].keterangan }))}
                  />
                }
              >
                {jumlah === 0 ? (
                  <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
                    Belum ada Portofolio Mata Kuliah pada periode ini.
                  </p>
                ) : (
                  <div className="flex flex-col gap-5">
                    <BilahDikunci dikunci={dikunci} jumlah={jumlah} />
                    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {TAHAPAN_DRAF.map((t) => {
                        const angka = kelengkapan?.tahapan[t] ?? 0;
                        return (
                          <div key={t} className="flex flex-col gap-1 rounded-xl border border-border bg-muted/25 p-3.5">
                            <dt className="text-xs font-medium text-muted-foreground">{LABEL_TAHAPAN[t].label}</dt>
                            <dd className={cn("font-heading text-xl font-bold tabular-nums", angka === 0 && "text-muted-foreground")}>{angka}</dd>
                          </div>
                        );
                      })}
                    </dl>
                    {urutTertahan.length > 0 && (
                      <div className="overflow-x-auto rounded-xl border border-border">
                        <Table aria-label="Portofolio Mata Kuliah belum dikunci">
                          <TableHeader className="bg-muted/45">
                            <TableRow>
                              <TableHead className="px-4 py-3">Mata kuliah belum dikunci</TableHead>
                              <TableHead className="px-4 py-3">Tahapan</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {urutTertahan.map((p) => (
                              <TableRow key={p.id} className="transition-colors hover:bg-muted/35">
                                <TableCell className="px-4 py-3.5">
                                  <Link href={`/course-portfolios/${p.id}`} className={kelasTautan}>
                                    {p.mataKuliah.kode} - {p.mataKuliah.nama}
                                  </Link>
                                </TableCell>
                                <TableCell className="px-4 py-3.5">
                                  <Badge variant={VARIAN_TAHAPAN[p.tahapan]}>{LABEL_TAHAPAN[p.tahapan].label}</Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                )}
              </KartuPanel>
            ),
          },
          {
            nilai: "cqi",
            label: "Rencana CQI",
            lencana: cqi.jumlah,
            isi: (
              <KartuPanel
                id="cqi-belum-selesai"
                judul={`Rencana CQI belum selesai (${cqi.jumlah})`}
                deskripsi={`CQI mata kuliah dan rencana perbaikan program studi berstatus Direncanakan atau Berjalan dari seluruh periode.${
                  cqi.jumlah > cqi.baris.length ? ` Ditampilkan ${cqi.baris.length} terbaru.` : ""
                }`}
              >
                {cqi.baris.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
                    Tidak ada rencana CQI yang belum selesai.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <Table aria-label="Rencana CQI belum selesai">
                      <TableHeader className="bg-muted/45">
                        <TableRow>
                          <TableHead className="px-4 py-3">Sumber</TableHead>
                          <TableHead className="px-4 py-3">Periode</TableHead>
                          <TableHead className="px-4 py-3">Masalah</TableHead>
                          <TableHead className="px-4 py-3">Penanggung jawab</TableHead>
                          <TableHead className="px-4 py-3">Waktu</TableHead>
                          <TableHead className="px-4 py-3">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {cqi.baris.map((c) => {
                          const lencana =
                            c.sumber === "MK"
                              ? LENCANA_STATUS_PORTOFOLIO_MK[c.statusPortofolio]
                              : LENCANA_STATUS_PORTOFOLIO_PRODI[c.statusPortofolio];
                          return (
                            <TableRow key={c.kunci} className="transition-colors hover:bg-muted/35">
                              <TableCell className="min-w-56 px-4 py-3.5 align-top whitespace-normal">
                                <Link href={c.tautan} className={kelasTautan}>
                                  {c.pemilik}
                                </Link>
                                <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <span>{c.sumber === "MK" ? "CQI mata kuliah" : "Rencana perbaikan"}</span>
                                  <Badge variant={lencana.varian}>{lencana.label}</Badge>
                                </span>
                              </TableCell>
                              <TableCell className="px-4 py-3.5 align-top text-xs whitespace-nowrap text-muted-foreground">{c.periode}</TableCell>
                              <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-normal">
                                {c.kode && <span className="mr-1.5 font-mono text-xs text-muted-foreground">{c.kode}</span>}
                                <span className="whitespace-pre-line">{c.masalah}</span>
                              </TableCell>
                              <TableCell className="px-4 py-3.5 align-top whitespace-normal">{c.penanggungJawab}</TableCell>
                              <TableCell className="px-4 py-3.5 align-top whitespace-normal text-muted-foreground">{c.waktu}</TableCell>
                              <TableCell className="px-4 py-3.5 align-top">
                                <Badge variant={LENCANA_STATUS_CQI[c.status].varian}>{LENCANA_STATUS_CQI[c.status].label}</Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </KartuPanel>
            ),
          },
        ]}
      />
    </div>
  );
}

function SelCapaian({ sel }: { sel: CapaianSel | undefined }) {
  if (!sel) return <span className="text-muted-foreground">–</span>;
  if (sel.persen === null) return <span className="text-xs text-muted-foreground">Belum diukur</span>;
  return (
    <span className={cn("font-semibold tabular-nums", sel.tercapai ? "text-success" : "text-destructive")}>
      {sel.persen}%<span className="sr-only">{sel.tercapai ? ", tercapai" : ", belum tercapai"}</span>
    </span>
  );
}

function TabelCapaian({ data }: { data: CapaianKurikulum }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="font-heading text-sm font-semibold text-foreground">
        Kurikulum {data.kurikulum.kode} - {data.kurikulum.nama}
      </h3>
      {data.baris.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-5 py-6 text-center text-sm text-muted-foreground">
          Belum ada mahasiswa maupun Portofolio Program Studi pada kurikulum ini.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <Table aria-label={`Capaian CPL per angkatan kurikulum ${data.kurikulum.kode}`}>
            <TableHeader className="bg-muted/45">
              <TableRow>
                <TableHead className="px-4 py-3">Angkatan</TableHead>
                <TableHead className="px-4 py-3">Portofolio Program Studi</TableHead>
                {data.cpl.map((c) => (
                  <TableHead key={c.id} className="px-3 py-3 text-right">
                    {c.kode}
                    {!c.aktif && <span className="block text-[11px] font-normal text-muted-foreground">nonaktif</span>}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.baris.map((b) => (
                <TableRow key={b.angkatan} className="transition-colors hover:bg-muted/35">
                  <TableCell className="px-4 py-3.5 align-top">
                    <span className="font-semibold tabular-nums">{b.angkatan}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{b.jumlahMahasiswa} mahasiswa</span>
                  </TableCell>
                  <TableCell className="px-4 py-3.5 align-top whitespace-normal">
                    {b.portofolio ? (
                      <>
                        <Link href={`/program-portfolios/${b.portofolio.id}?bagian=rekap`} className={kelasTautan}>
                          {b.portofolio.periode}
                        </Link>
                        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Badge variant={LENCANA_STATUS_PORTOFOLIO_PRODI[b.portofolio.status].varian}>
                            {LENCANA_STATUS_PORTOFOLIO_PRODI[b.portofolio.status].label}
                          </Badge>
                          S = {b.portofolio.standar}%
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">Belum ada portofolio</span>
                    )}
                  </TableCell>
                  {data.cpl.map((c) => (
                    <TableCell key={c.id} className="px-3 py-3.5 text-right align-top">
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
