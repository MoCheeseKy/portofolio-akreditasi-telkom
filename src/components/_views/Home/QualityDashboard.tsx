import Link from "next/link";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BarisKelengkapan, BarisKelengkapanProdi, PortofolioProdiTertahan, PortofolioTertahan } from "@/server/modules/dashboard/queries/admin-quality";
import { LABEL_TAHAPAN, TAHAPAN_DRAF, type TahapanDraf } from "@/server/modules/dashboard/metrics/completeness";
import { LABEL_TAHAPAN_PRODI, TAHAPAN_PRODI, tahapanProdiKosong, type TahapanProdi } from "@/server/modules/dashboard/metrics/program-completeness";
import { TabDasbor, TombolKeteranganTahapan } from "./DashboardTabs";
import { DeretMetrik, KartuPanel } from "./StatCard";

/*
 * Tampilan dasbor Admin dan Penjamin Mutu (KF-LAP-08, UI-02). Angka disusun di server (`server/modules/dashboard`).
 */

export const VARIAN_TAHAPAN: Record<TahapanDraf, "warning" | "secondary" | "outline"> = {
  TANPA_KOORDINATOR: "warning",
  NILAI_DIPROSES: "secondary",
  DOKUMEN_KURANG: "warning",
  MENUNGGU_KUNCI: "outline",
};

const persenDikunci = (dikunci: number, jumlah: number) => (jumlah === 0 ? null : Math.floor((dikunci * 100) / jumlah));

export function BilahDikunci({
  dikunci,
  jumlah,
  label = "Portofolio dikunci",
  kosong = "Belum ada portofolio",
}: {
  dikunci: number;
  jumlah: number;
  label?: string;
  kosong?: string;
}) {
  const persen = persenDikunci(dikunci, jumlah);
  if (persen === null) return <span className="text-xs text-muted-foreground">{kosong}</span>;
  return (
    <div className="flex min-w-40 items-center gap-2.5">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={persen}
        aria-label={label}
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-all", persen === 100 ? "bg-success" : "bg-primary")}
          style={{ width: `${persen}%` }}
        />
      </div>
      <span className="w-24 text-right text-xs font-medium text-foreground tabular-nums">
        {dikunci}/{jumlah} ({persen}%)
      </span>
    </div>
  );
}

function hitungTotalMk(baris: BarisKelengkapan[]) {
  return baris.reduce(
    (a, b) => ({
      jumlah: a.jumlah + b.jumlah,
      dikunci: a.dikunci + b.dikunci,
      tahapan: Object.fromEntries(TAHAPAN_DRAF.map((t) => [t, a.tahapan[t] + b.tahapan[t]])) as Record<TahapanDraf, number>,
    }),
    {
      jumlah: 0,
      dikunci: 0,
      tahapan: { TANPA_KOORDINATOR: 0, NILAI_DIPROSES: 0, DOKUMEN_KURANG: 0, MENUNGGU_KUNCI: 0 } as Record<TahapanDraf, number>,
    },
  );
}

function hitungTotalProdi(baris: BarisKelengkapanProdi[]) {
  return baris.reduce(
    (a, b) => ({
      jumlah: a.jumlah + b.jumlah,
      final: a.final + b.final,
      tahapan: Object.fromEntries(TAHAPAN_PRODI.map((t) => [t, a.tahapan[t] + b.tahapan[t]])) as Record<TahapanProdi, number>,
    }),
    { jumlah: 0, final: 0, tahapan: tahapanProdiKosong() },
  );
}

/**
 * Dasbor terpadu Admin dan Penjamin Mutu: 4 kartu KPI utama di atas + tab Portofolio Mata Kuliah
 * dan Portofolio Program Studi agar kanvas tetap tenang dan tidak menumpuk terlalu banyak tabel sekaligus.
 */
export function DasborMutu({
  periode,
  mk,
  prodi,
}: {
  periode: string;
  mk: { baris: BarisKelengkapan[]; tertahan: PortofolioTertahan[] };
  prodi: { baris: BarisKelengkapanProdi[]; tertahan: PortofolioProdiTertahan[] };
}) {
  const totalMk = hitungTotalMk(mk.baris);
  const totalProdi = hitungTotalProdi(prodi.baris);
  const persenMk = persenDikunci(totalMk.dikunci, totalMk.jumlah);
  const persenProdi = persenDikunci(totalProdi.final, totalProdi.jumlah);
  const drafMk = totalMk.jumlah - totalMk.dikunci;

  return (
    <div className="flex flex-col gap-6">
      <DeretMetrik
        butir={[
          {
            label: "Portofolio MK dikunci",
            nilai: persenMk === null ? "–" : `${persenMk}%`,
            keterangan: `${totalMk.dikunci} dari ${totalMk.jumlah} portofolio · ${periode}`,
          },
          {
            label: "Portofolio MK masih draf",
            nilai: drafMk,
            keterangan: `${totalMk.tahapan.MENUNGGU_KUNCI} menunggu penguncian`,
            sorot: drafMk > 0,
          },
          {
            label: "Portofolio Prodi final",
            nilai: persenProdi === null ? "–" : `${persenProdi}%`,
            keterangan: `${totalProdi.final} dari ${totalProdi.jumlah} angkatan`,
          },
          {
            label: "Tanpa Koordinator",
            nilai: totalMk.tahapan.TANPA_KOORDINATOR,
            keterangan: "Perlu penetapan Admin",
            sorot: totalMk.tahapan.TANPA_KOORDINATOR > 0,
          },
        ]}
      />

      <TabDasbor
        tab={[
          {
            nilai: "mk",
            label: "Portofolio Mata Kuliah",
            lencana: mk.tertahan.length,
            isi: <PanelKelengkapanMk baris={mk.baris} tertahan={mk.tertahan} />,
          },
          {
            nilai: "prodi",
            label: "Portofolio Program Studi",
            lencana: prodi.tertahan.length,
            isi: <DasborKelengkapanProdi baris={prodi.baris} tertahan={prodi.tertahan} />,
          },
        ]}
      />
    </div>
  );
}

function PanelKelengkapanMk({ baris, tertahan }: { baris: BarisKelengkapan[]; tertahan: PortofolioTertahan[] }) {
  const total = hitungTotalMk(baris);
  const namaProdi = new Map(baris.map((b) => [b.prodiId, b.nama]));
  const urutTertahan = [...tertahan].sort((a, b) => TAHAPAN_DRAF.indexOf(a.tahapan) - TAHAPAN_DRAF.indexOf(b.tahapan));

  return (
    <div className="flex flex-col gap-5">
      <KartuPanel
        id="kelengkapan-prodi"
        judul="Kelengkapan Portofolio Mata Kuliah per program studi"
        deskripsi="Portofolio dianggap lengkap bila sudah dikunci. Portofolio Draf dikelompokkan menurut hambatan pertama yang masih ada."
        aksi={
          <TombolKeteranganTahapan
            judul="Tahapan Portofolio Mata Kuliah"
            deskripsi="Setiap portofolio Draf dihitung pada satu kolom hambatan pertama yang masih belum terpenuhi."
            daftar={TAHAPAN_DRAF.map((t) => ({ label: LABEL_TAHAPAN[t].label, keterangan: LABEL_TAHAPAN[t].keterangan }))}
          />
        }
      >
        {baris.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            Belum ada program studi dalam lingkup peran Anda.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Program studi</TableHead>
                  <TableHead className="px-4 py-3">Dikunci</TableHead>
                  {TAHAPAN_DRAF.map((t) => (
                    <TableHead key={t} className="px-4 py-3 text-right">
                      {LABEL_TAHAPAN[t].label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {baris.map((b) => (
                  <TableRow key={b.prodiId} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5">
                      <span className="font-medium text-foreground">{b.nama}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{b.fakultas}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <BilahDikunci dikunci={b.dikunci} jumlah={b.jumlah} />
                    </TableCell>
                    {TAHAPAN_DRAF.map((t) => (
                      <TableCell
                        key={t}
                        className={cn(
                          "px-4 py-3.5 text-right tabular-nums",
                          b.tahapan[t] === 0 ? "text-muted-foreground" : "font-medium text-foreground",
                        )}
                      >
                        {b.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              {baris.length > 1 && (
                <TableFooter>
                  <TableRow>
                    <TableCell className="px-4 py-3 font-semibold">Jumlah</TableCell>
                    <TableCell className="px-4 py-3">
                      <BilahDikunci dikunci={total.dikunci} jumlah={total.jumlah} />
                    </TableCell>
                    {TAHAPAN_DRAF.map((t) => (
                      <TableCell key={t} className="px-4 py-3 text-right font-semibold tabular-nums">
                        {total.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        )}
      </KartuPanel>

      {urutTertahan.length > 0 && (
        <KartuPanel id="portofolio-draf" judul={`Portofolio belum dikunci (${urutTertahan.length})`}>
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Mata kuliah</TableHead>
                  <TableHead className="px-4 py-3">Program studi</TableHead>
                  <TableHead className="px-4 py-3">Tahapan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {urutTertahan.map((p) => (
                  <TableRow key={p.id} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5">
                      <Link href={`/course-portfolios/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                        {p.mataKuliah.kode} · {p.mataKuliah.nama}
                      </Link>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-muted-foreground">{namaProdi.get(p.prodiId) ?? "–"}</TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Badge variant={VARIAN_TAHAPAN[p.tahapan]}>{LABEL_TAHAPAN[p.tahapan].label}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </KartuPanel>
      )}
    </div>
  );
}

export function DasborKelengkapan({ baris, tertahan, periode }: { baris: BarisKelengkapan[]; tertahan: PortofolioTertahan[]; periode: string }) {
  const total = hitungTotalMk(baris);
  const persenTotal = persenDikunci(total.dikunci, total.jumlah);

  return (
    <div className="flex flex-col gap-6">
      <DeretMetrik
        butir={[
          { label: "Portofolio Mata Kuliah", nilai: total.jumlah, keterangan: `Periode ${periode}` },
          {
            label: "Dikunci",
            nilai: persenTotal === null ? "–" : `${persenTotal}%`,
            keterangan: `${total.dikunci} dari ${total.jumlah} portofolio`,
          },
          {
            label: "Masih Draf",
            nilai: total.jumlah - total.dikunci,
            keterangan: `${total.tahapan.MENUNGGU_KUNCI} menunggu penguncian`,
          },
          {
            label: "Tanpa Koordinator",
            nilai: total.tahapan.TANPA_KOORDINATOR,
            keterangan: "Perlu penetapan Admin",
            sorot: total.tahapan.TANPA_KOORDINATOR > 0,
          },
        ]}
      />
      <PanelKelengkapanMk baris={baris} tertahan={tertahan} />
    </div>
  );
}

export const VARIAN_TAHAPAN_PRODI: Record<TahapanProdi, "warning" | "secondary" | "outline"> = {
  BELUM_DIBUAT: "warning",
  MK_BELUM_DIKUNCI: "secondary",
  ANALISIS_KURANG: "secondary",
  PERBAIKAN_KURANG: "secondary",
  KESIMPULAN_KOSONG: "secondary",
  DOKUMEN_KURANG: "warning",
  SIAP_FINAL: "outline",
};

/** KF-LAP-08: kelengkapan Portofolio Program Studi per program studi. */
export function DasborKelengkapanProdi({ baris, tertahan }: { baris: BarisKelengkapanProdi[]; tertahan: PortofolioProdiTertahan[] }) {
  const total = hitungTotalProdi(baris);
  const namaProdi = new Map(baris.map((b) => [b.prodiId, b.nama]));
  const urutTertahan = [...tertahan].sort((a, b) => TAHAPAN_PRODI.indexOf(a.tahapan) - TAHAPAN_PRODI.indexOf(b.tahapan));
  const bilah = (final: number, jumlah: number) => (
    <BilahDikunci dikunci={final} jumlah={jumlah} label="Portofolio Program Studi Final" kosong="Tidak ada angkatan" />
  );

  return (
    <div className="flex flex-col gap-5">
      <KartuPanel
        id="kelengkapan-portofolio-prodi"
        judul="Kelengkapan Portofolio Program Studi per program studi"
        deskripsi="Portofolio dianggap lengkap bila sudah Final; portofolio Draf dikelompokkan menurut hambatan pertama dari syarat finalisasi."
        aksi={
          <TombolKeteranganTahapan
            judul="Tahapan Portofolio Program Studi"
            deskripsi="Satu portofolio seharusnya ada untuk setiap kurikulum aktif dan angkatan dengan mahasiswa Aktif atau Cuti, ditambah portofolio yang sudah dibuat pada periode ini."
            daftar={TAHAPAN_PRODI.map((t) => ({ label: LABEL_TAHAPAN_PRODI[t].label, keterangan: LABEL_TAHAPAN_PRODI[t].keterangan }))}
          />
        }
      >
        {baris.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            Belum ada program studi dalam lingkup peran Anda.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Program studi</TableHead>
                  <TableHead className="px-4 py-3">Final</TableHead>
                  {TAHAPAN_PRODI.map((t) => (
                    <TableHead key={t} className="px-4 py-3 text-right">
                      {LABEL_TAHAPAN_PRODI[t].label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {baris.map((b) => (
                  <TableRow key={b.prodiId} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5">
                      <span className="font-medium text-foreground">{b.nama}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{b.fakultas}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">{bilah(b.final, b.jumlah)}</TableCell>
                    {TAHAPAN_PRODI.map((t) => (
                      <TableCell
                        key={t}
                        className={cn(
                          "px-4 py-3.5 text-right tabular-nums",
                          b.tahapan[t] === 0 ? "text-muted-foreground" : "font-medium text-foreground",
                        )}
                      >
                        {b.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              {baris.length > 1 && (
                <TableFooter>
                  <TableRow>
                    <TableCell className="px-4 py-3 font-semibold">Jumlah</TableCell>
                    <TableCell className="px-4 py-3">{bilah(total.final, total.jumlah)}</TableCell>
                    {TAHAPAN_PRODI.map((t) => (
                      <TableCell key={t} className="px-4 py-3 text-right font-semibold tabular-nums">
                        {total.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        )}
      </KartuPanel>

      {urutTertahan.length > 0 && (
        <KartuPanel id="portofolio-prodi-belum-final" judul={`Portofolio Program Studi belum Final (${urutTertahan.length})`}>
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Kurikulum dan angkatan</TableHead>
                  <TableHead className="px-4 py-3">Program studi</TableHead>
                  <TableHead className="px-4 py-3">Tahapan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {urutTertahan.map((p) => (
                  <TableRow key={p.kunci} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5">
                      {p.id === null ? (
                        <span className="font-medium text-foreground">
                          {p.kurikulum} · Angkatan {p.angkatan}
                        </span>
                      ) : (
                        <Link href={`/program-portfolios/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                          {p.kurikulum} · Angkatan {p.angkatan}
                        </Link>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-muted-foreground">{namaProdi.get(p.prodiId) ?? "–"}</TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Badge variant={VARIAN_TAHAPAN_PRODI[p.tahapan]}>{LABEL_TAHAPAN_PRODI[p.tahapan].label}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </KartuPanel>
      )}
    </div>
  );
}
