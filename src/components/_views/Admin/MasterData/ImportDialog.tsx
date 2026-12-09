"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { HasilAksi } from "@/lib/action-result";
import { JENIS_IMPOR, type JenisImpor, type LaporanImpor } from "@/lib/imports/types";

type Keadaan =
  | { tahap: "pilih"; galat: string | null }
  | { tahap: "kirim" }
  | { tahap: "selesai"; laporan: LaporanImpor };

interface DialogImporProps {
  /** Satu jenis, atau beberapa jenis yang dipilih pengguna di dalam dialog. */
  jenis: JenisImpor | readonly JenisImpor[];
  judul?: string;
}

/**
 * Impor data induk dari berkas XLSX/CSV (UI-03, KF-DI-03 s.d. 05): unduh templat, unggah berkas,
 * lalu tampilkan laporan per baris. Baris valid langsung tersimpan; tabel dimuat ulang setelahnya.
 */
export function DialogImpor({ jenis: jenisProp, judul }: DialogImporProps) {
  const pilihan: readonly JenisImpor[] = typeof jenisProp === "string" ? [jenisProp] : jenisProp;
  const [jenis, setJenis] = useState<JenisImpor>(pilihan[0]!);
  const definisi = JENIS_IMPOR[jenis];
  const router = useRouter();
  const idBerkas = useId();
  const idPilihan = useId();
  const [terbuka, setTerbuka] = useState(false);
  const [keadaan, setKeadaan] = useState<Keadaan>({ tahap: "pilih", galat: null });

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formulir = new FormData(event.currentTarget);
    const berkas = formulir.get("berkas");
    if (!(berkas instanceof File) || berkas.size === 0) {
      setKeadaan({ tahap: "pilih", galat: "Pilih berkas XLSX atau CSV yang akan diimpor." });
      return;
    }
    setKeadaan({ tahap: "kirim" });
    try {
      const respons = await fetch(`/api/imports/${jenis}`, { method: "POST", body: formulir });
      const hasil = (await respons.json()) as HasilAksi<LaporanImpor>;
      if (!hasil.ok) {
        setKeadaan({ tahap: "pilih", galat: hasil.pesan });
        return;
      }
      setKeadaan({ tahap: "selesai", laporan: hasil.data });
      router.refresh();
    } catch {
      setKeadaan({ tahap: "pilih", galat: "Berkas tidak dapat dikirim. Periksa koneksi Anda, lalu coba lagi." });
    }
  }

  const wajib = definisi.kolom.filter((k) => k.wajib).map((k) => k.nama);
  const opsional = definisi.kolom.filter((k) => !k.wajib).map((k) => k.nama);

  return (
    <Dialog
      open={terbuka}
      onOpenChange={(buka) => {
        setTerbuka(buka);
        if (buka) {
          setKeadaan({ tahap: "pilih", galat: null });
          setJenis(pilihan[0]!);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" iconStart={<Upload aria-hidden="true" />} />}>Impor</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="type-subtitle-2-semibold">{judul ?? `Impor ${definisi.label}`}</DialogTitle>
          <DialogDescription>
            Kolom wajib: {wajib.join(", ")}
            {opsional.length > 0 && <>; kolom opsional: {opsional.join(", ")}</>}. Data yang sudah ada dicocokkan
            dengan {definisi.kunci.join(" + ")} lalu diperbarui.
          </DialogDescription>
        </DialogHeader>

        {keadaan.tahap === "selesai" ? (
          <LaporanHasil laporan={keadaan.laporan} onUlang={() => setKeadaan({ tahap: "pilih", galat: null })} />
        ) : (
          <form onSubmit={kirim} className="flex flex-col gap-4" noValidate>
            {pilihan.length > 1 && (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-sm font-medium">Jenis data</legend>
                <div className="flex flex-wrap gap-2">
                  {pilihan.map((j) => (
                    <label
                      key={j}
                      htmlFor={`${idPilihan}-${j}`}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
                    >
                      <input
                        id={`${idPilihan}-${j}`}
                        type="radio"
                        name="jenisImpor"
                        value={j}
                        checked={jenis === j}
                        onChange={() => {
                          setJenis(j);
                          setKeadaan({ tahap: "pilih", galat: null });
                        }}
                        className="accent-primary"
                      />
                      {JENIS_IMPOR[j].label.charAt(0).toUpperCase() + JENIS_IMPOR[j].label.slice(1)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {keadaan.tahap === "pilih" && keadaan.galat && (
              <Alert variant="destructive">
                <AlertDescription>{keadaan.galat}</AlertDescription>
              </Alert>
            )}
            <a
              href={`/api/imports/templates/${jenis}`}
              download
              className={buttonVariants({ variant: "outline-primary", className: "self-start" })}
            >
              <Download aria-hidden="true" />
              Unduh templat
            </a>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={idBerkas}>Berkas</Label>
              <Input id={idBerkas} name="berkas" type="file" accept=".xlsx,.csv" aria-describedby={`${idBerkas}-keterangan`} />
              <p id={`${idBerkas}-keterangan`} className="text-xs text-muted-foreground">
                XLSX atau CSV, paling besar 5 MB dan 2.000 baris. CSV boleh memakai pemisah koma atau titik koma.
              </p>
            </div>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>Batal</DialogClose>
              <Button type="submit" isLoading={keadaan.tahap === "kirim"}>
                Impor
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function LaporanHasil({ laporan, onUlang }: { laporan: LaporanImpor; onUlang: () => void }) {
  const ringkasan = [
    { label: "Ditambah", nilai: laporan.ditambah },
    { label: "Diperbarui", nilai: laporan.diperbarui },
    { label: "Tidak berubah", nilai: laporan.tidakBerubah },
    { label: "Gagal", nilai: laporan.gagal.length },
  ];

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm">
        {laporan.jumlahBaris} baris diproses.{" "}
        {laporan.gagal.length === 0
          ? "Seluruh baris berhasil disimpan."
          : "Baris yang valid sudah disimpan. Perbaiki baris yang gagal, lalu impor ulang berkasnya; baris yang sudah tersimpan tidak akan menjadi ganda."}
      </p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ringkasan.map((r) => (
          <div key={r.label} className="rounded-lg border border-border px-3 py-2">
            <dt className="text-xs text-muted-foreground">{r.label}</dt>
            <dd className={r.label === "Gagal" && r.nilai > 0 ? "text-lg font-semibold text-destructive" : "text-lg font-semibold"}>
              {r.nilai}
            </dd>
          </div>
        ))}
      </dl>
      {laporan.gagal.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-lg border border-border">
          <Table aria-label="Baris yang gagal diimpor">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-16">Baris</TableHead>
                <TableHead>Kunci</TableHead>
                <TableHead>Alasan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {laporan.gagal.map((g) => (
                <TableRow key={g.baris}>
                  <TableCell className="align-top">{g.baris}</TableCell>
                  <TableCell className="align-top font-mono text-xs">{g.kunci || "–"}</TableCell>
                  <TableCell className="whitespace-normal">
                    <ul className="flex flex-col gap-0.5">
                      {g.alasan.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onUlang}>
          Impor berkas lain
        </Button>
        <DialogClose render={<Button type="button" />}>Selesai</DialogClose>
      </DialogFooter>
    </div>
  );
}
