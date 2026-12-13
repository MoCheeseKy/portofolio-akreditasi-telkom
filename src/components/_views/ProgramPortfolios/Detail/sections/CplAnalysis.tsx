import Link from "next/link";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MAKS_ANALISIS_PRODI } from "@/server/modules/portfolios/program/analysis";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";
import type { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { ambilRekapCpl, type RekapSatuCpl } from "@/server/modules/portfolios/program/recap";
import { Kartu, StatusCpl, tampil } from "./CplRecap";
import { SuntingAnalisisProdi } from "./EditProgramAnalysis";

/*
 * Bagian 5 Portofolio Program Studi: Analisis Pemenuhan CPL (KF-PPS-09, 10). Pengelompokan CPL mengikuti
 * AB-12 atas rekapitulasi bagian 4; isian analisis diubah Kaprodi selama Draf dan periode pelaporan terbuka.
 */

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioProdi>>>;

function TabelKelompok({
  judul,
  id,
  daftar,
  kosong,
  dapatDiciutkan = false,
  bukaBawaan = true,
}: {
  judul: string;
  id: string;
  daftar: RekapSatuCpl[];
  kosong: string;
  dapatDiciutkan?: boolean;
  bukaBawaan?: boolean;
}) {
  const tabel =
    daftar.length === 0 ? (
      <p className="text-sm text-muted-foreground">{kosong}</p>
    ) : (
      <div className="overflow-x-auto rounded-lg border border-border">
        <Table aria-labelledby={id}>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="px-4 py-3">CPL</TableHead>
              <TableHead className="px-4 py-3">Rumusan</TableHead>
              <TableHead className="px-4 py-3 text-right">Capaian</TableHead>
              <TableHead className="px-4 py-3">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {daftar.map((r) => (
              <TableRow key={r.cpl.id}>
                <TableCell className="px-4 py-3.5 align-top font-mono text-xs">{r.cpl.kode}</TableCell>
                <TableCell className="min-w-72 px-4 py-3.5 align-top whitespace-normal leading-relaxed">{r.cpl.rumusan}</TableCell>
                <TableCell className="px-4 py-3.5 text-right align-top tabular-nums">{r.persen ? `${tampil(r.persen)}%` : "–"}</TableCell>
                <TableCell className="px-4 py-3.5 align-top">
                  <StatusCpl tercapai={r.tercapai} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );

  if (dapatDiciutkan && daftar.length > 0) {
    return (
      <details className="group flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/20 p-4" open={bukaBawaan}>
        <summary id={id} className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold">
          <span>
            {judul} ({daftar.length})
          </span>
          <span className="text-xs font-medium text-primary">
            <span className="group-open:hidden">Tampilkan daftar</span>
            <span className="hidden group-open:inline">Sembunyikan</span>
          </span>
        </summary>
        <div className="pt-3">{tabel}</div>
      </details>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <h3 id={id} className="text-sm font-semibold">
        {judul} ({daftar.length})
      </h3>
      {tabel}
    </div>
  );
}

function TeksTersimpan({ label, teks }: { label: string; teks: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">{label}</p>
      {teks ? <p className="max-w-prose text-sm leading-relaxed whitespace-pre-line">{teks}</p> : <p className="text-sm text-muted-foreground">Belum diisi.</p>}
    </div>
  );
}

export async function AnalisisCpl({ data, bolehUbah }: { data: Data; bolehUbah: boolean }) {
  const hasil = await ambilRekapCpl(data.id);
  if (!hasil) return null;
  const tercapai = hasil.rekap.filter((r) => r.tercapai === true);
  const belum = hasil.rekap.filter((r) => r.tercapai === false);
  const belumDiukur = hasil.rekap.filter((r) => r.tercapai === null);
  const terkunci = alasanPortofolioProdiTerkunci({ status: data.status, periode: data.periodeAkademik }, "analisisnya");
  const dapatDiubah = bolehUbah && !terkunci;

  return (
    <>
      <Kartu
        judul="Pemenuhan CPL"
        id="judul-pemenuhan-cpl"
        keterangan={
          <>
            CPL tercapai bila capaiannya paling sedikit {tampil(hasil.standar)}% (AB-12). Angka berasal dari{" "}
            <Link href={`/program-portfolios/${data.id}?bagian=rekap`} className="text-primary underline-offset-4 hover:underline">
              bagian 4 Rekapitulasi Capaian CPL
            </Link>
            .
          </>
        }
      >
        <TabelKelompok judul="CPL belum tercapai" id="judul-cpl-belum" daftar={belum} kosong="Tidak ada CPL yang belum tercapai." />
        <TabelKelompok
          judul="CPL tercapai"
          id="judul-cpl-tercapai"
          daftar={tercapai}
          kosong="Belum ada CPL yang tercapai."
          dapatDiciutkan
          bukaBawaan={belum.length === 0 || tercapai.length <= 4}
        />
        {belumDiukur.length > 0 && <TabelKelompok judul="CPL belum diukur" id="judul-cpl-belum-diukur" daftar={belumDiukur} kosong="" />}
      </Kartu>

      <Kartu
        judul="Analisis ketidaktercapaian"
        id="judul-analisis-prodi"
        keterangan={
          belum.length > 0
            ? `${belum.length} CPL belum tercapai. Penyebab utama wajib diisi sebelum portofolio difinalkan.`
            : "Saat ini semua CPL yang diukur sudah tercapai; penyebab utama hanya wajib bila ada CPL belum tercapai."
        }
      >
        {dapatDiubah ? (
          <>
            <SuntingAnalisisProdi
              portofolioProdiId={data.id}
              bidang="penyebabUtama"
              label="Penyebab utama ketidaktercapaian"
              nilaiAwal={data.penyebabUtama}
              maks={MAKS_ANALISIS_PRODI}
              petunjuk="Uraikan penyebab utama CPL belum tercapai, misalnya dari hasil rapat evaluasi CPL."
            />
            <SuntingAnalisisProdi
              portofolioProdiId={data.id}
              bidang="keteranganTambahan"
              label="Keterangan tambahan"
              nilaiAwal={data.keteranganTambahan}
              maks={MAKS_ANALISIS_PRODI}
              petunjuk="Opsional. Catatan lain yang perlu diketahui pembaca portofolio."
            />
          </>
        ) : (
          <>
            {bolehUbah && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
            <TeksTersimpan label="Penyebab utama ketidaktercapaian" teks={data.penyebabUtama} />
            <TeksTersimpan label="Keterangan tambahan" teks={data.keteranganTambahan} />
          </>
        )}
      </Kartu>
    </>
  );
}
