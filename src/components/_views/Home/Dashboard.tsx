import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardList } from "lucide-react";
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
import { DeretMetrik, KartuPanel } from "./StatCard";

/*
 * Tampilan dasbor Dosen dan Koordinator Mata Kuliah (KF-LAP-07, UI-02). Seluruh angka disusun di server
 * (`server/modules/dashboard`); komponen ini hanya menampilkannya.
 */

const tampil = (n: Decimal) => bulatkan(n).toString().replace(".", ",");
const persen = (n: Decimal | null) => (n === null ? "–" : `${tampil(n)}%`);

const DAPAT_DIUBAH = new Set(["DRAF", "DIKEMBALIKAN"]);
const lengkap = (k: KemajuanKelas) => k.persen === 100;

function LencanaCpmk({ rekap }: { rekap: RekapCpmk }) {
  if (rekap.tercapai === null) return <Badge variant="secondary">Belum ada nilai</Badge>;
  return rekap.tercapai ? <Badge variant="success">Tercapai</Badge> : <Badge variant="destructive">Tidak tercapai</Badge>;
}

/** Bilah kemajuan input nilai; teksnya menyebut sel terisi dan peserta lengkap. */
function BilahKemajuan({ kemajuan }: { kemajuan: KemajuanKelas }) {
  if (kemajuan.persen === null) {
    return (
      <p className="text-xs text-muted-foreground">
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
        <div
          className={cn("h-full rounded-full transition-all", kemajuan.persen === 100 ? "bg-success" : "bg-primary")}
          style={{ width: `${kemajuan.persen}%` }}
        />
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
    <li className="flex flex-col gap-3.5 rounded-xl border border-border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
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
        <ul aria-label={`Status CPMK kelas ${kelas.kodeKelas}`} className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
          {kelas.cpmk.map((c) => (
            <li key={c.kode} className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-card px-2.5 py-1 text-xs">
              <span className="font-medium text-foreground">{c.kode}</span>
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
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
        <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <BookOpen aria-hidden="true" className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">Belum ada kelas pada periode {periode}</p>
        <p className="text-xs text-muted-foreground">Kelas yang Anda ampu pada periode aktif akan muncul di sini.</p>
      </div>
    );
  }
  const dapatDiubah = kelas.filter((k) => DAPAT_DIUBAH.has(k.statusNilai));
  const belumLengkap = dapatDiubah.filter((k) => !lengkap(k.kemajuan)).length;
  const siapDiajukan = dapatDiubah.filter((k) => lengkap(k.kemajuan)).length;

  return (
    <div className="flex flex-col gap-6">
      <DeretMetrik
        butir={[
          { label: "Kelas diampu", nilai: kelas.length, keterangan: `Periode ${periode}` },
          {
            label: "Nilai belum lengkap",
            nilai: belumLengkap,
            keterangan: "Draf atau dikembalikan",
            sorot: belumLengkap > 0,
          },
          {
            label: "Siap diajukan",
            nilai: siapDiajukan,
            keterangan: "Semua nilai sudah terisi",
            sorot: siapDiajukan > 0,
          },
          {
            label: "Diajukan / diverifikasi",
            nilai: kelas.filter((k) => !DAPAT_DIUBAH.has(k.statusNilai)).length,
            keterangan: `${kelas.filter((k) => k.statusNilai === "DIVERIFIKASI").length} sudah diverifikasi`,
          },
        ]}
      />
      {data.map((p) => (
        <KartuPanel
          key={p.id}
          id={`portofolio-${p.id}`}
          judul={
            <>
              <span>
                {p.mataKuliah.kode} · {p.mataKuliah.nama}
              </span>
              <Badge variant={LENCANA_STATUS_PORTOFOLIO_MK[p.status].varian}>{LENCANA_STATUS_PORTOFOLIO_MK[p.status].label}</Badge>
            </>
          }
          aksi={<TautanPortofolio id={p.id} />}
        >
          <ul className="grid gap-4 lg:grid-cols-2">
            {p.kelas.map((k) => (
              <KartuKelas key={k.id} portofolioId={p.id} kelas={k} />
            ))}
          </ul>
        </KartuPanel>
      ))}
    </div>
  );
}

// --- Koordinator --------------------------------------------------------------------------------

function TabelCpmk({ portofolio }: { portofolio: PortofolioDasbor }) {
  const perKelas = new Map(portofolio.kelas.map((k) => [k.id, new Map(k.cpmk.map((c) => [c.kode, c.rekap]))]));
  const baris = (c: CapaianCpmkRingkas) => (
    <TableRow key={c.kode} className="transition-colors hover:bg-muted/35">
      <TableCell className="px-4 py-3.5 font-medium">{c.kode}</TableCell>
      <TableCell className="px-4 py-3.5 text-right tabular-nums">{tampil(c.bobot)}%</TableCell>
      {portofolio.kelas.map((k) => (
        <TableCell key={k.id} className="px-4 py-3.5 text-right tabular-nums">
          {persen(perKelas.get(k.id)?.get(c.kode)?.persenCapaian ?? null)}
        </TableCell>
      ))}
      <TableCell className="px-4 py-3.5 text-right tabular-nums">{c.rekap.rataRata === null ? "–" : tampil(c.rekap.rataRata)}</TableCell>
      <TableCell className="px-4 py-3.5 text-right font-semibold tabular-nums">{persen(c.rekap.persenCapaian)}</TableCell>
      <TableCell className="px-4 py-3.5">
        <LencanaCpmk rekap={c.rekap} />
      </TableCell>
    </TableRow>
  );
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <Table>
        <TableHeader className="bg-muted/45">
          <TableRow>
            <TableHead className="px-4 py-3">CPMK</TableHead>
            <TableHead className="px-4 py-3 text-right">Bobot</TableHead>
            {portofolio.kelas.map((k) => (
              <TableHead key={k.id} className="px-4 py-3 text-right">
                {k.kodeKelas}
              </TableHead>
            ))}
            <TableHead className="px-4 py-3 text-right">Rata-rata</TableHead>
            <TableHead className="px-4 py-3 text-right">Capaian gabungan</TableHead>
            <TableHead className="px-4 py-3">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{portofolio.cpmkGabungan.map(baris)}</TableBody>
      </Table>
    </div>
  );
}

export function DasborKoordinator({ data }: { data: { portofolio: PortofolioDasbor; syarat: string[] | null } | null }) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
        <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <BookOpen aria-hidden="true" className="size-5" />
        </div>
        <p className="text-sm font-medium text-foreground">Portofolio Mata Kuliah belum tersedia</p>
        <p className="text-xs text-muted-foreground">Portofolio akan dibuat otomatis setelah mata kuliah ini memiliki kelas.</p>
      </div>
    );
  }
  const { portofolio: p, syarat } = data;
  const jumlah = (status: KelasDasbor["statusNilai"]) => p.kelas.filter((k) => k.statusNilai === status).length;
  const lencana = LENCANA_STATUS_PORTOFOLIO_MK[p.status];
  const menungguVerifikasi = jumlah("DIAJUKAN");
  const syaratBelum = syarat?.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <DeretMetrik
        butir={[
          {
            label: "Menunggu verifikasi Anda",
            nilai: menungguVerifikasi,
            keterangan: "Kelas berstatus Diajukan",
            sorot: menungguVerifikasi > 0,
          },
          { label: "Diverifikasi", nilai: jumlah("DIVERIFIKASI"), keterangan: `Dari ${p.kelas.length} kelas` },
          {
            label: "Masih diisi dosen",
            nilai: jumlah("DRAF") + jumlah("DIKEMBALIKAN"),
            keterangan: `${jumlah("DIKEMBALIKAN")} dikembalikan`,
          },
          {
            label: "Syarat penguncian",
            nilai: syaratBelum,
            keterangan:
              p.status === "DIKUNCI" ? "Portofolio sudah dikunci" : p.periodeDitutup ? "Periode sudah ditutup" : "Lihat rincian di portofolio",
            sorot: syaratBelum > 0,
          },
        ]}
      />
      <KartuPanel
        id="kelas-portofolio"
        judul={
          <>
            <span>
              Kemajuan input nilai · {p.mataKuliah.kode} {p.mataKuliah.nama}
            </span>
            <Badge variant={lencana.varian}>{lencana.label}</Badge>
          </>
        }
        aksi={<TautanPortofolio id={p.id} />}
      >
        {p.kelas.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">Belum ada kelas.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Kelas</TableHead>
                  <TableHead className="px-4 py-3">Pengampu</TableHead>
                  <TableHead className="px-4 py-3">Status nilai</TableHead>
                  <TableHead className="min-w-56 px-4 py-3">Kemajuan</TableHead>
                  <TableHead className="px-4 py-3">
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.kelas.map((k) => (
                  <TableRow key={k.id} className="transition-colors hover:bg-muted/35">
                    <TableCell className="px-4 py-3.5 font-medium">{k.kodeKelas}</TableCell>
                    <TableCell className="px-4 py-3.5 whitespace-normal text-muted-foreground">{k.pengampu.join(", ") || "–"}</TableCell>
                    <TableCell className="px-4 py-3.5">
                      <Badge variant={LENCANA_STATUS_NILAI_KELAS[k.statusNilai].varian}>{LENCANA_STATUS_NILAI_KELAS[k.statusNilai].label}</Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3.5">
                      <BilahKemajuan kemajuan={k.kemajuan} />
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-right">
                      <TautanNilai portofolioId={p.id} kelasId={k.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </KartuPanel>
      <KartuPanel
        id="status-cpmk"
        judul="Status CPMK"
        deskripsi="Persentase capaian per kelas dan gabungan dibandingkan standar minimal capaian. Kelas yang belum diverifikasi ikut dihitung dari nilai tersimpan."
      >
        {p.cpmkGabungan.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">Belum ada CPMK aktif.</p>
        ) : (
          <TabelCpmk portofolio={p} />
        )}
      </KartuPanel>
    </div>
  );
}
