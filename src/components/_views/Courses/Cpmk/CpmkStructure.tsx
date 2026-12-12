"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { simpanDaftarCpmk } from "@/app/(main)/courses/[id]/cpmk/actions";
import { angka, DialogKeterkaitan, LENCANA_STATUS, type KeterkaitanCpmk, type OpsiCpl } from "./MappingDialog";

interface Metode {
  id: number;
  nama: string;
  aktif: boolean;
}

export interface BarisCpmk {
  id: number;
  kode: string;
  rumusan: string;
  /** Teks desimal dari kolom numeric, misalnya `"30"` atau `"12.5"`. */
  bobot: string;
  metode: Metode[];
  keterkaitan: KeterkaitanCpmk[];
}

interface SusunanCpmkProps {
  mataKuliahId: number;
  identitas: { sks: number; kurikulum: string; aktif: boolean };
  aktif: BarisCpmk[];
  nonaktif: BarisCpmk[];
  /** Jumlah bobot CPMK aktif, dihitung di server. */
  jumlahBobot: string;
  opsiMetode: Metode[];
  /** CPL kurikulum mata kuliah untuk usulan keterkaitan (KF-OBE-06). */
  opsiCpl: OpsiCpl[];
}

/** Baris yang sedang disunting; `kunci` stabil untuk React meskipun baris dipindah. */
interface BarisSunting {
  kunci: number;
  id: number | null;
  kode: string;
  rumusan: string;
  bobot: string;
  metode: number[];
}

export function SusunanCpmk({ mataKuliahId, identitas, aktif, nonaktif, jumlahBobot, opsiMetode, opsiCpl }: SusunanCpmkProps) {
  const [menyunting, setMenyunting] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <section className={`grid gap-4 sm:grid-cols-3 ${KELAS_KARTU_BAGIAN}`} aria-label="Identitas mata kuliah">
        <Info label="Kurikulum" nilai={identitas.kurikulum} />
        <Info label="SKS" nilai={String(identitas.sks)} />
        <Info label="Jumlah bobot CPMK" nilai={`${angka(jumlahBobot)}%`} />
      </section>
      {!identitas.aktif && (
        <Alert>
          <AlertDescription>Mata kuliah ini nonaktif. CPMK-nya tetap dapat disusun untuk portofolio yang belum dikunci.</AlertDescription>
        </Alert>
      )}
      {menyunting ? (
        <Penyunting
          mataKuliahId={mataKuliahId}
          aktif={aktif}
          nonaktif={nonaktif}
          opsiMetode={opsiMetode}
          onSelesai={() => setMenyunting(false)}
        />
      ) : (
        <Tampilan
          mataKuliahId={mataKuliahId}
          aktif={aktif}
          nonaktif={nonaktif}
          jumlahBobot={jumlahBobot}
          opsiCpl={opsiCpl}
          onUbah={() => setMenyunting(true)}
        />
      )}
    </div>
  );
}

function Info({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-foreground">{nilai}</p>
    </div>
  );
}

// --- Tampilan ---------------------------------------------------------------------------------

function Tampilan({
  mataKuliahId,
  aktif,
  nonaktif,
  jumlahBobot,
  opsiCpl,
  onUbah,
}: {
  mataKuliahId: number;
  aktif: BarisCpmk[];
  nonaktif: BarisCpmk[];
  jumlahBobot: string;
  opsiCpl: OpsiCpl[];
  onUbah: () => void;
}) {
  const ditolak = aktif.filter((c) => c.keterkaitan.some((k) => k.status === "DITOLAK")).map((c) => c.kode);
  return (
    <section aria-labelledby="judul-cpmk" className={`flex flex-col gap-5 ${KELAS_KARTU_BAGIAN}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 id="judul-cpmk" className="type-subtitle-2-semibold">
            Capaian Pembelajaran Mata Kuliah (CPMK)
          </h2>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
            Jumlah bobot seluruh CPMK harus 100%. Keterkaitan CPL dihitung setelah disetujui Kaprodi. Perubahan hanya berlaku bagi
            portofolio yang belum dikunci.
          </p>
        </div>
        <Button onClick={onUbah} iconStart={<Pencil aria-hidden="true" />} className="shrink-0">
          {aktif.length === 0 ? "Susun CPMK" : "Ubah susunan CPMK"}
        </Button>
      </div>
      {ditolak.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            Sebagian usulan keterkaitan ditolak Kaprodi ({ditolak.join(", ")}). Baca catatannya, lalu ubah porsi, usulkan ulang, atau hapus
            usulan itu.
          </AlertDescription>
        </Alert>
      )}
      {aktif.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Belum ada CPMK. Pilih &quot;Susun CPMK&quot; untuk menambahkannya.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Daftar CPMK">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-14 px-4 py-3">No.</TableHead>
                <TableHead className="px-4 py-3">Kode</TableHead>
                <TableHead className="px-4 py-3">Rumusan</TableHead>
                <TableHead className="px-4 py-3 text-right">Bobot</TableHead>
                <TableHead className="px-4 py-3">Metode Pembelajaran</TableHead>
                <TableHead className="px-4 py-3">Keterkaitan CPL</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aktif.map((c, i) => (
                <TableRow key={c.id}>
                  <TableCell className="px-4 py-3.5 align-top tabular-nums">{i + 1}</TableCell>
                  <TableCell className="px-4 py-3.5 align-top font-mono text-xs">{c.kode}</TableCell>
                  <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-normal leading-relaxed">{c.rumusan}</TableCell>
                  <TableCell className="px-4 py-3.5 text-right align-top tabular-nums">{angka(c.bobot)}%</TableCell>
                  <TableCell className="px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                    {c.metode.length ? c.metode.map((m) => m.nama).join(", ") : <span className="text-muted-foreground">–</span>}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 align-top">
                    <div className="flex flex-col items-start gap-2">
                      <Keterkaitan daftar={c.keterkaitan} />
                      <DialogKeterkaitan mataKuliahId={mataKuliahId} cpmk={c} opsiCpl={opsiCpl} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="px-4 py-3 font-medium">
                  Jumlah
                </TableCell>
                <TableCell className="px-4 py-3 text-right font-medium tabular-nums">{angka(jumlahBobot)}%</TableCell>
                <TableCell colSpan={2} className="px-4 py-3" />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
      {nonaktif.length > 0 && (
        <p className="text-xs text-muted-foreground">
          CPMK nonaktif: {nonaktif.map((c) => c.kode).join(", ")}. CPMK ini sudah dipakai sehingga tidak dihapus; pulihkan lewat
          &quot;Ubah susunan CPMK&quot; bila diperlukan lagi.
        </p>
      )}
    </section>
  );
}

function Keterkaitan({ daftar }: { daftar: BarisCpmk["keterkaitan"] }) {
  if (daftar.length === 0) return <span className="text-muted-foreground">Belum diusulkan</span>;
  return (
    <ul className="flex flex-col gap-1">
      {daftar.map((k) => (
        <li key={k.cplId} className="flex flex-col gap-0.5 text-xs">
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-mono">{k.cpl}</span>
            <span className="text-muted-foreground">{angka(k.porsi)}%</span>
            <Badge variant={LENCANA_STATUS[k.status].varian}>{LENCANA_STATUS[k.status].label}</Badge>
          </span>
          {k.status === "DITOLAK" && k.catatan && <span className="max-w-xs whitespace-normal text-muted-foreground">Catatan: {k.catatan}</span>}
        </li>
      ))}
    </ul>
  );
}

// --- Penyunting -------------------------------------------------------------------------------

function keSunting(c: BarisCpmk, kunci: number): BarisSunting {
  return { kunci, id: c.id, kode: c.kode, rumusan: c.rumusan, bobot: angka(c.bobot), metode: c.metode.map((m) => m.id) };
}

interface PenyuntingProps {
  mataKuliahId: number;
  aktif: BarisCpmk[];
  nonaktif: BarisCpmk[];
  opsiMetode: Metode[];
  onSelesai: () => void;
}

function Penyunting({ mataKuliahId, aktif, nonaktif, opsiMetode, onSelesai }: PenyuntingProps) {
  const router = useRouter();
  const kunciBerikut = useRef(aktif.length);
  const [baris, setBaris] = useState<BarisSunting[]>(() => aktif.map(keSunting));
  const [galat, setGalat] = useState<{ pesan: string; rincian: Record<string, string[]> } | null>(null);
  const [menyimpan, mulai] = useTransition();

  const dipulihkan = new Set(baris.map((b) => b.id));
  const bisaDipulihkan = nonaktif.filter((c) => !dipulihkan.has(c.id));
  // Metode nonaktif hanya ditawarkan pada CPMK yang sudah memakainya.
  const metodeAwal = new Map([...aktif, ...nonaktif].map((c) => [c.id, new Set(c.metode.map((m) => m.id))]));

  const ubah = (kunci: number, perubahan: Partial<BarisSunting>) =>
    setBaris((daftar) => daftar.map((b) => (b.kunci === kunci ? { ...b, ...perubahan } : b)));
  const pindah = (indeks: number, arah: -1 | 1) =>
    setBaris((daftar) => {
      const tujuan = indeks + arah;
      if (tujuan < 0 || tujuan >= daftar.length) return daftar;
      const salinan = [...daftar];
      [salinan[indeks], salinan[tujuan]] = [salinan[tujuan]!, salinan[indeks]!];
      return salinan;
    });
  const tambah = (awal?: BarisCpmk) =>
    setBaris((daftar) => [
      ...daftar,
      awal ? keSunting(awal, kunciBerikut.current++) : { kunci: kunciBerikut.current++, id: null, kode: "", rumusan: "", bobot: "", metode: [] },
    ]);

  function simpan() {
    setGalat(null);
    mulai(async () => {
      const hasil = await simpanDaftarCpmk({
        mataKuliahId,
        cpmk: baris.map(({ id, kode, rumusan, bobot, metode }) => ({ id, kode, rumusan, bobot, metodePembelajaranId: metode })),
      });
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, rincian: hasil.rincian ?? {} });
        return;
      }
      router.refresh();
      onSelesai();
    });
  }

  const galatBidang = (indeks: number, bidang: string) => galat?.rincian[`cpmk.${indeks}.${bidang}`];

  return (
    <section aria-labelledby="judul-sunting" className={`flex flex-col gap-5 ${KELAS_KARTU_BAGIAN}`}>
      <div className="space-y-1">
        <h2 id="judul-sunting" className="type-subtitle-2-semibold">
          Ubah susunan CPMK
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          Jumlah bobot seluruh CPMK harus 100% dan diperiksa saat menyimpan. CPMK yang dikeluarkan dari susunan dihapus, atau dinonaktifkan
          bila sudah dipakai keterkaitan CPL atau portofolio.
        </p>
      </div>

      {galat && (
        <Alert variant="destructive">
          <AlertDescription>{galat.pesan}</AlertDescription>
        </Alert>
      )}
      {galat?.rincian._ && <PesanGalatBidang id="galat-susunan" galat={galat.rincian._} />}

      <ol className="flex flex-col gap-4">
        {baris.map((b, i) => {
          const idDasar = `cpmk-${b.kunci}`;
          const pilihanMetode = opsiMetode.filter((m) => m.aktif || (b.id !== null && metodeAwal.get(b.id)?.has(m.id)));
          return (
            <li key={b.kunci} className="flex flex-col gap-3.5 rounded-xl border border-border bg-muted/15 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  CPMK ke-{i + 1}
                  {b.id === null && <span className="ml-2 text-xs font-normal text-muted-foreground">(baru)</span>}
                </p>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Naikkan CPMK ke-${i + 1}`} title="Naikkan" disabled={i === 0} onClick={() => pindah(i, -1)}>
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Turunkan CPMK ke-${i + 1}`}
                    title="Turunkan"
                    disabled={i === baris.length - 1}
                    onClick={() => pindah(i, 1)}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Keluarkan CPMK ke-${i + 1} dari susunan`}
                    title="Keluarkan dari susunan"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setBaris((daftar) => daftar.filter((x) => x.kunci !== b.kunci))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-[12rem_8rem]">
                <Bidang id={`${idDasar}-kode`} label="Kode" galat={galatBidang(i, "kode")}>
                  <Input
                    id={`${idDasar}-kode`}
                    value={b.kode}
                    maxLength={20}
                    placeholder="CPMK-011"
                    aria-invalid={galatBidang(i, "kode") ? true : undefined}
                    aria-describedby={galatBidang(i, "kode") ? `${idDasar}-kode-galat` : undefined}
                    onChange={(e) => ubah(b.kunci, { kode: e.target.value })}
                  />
                </Bidang>
                <Bidang id={`${idDasar}-bobot`} label="Bobot (%)" galat={galatBidang(i, "bobot")}>
                  <Input
                    id={`${idDasar}-bobot`}
                    value={b.bobot}
                    inputMode="decimal"
                    maxLength={6}
                    aria-invalid={galatBidang(i, "bobot") ? true : undefined}
                    aria-describedby={galatBidang(i, "bobot") ? `${idDasar}-bobot-galat` : undefined}
                    onChange={(e) => ubah(b.kunci, { bobot: e.target.value })}
                  />
                </Bidang>
              </div>
              <Bidang id={`${idDasar}-rumusan`} label="Rumusan" galat={galatBidang(i, "rumusan")}>
                <Textarea
                  id={`${idDasar}-rumusan`}
                  value={b.rumusan}
                  rows={2}
                  maxLength={2000}
                  aria-invalid={galatBidang(i, "rumusan") ? true : undefined}
                  aria-describedby={galatBidang(i, "rumusan") ? `${idDasar}-rumusan-galat` : undefined}
                  onChange={(e) => ubah(b.kunci, { rumusan: e.target.value })}
                />
              </Bidang>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-sm font-medium">Metode pembelajaran</legend>
                <div className="flex flex-wrap gap-2">
                  {pilihanMetode.map((m) => (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary/5"
                    >
                      <input
                        type="checkbox"
                        className="accent-primary"
                        checked={b.metode.includes(m.id)}
                        onChange={(e) =>
                          ubah(b.kunci, { metode: e.target.checked ? [...b.metode, m.id] : b.metode.filter((x) => x !== m.id) })
                        }
                      />
                      {m.nama}
                      {!m.aktif && <span className="text-xs text-muted-foreground">(nonaktif)</span>}
                    </label>
                  ))}
                </div>
                {galatBidang(i, "metodePembelajaranId") && (
                  <PesanGalatBidang id={`${idDasar}-metode-galat`} galat={galatBidang(i, "metodePembelajaranId")!} />
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>
      {baris.length === 0 && (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Susunan kosong. Tambahkan minimal satu CPMK.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline-primary" iconStart={<Plus aria-hidden="true" />} onClick={() => tambah()}>
          Tambah CPMK
        </Button>
        {bisaDipulihkan.map((c) => (
          <Button key={c.id} type="button" variant="outline" iconStart={<RotateCcw aria-hidden="true" />} onClick={() => tambah(c)}>
            Pulihkan {c.kode}
          </Button>
        ))}
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onSelesai} disabled={menyimpan}>
          Batal
        </Button>
        <Button type="button" onClick={simpan} isLoading={menyimpan}>
          Simpan susunan
        </Button>
      </div>
    </section>
  );
}

function Bidang({ id, label, galat, children }: { id: string; label: string; galat?: string[]; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {galat && <PesanGalatBidang id={`${id}-galat`} galat={galat} />}
    </div>
  );
}
