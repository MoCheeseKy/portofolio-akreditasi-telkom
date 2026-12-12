"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { simpanRencanaPenilaian } from "@/app/(main)/course-portfolios/[id]/actions";

/** Angka desimal dengan koma sebagai pemisah, sesuai penulisan bahasa Indonesia. */
const angka = (teks: string) => teks.replace(".", ",");

export interface KomponenRencana {
  id: number;
  nama: string;
  indikator: string | null;
  /** Teks desimal dari kolom numeric, misalnya `"15"` atau `"12.5"`. */
  bobot: string;
  cpmkId: number;
  cpmk: string;
  /** CPMK yang diukur sudah nonaktif (rencana perlu disusun ulang). */
  cpmkNonaktif: boolean;
  teknikAsesmenId: number;
  teknik: string;
  /** Sudah memiliki nilai: tidak dapat dihapus atau dipindah ke CPMK lain. */
  dinilai: boolean;
}

/** Ringkasan KF-PMK-05 per CPMK aktif, dihitung di server. */
export interface RingkasanCpmk {
  id: number;
  kode: string;
  bobot: string;
  jumlahKomponen: string;
  masalah: string | null;
}

interface OpsiCpmk {
  id: number;
  kode: string;
  bobot: string;
}

interface OpsiTeknik {
  id: number;
  nama: string;
  aktif: boolean;
}

interface RencanaPenilaianProps {
  portofolioMkId: number;
  komponen: KomponenRencana[];
  ringkasan: RingkasanCpmk[];
  /** Hanya Koordinator pada portofolio yang masih dapat diubah. */
  bolehUbah: boolean;
  /** Penyebab rencana hanya dapat dibaca, untuk Koordinator. */
  alasanTerkunci: string | null;
  opsiCpmk: OpsiCpmk[];
  opsiTeknik: OpsiTeknik[];
}

type Mode = { jenis: "lihat" } | { jenis: "sunting" } | { jenis: "menunggu"; komponenLama: KomponenRencana[] };

export function RencanaPenilaian(props: RencanaPenilaianProps) {
  const [mode, setMode] = useState<Mode>({ jenis: "lihat" });
  // Setelah tersimpan, penyunting tetap terbuka sampai data baru dari server tiba (props berganti),
  // agar tampilan tidak sempat menunjukkan rencana lama.
  const menunggu = mode.jenis === "menunggu" && mode.komponenLama === props.komponen;
  if (mode.jenis === "sunting" || menunggu) {
    return (
      <Penyunting
        {...props}
        menunggu={menunggu}
        onTersimpan={() => setMode({ jenis: "menunggu", komponenLama: props.komponen })}
        onBatal={() => setMode({ jenis: "lihat" })}
      />
    );
  }
  return <Tampilan {...props} onUbah={() => setMode({ jenis: "sunting" })} />;
}

// --- Tampilan ---------------------------------------------------------------------------------

function Tampilan({ komponen, ringkasan, bolehUbah, alasanTerkunci, onUbah }: RencanaPenilaianProps & { onUbah: () => void }) {
  const bermasalah = ringkasan.filter((r) => r.masalah !== null);
  const diLuarCpmkAktif = komponen.filter((k) => k.cpmkNonaktif);
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="judul-rencana" className={`flex flex-col gap-5 ${KELAS_KARTU_BAGIAN}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 id="judul-rencana" className="type-subtitle-2-semibold">
              Rencana Penilaian CPMK
            </h2>
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
              Setiap CPMK diukur paling sedikit satu komponen, dan jumlah bobot komponennya sama dengan bobot CPMK. Urutan komponen menjadi urutan
              kolom tabel nilai.
            </p>
          </div>
          {bolehUbah && (
            <Button onClick={onUbah} iconStart={<Pencil aria-hidden="true" />} className="shrink-0">
              {komponen.length === 0 ? "Susun rencana penilaian" : "Ubah rencana penilaian"}
            </Button>
          )}
        </div>
        {alasanTerkunci && (
          <Alert>
            <AlertDescription>{alasanTerkunci}</AlertDescription>
          </Alert>
        )}
        {komponen.length > 0 && (bermasalah.length > 0 || diLuarCpmkAktif.length > 0) && (
          <Alert variant="destructive">
            <AlertDescription>
              Rencana penilaian belum sesuai dengan CPMK saat ini, misalnya karena bobot CPMK diubah setelah rencana disimpan
              {diLuarCpmkAktif.length > 0 && <> atau komponen {diLuarCpmkAktif.map((k) => k.nama).join(", ")} mengukur CPMK nonaktif</>}.
              {bolehUbah ? " Ubah rencana penilaian agar sesuai." : " Koordinator Mata Kuliah perlu menyesuaikannya."}
            </AlertDescription>
          </Alert>
        )}
        {komponen.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Rencana penilaian belum disusun.{bolehUbah && <> Pilih &quot;Susun rencana penilaian&quot; untuk menambahkan komponen.</>}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table aria-label="Komponen penilaian">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-14 px-4 py-3">No.</TableHead>
                  <TableHead className="px-4 py-3">Komponen dan indikator</TableHead>
                  <TableHead className="px-4 py-3">CPMK</TableHead>
                  <TableHead className="px-4 py-3">Teknik penilaian</TableHead>
                  <TableHead className="px-4 py-3 text-right">Bobot</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {komponen.map((k, i) => (
                  <TableRow key={k.id}>
                    <TableCell className="px-4 py-3.5 align-top tabular-nums">{i + 1}</TableCell>
                    <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-normal">
                      <span className="font-medium">{k.nama}</span>
                      {k.indikator && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{k.indikator}</span>}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top font-mono text-xs">
                      {k.cpmk}
                      {k.cpmkNonaktif && <span className="ml-1 font-sans text-muted-foreground">(nonaktif)</span>}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top">{k.teknik}</TableCell>
                    <TableCell className="px-4 py-3.5 text-right align-top tabular-nums">{angka(k.bobot)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section aria-labelledby="judul-ringkasan" className={`flex flex-col gap-5 ${KELAS_KARTU_BAGIAN}`}>
        <h2 id="judul-ringkasan" className="type-subtitle-2-semibold">
          Bobot komponen per CPMK
        </h2>
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Bobot komponen per CPMK">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">CPMK</TableHead>
                <TableHead className="px-4 py-3 text-right">Bobot CPMK</TableHead>
                <TableHead className="px-4 py-3 text-right">Jumlah bobot komponen</TableHead>
                <TableHead className="px-4 py-3">Keterangan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ringkasan.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="px-4 py-3 font-mono text-xs">{r.kode}</TableCell>
                  <TableCell className="px-4 py-3 text-right tabular-nums">{angka(r.bobot)}%</TableCell>
                  <TableCell className="px-4 py-3 text-right tabular-nums">{angka(r.jumlahKomponen)}%</TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    {r.masalah === null ? <Badge variant="success">Sesuai</Badge> : <span className="text-xs text-destructive">{r.masalah}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

// --- Penyunting -------------------------------------------------------------------------------

/** Baris yang sedang disunting; `kunci` stabil untuk React meskipun baris dipindah. */
interface BarisSunting {
  kunci: number;
  id: number | null;
  nama: string;
  indikator: string;
  bobot: string;
  cpmkId: number | null;
  teknikAsesmenId: number | null;
  dinilai: boolean;
}

const barisKosong = (kunci: number, cpmkId: number | null): BarisSunting => ({
  kunci,
  id: null,
  nama: "",
  indikator: "",
  bobot: "",
  cpmkId,
  teknikAsesmenId: null,
  dinilai: false,
});

interface PenyuntingProps extends RencanaPenilaianProps {
  /** Sudah tersimpan dan sedang menunggu data baru dari server. */
  menunggu: boolean;
  onTersimpan: () => void;
  onBatal: () => void;
}

function Penyunting({ portofolioMkId, komponen, opsiCpmk, opsiTeknik, menunggu, onTersimpan, onBatal }: PenyuntingProps) {
  const router = useRouter();
  const [baris, setBaris] = useState<BarisSunting[]>(() =>
    komponen.length > 0
      ? komponen.map((k, i) => ({
          kunci: i,
          id: k.id,
          nama: k.nama,
          indikator: k.indikator ?? "",
          bobot: angka(k.bobot),
          cpmkId: k.cpmkId,
          teknikAsesmenId: k.teknikAsesmenId,
          dinilai: k.dinilai,
        }))
      : // Rencana baru: satu baris untuk setiap CPMK sebagai titik awal.
        opsiCpmk.map((c, i) => barisKosong(i, c.id)),
  );
  const kunciBerikut = useRef(Math.max(komponen.length, opsiCpmk.length));
  const [galat, setGalat] = useState<{ pesan: string; rincian: Record<string, string[]> } | null>(null);
  const [menyimpan, mulai] = useTransition();

  // Teknik nonaktif hanya ditawarkan pada komponen yang sudah memakainya.
  const teknikAwal = new Map(komponen.map((k) => [k.id, k.teknikAsesmenId]));
  const kodeCpmk = new Map(opsiCpmk.map((c) => [c.id, c.kode]));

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

  function simpan() {
    setGalat(null);
    mulai(async () => {
      const hasil = await simpanRencanaPenilaian({
        portofolioMkId,
        komponen: baris.map(({ id, nama, indikator, bobot, cpmkId, teknikAsesmenId }) => ({ id, nama, indikator, bobot, cpmkId, teknikAsesmenId })),
      });
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, rincian: hasil.rincian ?? {} });
        return;
      }
      router.refresh();
      onTersimpan();
    });
  }

  const galatBidang = (indeks: number, bidang: string) => galat?.rincian[`komponen.${indeks}.${bidang}`];
  const galatCpmk = Object.entries(galat?.rincian ?? {}).flatMap(([kunci, pesan]) => {
    const cocok = /^cpmk\.(\d+)$/.exec(kunci);
    return cocok ? [{ id: Number(cocok[1]), pesan }] : [];
  });

  return (
    <section aria-labelledby="judul-sunting" className={`flex flex-col gap-5 ${KELAS_KARTU_BAGIAN}`}>
      <div className="space-y-1.5">
        <h2 id="judul-sunting" className="type-subtitle-2-semibold">
          Ubah rencana penilaian
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          Jumlah bobot komponen per CPMK diperiksa saat menyimpan. Komponen yang dikeluarkan dihapus.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {opsiCpmk.map((c) => (
            <Badge key={c.id} variant="secondary" className="font-normal">
              <span className="font-mono text-xs">{c.kode}</span>: target {angka(c.bobot)}%
            </Badge>
          ))}
        </div>
      </div>

      {galat && (
        <Alert variant="destructive">
          <AlertDescription>
            {galat.pesan}
            {galatCpmk.length > 0 && (
              <ul className="mt-2 list-disc pl-5">
                {galatCpmk.map((g) => (
                  <li key={g.id}>{g.pesan.join(" ")}</li>
                ))}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}
      {galat?.rincian._ && <PesanGalatBidang id="galat-rencana" galat={galat.rincian._} />}
      {galat?.rincian.komponen && <PesanGalatBidang id="galat-komponen" galat={galat.rincian.komponen} />}

      <ol className="flex flex-col gap-4">
        {baris.map((b, i) => {
          const idDasar = `komponen-${b.kunci}`;
          const pilihanTeknik = opsiTeknik.filter((t) => t.aktif || (b.id !== null && teknikAwal.get(b.id) === t.id));
          const atribut = (bidang: string) => ({
            "aria-invalid": galatBidang(i, bidang) ? true : undefined,
            "aria-describedby": galatBidang(i, bidang) ? `${idDasar}-${bidang}-galat` : undefined,
          });
          return (
            <li key={b.kunci} className="flex flex-col gap-3.5 rounded-xl border border-border bg-muted/15 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  Komponen ke-{i + 1}
                  {b.id === null && <span className="ml-2 text-xs font-normal text-muted-foreground">(baru)</span>}
                  {b.dinilai && <span className="ml-2 text-xs font-normal text-muted-foreground">(sudah dinilai)</span>}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Naikkan komponen ke-${i + 1}`}
                    title="Naikkan"
                    disabled={i === 0}
                    onClick={() => pindah(i, -1)}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Turunkan komponen ke-${i + 1}`}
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
                    aria-label={`Keluarkan komponen ke-${i + 1}`}
                    title={b.dinilai ? "Komponen yang sudah dinilai tidak dapat dihapus" : "Keluarkan dari rencana"}
                    disabled={b.dinilai}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setBaris((daftar) => daftar.filter((x) => x.kunci !== b.kunci))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)_7rem]">
                <Bidang id={`${idDasar}-nama`} label="Nama komponen" galat={galatBidang(i, "nama")}>
                  <Input
                    id={`${idDasar}-nama`}
                    value={b.nama}
                    maxLength={100}
                    placeholder="Tugas Individu 1"
                    {...atribut("nama")}
                    onChange={(e) => ubah(b.kunci, { nama: e.target.value })}
                  />
                </Bidang>
                <Bidang id={`${idDasar}-cpmkId`} label="CPMK yang diukur" galat={galatBidang(i, "cpmkId")}>
                  <Select
                    value={b.cpmkId === null ? null : String(b.cpmkId)}
                    disabled={b.dinilai}
                    onValueChange={(nilai) => nilai && ubah(b.kunci, { cpmkId: Number(nilai) })}
                  >
                    <SelectTrigger id={`${idDasar}-cpmkId`} className="w-full" {...atribut("cpmkId")}>
                      <SelectValue>{(n: string | null) => (n ? (kodeCpmk.get(Number(n)) ?? "CPMK nonaktif") : "Pilih CPMK")}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {opsiCpmk.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.kode}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Bidang>
                <Bidang id={`${idDasar}-teknikAsesmenId`} label="Teknik penilaian" galat={galatBidang(i, "teknikAsesmenId")}>
                  <Select
                    value={b.teknikAsesmenId === null ? null : String(b.teknikAsesmenId)}
                    onValueChange={(nilai) => nilai && ubah(b.kunci, { teknikAsesmenId: Number(nilai) })}
                  >
                    <SelectTrigger id={`${idDasar}-teknikAsesmenId`} className="w-full" {...atribut("teknikAsesmenId")}>
                      <SelectValue>
                        {(n: string | null) => {
                          const t = opsiTeknik.find((x) => String(x.id) === n);
                          return t ? `${t.nama}${t.aktif ? "" : " (nonaktif)"}` : "Pilih teknik";
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {pilihanTeknik.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.nama}
                          {!t.aktif && " (nonaktif)"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Bidang>
                <Bidang id={`${idDasar}-bobot`} label="Bobot (%)" galat={galatBidang(i, "bobot")}>
                  <Input
                    id={`${idDasar}-bobot`}
                    value={b.bobot}
                    inputMode="decimal"
                    maxLength={6}
                    {...atribut("bobot")}
                    onChange={(e) => ubah(b.kunci, { bobot: e.target.value })}
                  />
                </Bidang>
              </div>
              <Bidang id={`${idDasar}-indikator`} label="Indikator penilaian (opsional)" galat={galatBidang(i, "indikator")}>
                <Textarea
                  id={`${idDasar}-indikator`}
                  value={b.indikator}
                  rows={2}
                  maxLength={2000}
                  {...atribut("indikator")}
                  onChange={(e) => ubah(b.kunci, { indikator: e.target.value })}
                />
              </Bidang>
            </li>
          );
        })}
      </ol>
      {baris.length === 0 && (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Rencana kosong. Tambahkan minimal satu komponen untuk setiap CPMK.
        </p>
      )}

      <div>
        <Button
          type="button"
          variant="outline-primary"
          iconStart={<Plus aria-hidden="true" />}
          onClick={() => setBaris((d) => [...d, barisKosong(kunciBerikut.current++, null)])}
        >
          Tambah komponen
        </Button>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onBatal} disabled={menyimpan || menunggu}>
          Batal
        </Button>
        <Button type="button" onClick={simpan} isLoading={menyimpan || menunggu}>
          Simpan rencana penilaian
        </Button>
      </div>
    </section>
  );
}

function Bidang({ id, label, galat, children }: { id: string; label: string; galat?: string[]; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {galat && <PesanGalatBidang id={`${id}-galat`} galat={galat} />}
    </div>
  );
}
