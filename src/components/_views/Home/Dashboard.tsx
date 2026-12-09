import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { cn } from "cn";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { RekapCpmk } from "@/lib/calculations";
import { bulatkan, type Decimal } from "@/lib/calculations/decimal";
import { LENCANA_STATUS_NILAI_KELAS, LENCANA_STATUS_PORTOFOLIO_MK } from "@/lib/constants/portfolios";
import type { CapaianCpmkRingkas, KelasDasbor, PortofolioDasbor } from "@/server/modules/dashboard/queries/lecturer-coordinator";
import type { KemajuanKelas } from "@/server/modules/dashboard/metrics/progress";

/*
 * Tampilan dasbor Dosen dan Koordinator Mata Kuliah (KF-LAP-07, UI-02). Seluruh angka disusun di server
 * (`server/dasbor`); komponen ini hanya menampilkannya.
 */

const tampil = (n: Decimal) => bulatkan(n).toString().replace(".", ",");
const persen = (n: Decimal | null) => (n === null ? "–" : `${tampil(n)}%`);

const DAPAT_DIUBAH = new Set(["DRAF", "DIKEMBALIKAN"]);
const lengkap = (k: KemajuanKelas) => k.persen === 100;

function LencanaCpmk({ rekap }: { rekap: RekapCpmk }) {
  if (rekap.tercapai === null) return <Badge variant="secondary">Belum ada nilai</Badge>;
  return rekap.tercapai ? <Badge variant="success">Tercapai</Badge> : <Badge variant="destructive">Tidak tercapai</Badge>;
}

function Ringkasan({ butir }: { butir: { label: string; nilai: number; keterangan: string; sorot?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {butir.map((b) => (
        <div key={b.label} className={cn("flex flex-col gap-1 rounded-xl bg-card p-4 shadow-sm", b.sorot && b.nilai > 0 && "ring-1 ring-warning/60")}>
          <dt className="text-sm text-muted-foreground">{b.label}</dt>
          <dd className="type-heading-5 text-foreground tabular-nums">{b.nilai}</dd>
          <dd className="text-xs text-muted-foreground">{b.keterangan}</dd>
        </div>
      ))}
    </dl>
  );
}

function Kartu({ judul, aksi, children, id }: { judul: ReactNode; aksi?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="type-subtitle-2-semibold flex flex-wrap items-center gap-2">
          {judul}
        </h2>
        {aksi}
      </div>
      {children}
    </section>
  );
}

/** Bilah kemajuan input nilai; teksnya menyebut sel terisi dan peserta lengkap. */
function BilahKemajuan({ kemajuan }: { kemajuan: KemajuanKelas }) {
  if (kemajuan.persen === null) {
    return (
      <p className="text-sm text-muted-foreground">
        {kemajuan.jumlahKomponen === 0 ? "Rencana penilaian belum disusun." : "Belum ada peserta aktif."}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={kemajuan.persen}
        aria-label="Kemajuan input nilai"
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full", kemajuan.persen === 100 ? "bg-success" : "bg-primary")} style={{ width: `${kemajuan.persen}%` }} />
      </div>
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground tabular-nums">
        <span>
          {kemajuan.terisi} dari {kemajuan.dibutuhkan} nilai terisi ({kemajuan.persen}%)
        </span>
        <span>
          {kemajuan.pesertaLengkap} dari {kemajuan.pesertaAktif} mahasiswa lengkap
        </span>
      </p>
    </div>
  );
}

function TautanNilai({ portofolioId, kelasId }: { portofolioId: number; kelasId: number }) {
  return (
    <Link href={`/course-portfolios/${portofolioId}/classes/${kelasId}/grades`} className={buttonVariants({ variant: "outline", size: "sm" })}>
      <ClipboardList aria-hidden="true" />
      Nilai kelas
    </Link>
  );
}

function TautanPortofolio({ id }: { id: number }) {
  return (
    <Link href={`/course-portfolios/${id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
      Buka portofolio
      <ArrowRight aria-hidden="true" />
    </Link>
  );
}

// --- Dosen --------------------------------------------------------------------------------------

function KartuKelas({ portofolioId, kelas }: { portofolioId: number; kelas: KelasDasbor }) {
  const lencana = LENCANA_STATUS_NILAI_KELAS[kelas.statusNilai];
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium">
          Kelas {kelas.kodeKelas}
          <Badge variant={lencana.varian}>{lencana.label}</Badge>
        </p>
        <TautanNilai portofolioId={portofolioId} kelasId={kelas.id} />
      </div>
      {kelas.statusNilai === "DIKEMBALIKAN" && kelas.catatanPengembalian && (
        <Alert variant="destructive">
          <AlertDescription>Dikembalikan Koordinator: {kelas.catatanPengembalian}</AlertDescription>
        </Alert>
      )}
      <BilahKemajuan kemajuan={kelas.kemajuan} />
      {kelas.cpmk.length > 0 && (
        <ul aria-label={`Status CPMK kelas ${kelas.kodeKelas}`} className="flex flex-wrap gap-2">
          {kelas.cpmk.map((c) => (
            <li key={c.kode} className="flex items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-xs">
              <span className="font-medium">{c.kode}</span>
              <span className="text-muted-foreground tabular-nums">{persen(c.rekap.persenCapaian)}</span>
              <LencanaCpmk rekap={c.rekap} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function DasborDosen({ data, periode }: { data: PortofolioDasbor[]; periode: string }) {
  const kelas = data.flatMap((p) => p.kelas);
  if (kelas.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Anda tidak mengampu kelas pada periode {periode}.</p>;
  }
  const dapatDiubah = kelas.filter((k) => DAPAT_DIUBAH.has(k.statusNilai));
  return (
    <div className="flex flex-col gap-6">
      <Ringkasan
        butir={[
          { label: "Kelas diampu", nilai: kelas.length, keterangan: `Periode ${periode}` },
          {
            label: "Nilai belum lengkap",
            nilai: dapatDiubah.filter((k) => !lengkap(k.kemajuan)).length,
            keterangan: "Draf atau dikembalikan",
            sorot: true,
          },
          {
            label: "Siap diajukan",
            nilai: dapatDiubah.filter((k) => lengkap(k.kemajuan)).length,
            keterangan: "Semua nilai sudah terisi",
            sorot: true,
          },
          {
            label: "Diajukan / diverifikasi",
            nilai: kelas.filter((k) => !DAPAT_DIUBAH.has(k.statusNilai)).length,
            keterangan: `${kelas.filter((k) => k.statusNilai === "DIVERIFIKASI").length} sudah diverifikasi`,
          },
        ]}
      />
      {data.map((p) => (
        <Kartu
          key={p.id}
          id={`portofolio-${p.id}`}
          judul={
            <>
              {p.mataKuliah.kode} {p.mataKuliah.nama}
              <Badge variant={LENCANA_STATUS_PORTOFOLIO_MK[p.status].varian}>{LENCANA_STATUS_PORTOFOLIO_MK[p.status].label}</Badge>
            </>
          }
          aksi={<TautanPortofolio id={p.id} />}
        >
          <ul className="grid gap-3 lg:grid-cols-2">
            {p.kelas.map((k) => (
              <KartuKelas key={k.id} portofolioId={p.id} kelas={k} />
            ))}
          </ul>
        </Kartu>
      ))}
    </div>
  );
}

// --- Koordinator --------------------------------------------------------------------------------

function TabelCpmk({ portofolio }: { portofolio: PortofolioDasbor }) {
  const perKelas = new Map(portofolio.kelas.map((k) => [k.id, new Map(k.cpmk.map((c) => [c.kode, c.rekap]))]));
  const baris = (c: CapaianCpmkRingkas) => (
    <TableRow key={c.kode}>
      <TableCell className="font-medium">{c.kode}</TableCell>
      <TableCell className="text-right tabular-nums">{tampil(c.bobot)}%</TableCell>
      {portofolio.kelas.map((k) => (
        <TableCell key={k.id} className="text-right tabular-nums">
          {persen(perKelas.get(k.id)?.get(c.kode)?.persenCapaian ?? null)}
        </TableCell>
      ))}
      <TableCell className="text-right tabular-nums">{c.rekap.rataRata === null ? "–" : tampil(c.rekap.rataRata)}</TableCell>
      <TableCell className="text-right font-medium tabular-nums">{persen(c.rekap.persenCapaian)}</TableCell>
      <TableCell>
        <LencanaCpmk rekap={c.rekap} />
      </TableCell>
    </TableRow>
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>CPMK</TableHead>
          <TableHead className="text-right">Bobot</TableHead>
          {portofolio.kelas.map((k) => (
            <TableHead key={k.id} className="text-right">
              {k.kodeKelas}
            </TableHead>
          ))}
          <TableHead className="text-right">Rata-rata</TableHead>
          <TableHead className="text-right">Capaian gabungan</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{portofolio.cpmkGabungan.map(baris)}</TableBody>
    </Table>
  );
}

export function DasborKoordinator({ data }: { data: { portofolio: PortofolioDasbor; syarat: string[] | null } | null }) {
  if (!data)
    return <p className="py-10 text-center text-sm text-muted-foreground">Portofolio Mata Kuliah penugasan ini belum ada karena belum ada kelas.</p>;
  const { portofolio: p, syarat } = data;
  const jumlah = (status: KelasDasbor["statusNilai"]) => p.kelas.filter((k) => k.statusNilai === status).length;
  const lencana = LENCANA_STATUS_PORTOFOLIO_MK[p.status];
  return (
    <div className="flex flex-col gap-6">
      <Ringkasan
        butir={[
          { label: "Menunggu verifikasi Anda", nilai: jumlah("DIAJUKAN"), keterangan: "Kelas berstatus Diajukan", sorot: true },
          { label: "Diverifikasi", nilai: jumlah("DIVERIFIKASI"), keterangan: `Dari ${p.kelas.length} kelas` },
          { label: "Masih diisi dosen", nilai: jumlah("DRAF") + jumlah("DIKEMBALIKAN"), keterangan: `${jumlah("DIKEMBALIKAN")} dikembalikan` },
          {
            label: "Syarat penguncian belum terpenuhi",
            nilai: syarat?.length ?? 0,
            keterangan:
              p.status === "DIKUNCI" ? "Portofolio sudah dikunci" : p.periodeDitutup ? "Periode sudah ditutup" : "Lihat rincian di portofolio",
            sorot: true,
          },
        ]}
      />
      <Kartu
        id="kelas-portofolio"
        judul={
          <>
            Kemajuan input nilai · {p.mataKuliah.kode} {p.mataKuliah.nama}
            <Badge variant={lencana.varian}>{lencana.label}</Badge>
          </>
        }
        aksi={<TautanPortofolio id={p.id} />}
      >
        {p.kelas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada kelas.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kelas</TableHead>
                <TableHead>Pengampu</TableHead>
                <TableHead>Status nilai</TableHead>
                <TableHead className="min-w-56">Kemajuan</TableHead>
                <TableHead>
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {p.kelas.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium">{k.kodeKelas}</TableCell>
                  <TableCell className="whitespace-normal text-muted-foreground">{k.pengampu.join(", ") || "–"}</TableCell>
                  <TableCell>
                    <Badge variant={LENCANA_STATUS_NILAI_KELAS[k.statusNilai].varian}>{LENCANA_STATUS_NILAI_KELAS[k.statusNilai].label}</Badge>
                  </TableCell>
                  <TableCell>
                    <BilahKemajuan kemajuan={k.kemajuan} />
                  </TableCell>
                  <TableCell className="text-right">
                    <TautanNilai portofolioId={p.id} kelasId={k.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Kartu>
      <Kartu id="status-cpmk" judul="Status CPMK">
        <p className="-mt-2 text-sm text-muted-foreground">
          Persentase capaian per kelas dan gabungan; status dibandingkan dengan standar minimal capaian. Kelas yang belum diverifikasi ikut dihitung
          dari nilai yang sudah tersimpan.
        </p>
        {p.cpmkGabungan.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada CPMK aktif.</p> : <TabelCpmk portofolio={p} />}
      </Kartu>
    </div>
  );
}
