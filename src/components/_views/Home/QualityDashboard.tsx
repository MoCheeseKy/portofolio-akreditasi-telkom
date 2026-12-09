import Link from "next/link";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BarisKelengkapan, BarisKelengkapanProdi, PortofolioProdiTertahan, PortofolioTertahan } from "@/server/modules/dashboard/queries/admin-quality";
import { LABEL_TAHAPAN, TAHAPAN_DRAF, type TahapanDraf } from "@/server/modules/dashboard/metrics/completeness";
import { LABEL_TAHAPAN_PRODI, TAHAPAN_PRODI, tahapanProdiKosong, type TahapanProdi } from "@/server/modules/dashboard/metrics/program-completeness";

/*
 * Tampilan dasbor Admin dan Penjamin Mutu (KF-LAP-08, UI-02). Angka disusun di server (`server/dasbor`).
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
  if (persen === null) return <span className="text-sm text-muted-foreground">{kosong}</span>;
  return (
    <div className="flex min-w-40 items-center gap-2">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={persen}
        aria-label={label}
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full", persen === 100 ? "bg-success" : "bg-primary")} style={{ width: `${persen}%` }} />
      </div>
      <span className="w-24 text-right text-sm tabular-nums">
        {dikunci}/{jumlah} ({persen}%)
      </span>
    </div>
  );
}

export function DasborKelengkapan({ baris, tertahan, periode }: { baris: BarisKelengkapan[]; tertahan: PortofolioTertahan[]; periode: string }) {
  const total = baris.reduce(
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
  const namaProdi = new Map(baris.map((b) => [b.prodiId, b.nama]));
  const persenTotal = persenDikunci(total.dikunci, total.jumlah);
  const urutTertahan = [...tertahan].sort((a, b) => TAHAPAN_DRAF.indexOf(a.tahapan) - TAHAPAN_DRAF.indexOf(b.tahapan));

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Portofolio Mata Kuliah", nilai: String(total.jumlah), keterangan: `Periode ${periode}` },
          { label: "Dikunci", nilai: persenTotal === null ? "–" : `${persenTotal}%`, keterangan: `${total.dikunci} dari ${total.jumlah} portofolio` },
          { label: "Masih Draf", nilai: String(total.jumlah - total.dikunci), keterangan: `${total.tahapan.MENUNGGU_KUNCI} menunggu penguncian` },
          { label: "Tanpa Koordinator", nilai: String(total.tahapan.TANPA_KOORDINATOR), keterangan: "Perlu penetapan Admin" },
        ].map((b) => (
          <div key={b.label} className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-sm">
            <dt className="text-sm text-muted-foreground">{b.label}</dt>
            <dd className="type-heading-5 text-foreground tabular-nums">{b.nilai}</dd>
            <dd className="text-xs text-muted-foreground">{b.keterangan}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="kelengkapan-prodi" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h2 id="kelengkapan-prodi" className="type-subtitle-2-semibold">
            Kelengkapan Portofolio Mata Kuliah per program studi
          </h2>
          <p className="text-sm text-muted-foreground">
            Portofolio dianggap lengkap bila sudah dikunci. Portofolio Draf dikelompokkan menurut hambatan pertama yang masih ada.
          </p>
        </div>
        {baris.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada program studi dalam lingkup peran Anda.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Program studi</TableHead>
                <TableHead>Dikunci</TableHead>
                {TAHAPAN_DRAF.map((t) => (
                  <TableHead key={t} className="text-right">
                    {LABEL_TAHAPAN[t].label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {baris.map((b) => (
                <TableRow key={b.prodiId}>
                  <TableCell>
                    <span className="font-medium">{b.nama}</span>
                    <span className="block text-xs text-muted-foreground">{b.fakultas}</span>
                  </TableCell>
                  <TableCell>
                    <BilahDikunci dikunci={b.dikunci} jumlah={b.jumlah} />
                  </TableCell>
                  {TAHAPAN_DRAF.map((t) => (
                    <TableCell key={t} className={cn("text-right tabular-nums", b.tahapan[t] === 0 && "text-muted-foreground")}>
                      {b.tahapan[t]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
            {baris.length > 1 && (
              <TableFooter>
                <TableRow>
                  <TableCell className="font-medium">Jumlah</TableCell>
                  <TableCell>
                    <BilahDikunci dikunci={total.dikunci} jumlah={total.jumlah} />
                  </TableCell>
                  {TAHAPAN_DRAF.map((t) => (
                    <TableCell key={t} className="text-right tabular-nums">
                      {total.tahapan[t]}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            )}
          </Table>
        )}
        <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
          {TAHAPAN_DRAF.map((t) => (
            <li key={t}>
              <span className="font-medium text-foreground">{LABEL_TAHAPAN[t].label}:</span> {LABEL_TAHAPAN[t].keterangan}
            </li>
          ))}
        </ul>
      </section>

      {urutTertahan.length > 0 && (
        <section aria-labelledby="portofolio-draf" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
          <h2 id="portofolio-draf" className="type-subtitle-2-semibold">
            Portofolio belum dikunci ({urutTertahan.length})
          </h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mata kuliah</TableHead>
                <TableHead>Program studi</TableHead>
                <TableHead>Tahapan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {urutTertahan.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/course-portfolios/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                      {p.mataKuliah.kode} {p.mataKuliah.nama}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{namaProdi.get(p.prodiId) ?? "–"}</TableCell>
                  <TableCell>
                    <Badge variant={VARIAN_TAHAPAN[p.tahapan]}>{LABEL_TAHAPAN[p.tahapan].label}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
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

/** KF-LAP-08: kelengkapan Portofolio Program Studi per program studi (keputusan pemilik produk, 7 Desember 2026). */
export function DasborKelengkapanProdi({ baris, tertahan }: { baris: BarisKelengkapanProdi[]; tertahan: PortofolioProdiTertahan[] }) {
  const total = baris.reduce(
    (a, b) => ({
      jumlah: a.jumlah + b.jumlah,
      final: a.final + b.final,
      tahapan: Object.fromEntries(TAHAPAN_PRODI.map((t) => [t, a.tahapan[t] + b.tahapan[t]])) as Record<TahapanProdi, number>,
    }),
    { jumlah: 0, final: 0, tahapan: tahapanProdiKosong() },
  );
  const namaProdi = new Map(baris.map((b) => [b.prodiId, b.nama]));
  const urutTertahan = [...tertahan].sort((a, b) => TAHAPAN_PRODI.indexOf(a.tahapan) - TAHAPAN_PRODI.indexOf(b.tahapan));
  const bilah = (final: number, jumlah: number) => (
    <BilahDikunci dikunci={final} jumlah={jumlah} label="Portofolio Program Studi Final" kosong="Tidak ada angkatan" />
  );

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="kelengkapan-portofolio-prodi" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h2 id="kelengkapan-portofolio-prodi" className="type-subtitle-2-semibold">
            Kelengkapan Portofolio Program Studi per program studi
          </h2>
          <p className="text-sm text-muted-foreground">
            Satu portofolio seharusnya ada untuk setiap kurikulum aktif dan angkatan yang memiliki mahasiswa Aktif atau Cuti, ditambah portofolio yang
            sudah dibuat pada periode ini. Portofolio dianggap lengkap bila sudah Final; portofolio Draf dikelompokkan menurut hambatan pertama dari
            syarat finalisasi.
          </p>
        </div>
        {baris.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada program studi dalam lingkup peran Anda.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Program studi</TableHead>
                  <TableHead>Final</TableHead>
                  {TAHAPAN_PRODI.map((t) => (
                    <TableHead key={t} className="text-right">
                      {LABEL_TAHAPAN_PRODI[t].label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {baris.map((b) => (
                  <TableRow key={b.prodiId}>
                    <TableCell>
                      <span className="font-medium">{b.nama}</span>
                      <span className="block text-xs text-muted-foreground">{b.fakultas}</span>
                    </TableCell>
                    <TableCell>{bilah(b.final, b.jumlah)}</TableCell>
                    {TAHAPAN_PRODI.map((t) => (
                      <TableCell key={t} className={cn("text-right tabular-nums", b.tahapan[t] === 0 && "text-muted-foreground")}>
                        {b.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              {baris.length > 1 && (
                <TableFooter>
                  <TableRow>
                    <TableCell className="font-medium">Jumlah</TableCell>
                    <TableCell>{bilah(total.final, total.jumlah)}</TableCell>
                    {TAHAPAN_PRODI.map((t) => (
                      <TableCell key={t} className="text-right tabular-nums">
                        {total.tahapan[t]}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        )}
        <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
          {TAHAPAN_PRODI.map((t) => (
            <li key={t}>
              <span className="font-medium text-foreground">{LABEL_TAHAPAN_PRODI[t].label}:</span> {LABEL_TAHAPAN_PRODI[t].keterangan}
            </li>
          ))}
        </ul>
      </section>

      {urutTertahan.length > 0 && (
        <section aria-labelledby="portofolio-prodi-belum-final" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
          <h2 id="portofolio-prodi-belum-final" className="type-subtitle-2-semibold">
            Portofolio Program Studi belum Final ({urutTertahan.length})
          </h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kurikulum dan angkatan</TableHead>
                <TableHead>Program studi</TableHead>
                <TableHead>Tahapan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {urutTertahan.map((p) => (
                <TableRow key={p.kunci}>
                  <TableCell>
                    {p.id === null ? (
                      <span className="font-medium">
                        {p.kurikulum} · Angkatan {p.angkatan}
                      </span>
                    ) : (
                      <Link href={`/program-portfolios/${p.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                        {p.kurikulum} · Angkatan {p.angkatan}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{namaProdi.get(p.prodiId) ?? "–"}</TableCell>
                  <TableCell>
                    <Badge variant={VARIAN_TAHAPAN_PRODI[p.tahapan]}>{LABEL_TAHAPAN_PRODI[p.tahapan].label}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  );
}
