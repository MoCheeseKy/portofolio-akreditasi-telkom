"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, TriangleAlert, X } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { StatusKeterkaitan } from "@/generated/prisma/enums";
import { TabelMatriks, type BarisMatriks, type KolomCpl } from "@/components/_shared/MatrixTable";
import { validasiKeterkaitan } from "@/app/(main)/curriculum/matrix/actions";

export type { BarisMatriks, KolomCpl };

export interface Usulan {
  cpmkId: number;
  cplId: number;
  mataKuliah: string;
  kodeCpmk: string;
  rumusanCpmk: string;
  /** Teks desimal dari kolom numeric. */
  bobot: string;
  kodeCpl: string;
  rumusanCpl: string;
  porsi: string;
  pengusul: string | null;
  cpmkAktif: boolean;
  cplAktif: boolean;
}

/** Keterkaitan yang akan ditolak (DIUSULKAN) atau dicabut (DISETUJUI). */
interface Sasaran {
  cpmkId: number;
  cplId: number;
  kodeCpmk: string;
  kodeCpl: string;
  porsi: string;
  status: Extract<StatusKeterkaitan, "DIUSULKAN" | "DISETUJUI">;
}

const angka = (teks: string) => teks.replace(".", ",");

export function ValidasiKeterkaitan({ usulan, kolom, baris }: { usulan: Usulan[]; kolom: KolomCpl[]; baris: BarisMatriks[] }) {
  const [sasaran, setSasaran] = useState<Sasaran | null>(null);
  const [putaran, setPutaran] = useState(0);
  const bukaTolak = (s: Sasaran) => {
    setSasaran(s);
    setPutaran((n) => n + 1);
  };

  const cplTanpaKontributor = kolom.filter((c) => c.aktif && c.tanpaKontributor);
  const cpmkTanpaKeterkaitan = baris.flatMap((mk) => mk.cpmk.filter((c) => Object.keys(c.sel).length === 0));

  return (
    <>
      <section className="grid gap-4 rounded-xl bg-card p-5 shadow-sm sm:grid-cols-3" aria-label="Ringkasan keterkaitan">
        <Ringkasan label="Usulan menunggu validasi" nilai={usulan.length} />
        <Ringkasan label="CPL tanpa CPMK kontributor" nilai={cplTanpaKontributor.length} penanda />
        <Ringkasan label="CPMK tanpa keterkaitan disetujui" nilai={cpmkTanpaKeterkaitan.length} penanda />
      </section>
      <DaftarUsulan usulan={usulan} onTolak={bukaTolak} />
      <section aria-labelledby="judul-matriks" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div>
          <h2 id="judul-matriks" className="type-subtitle-2-semibold">
            Matriks CPMK terhadap CPL
          </h2>
          <p className="text-sm text-muted-foreground">
            Hanya keterkaitan yang disetujui. Angka pada sel adalah porsi bobot CPMK yang dihitung ke CPL. Pilih angka itu untuk mencabut
            keterkaitan beserta catatannya.
          </p>
        </div>
        <TabelMatriks
          kolom={kolom}
          baris={baris}
          onCabut={(c) => bukaTolak({ ...c, status: "DISETUJUI" })}
        />
      </section>
      <DialogTolak key={putaran} sasaran={sasaran} onTutup={() => setSasaran(null)} />
    </>
  );
}

function Ringkasan({ label, nilai, penanda = false }: { label: string; nilai: number; penanda?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="flex items-center gap-1.5 text-sm font-medium">
        {penanda && nilai > 0 && <TriangleAlert aria-hidden="true" className="size-4 text-warning" />}
        {nilai}
      </p>
    </div>
  );
}

// --- Usulan menunggu validasi (KF-OBE-07) -----------------------------------------------------

function DaftarUsulan({ usulan, onTolak }: { usulan: Usulan[]; onTolak: (s: Sasaran) => void }) {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
  const [diproses, setDiproses] = useState<string | null>(null);
  const [, mulai] = useTransition();

  function setujui(u: Usulan) {
    setGalat(null);
    setDiproses(`${u.cpmkId}-${u.cplId}`);
    mulai(async () => {
      const hasil = await validasiKeterkaitan({
        cpmkId: u.cpmkId,
        cplId: u.cplId,
        keputusan: "SETUJUI",
        statusTerlihat: "DIUSULKAN",
        porsiTerlihat: u.porsi,
      });
      if (!hasil.ok) setGalat(hasil.pesan);
      else router.refresh();
      setDiproses(null);
    });
  }

  return (
    <section aria-labelledby="judul-usulan" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
      <div>
        <h2 id="judul-usulan" className="type-subtitle-2-semibold">
          Usulan menunggu validasi
        </h2>
        <p className="text-sm text-muted-foreground">
          Usulan dari Koordinator Mata Kuliah. Hanya keterkaitan yang disetujui yang tampil di matriks dan dihitung ke capaian CPL; penolakan
          wajib disertai catatan.
        </p>
      </div>
      {galat && (
        <Alert variant="destructive">
          <AlertDescription>{galat}</AlertDescription>
        </Alert>
      )}
      {usulan.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Tidak ada usulan yang menunggu validasi.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Usulan keterkaitan menunggu validasi">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Mata Kuliah</TableHead>
                <TableHead>CPMK (bobot)</TableHead>
                <TableHead>CPL</TableHead>
                <TableHead className="text-right">Porsi</TableHead>
                <TableHead>Diusulkan oleh</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usulan.map((u) => {
                const kunci = `${u.cpmkId}-${u.cplId}`;
                const bolehSetuju = u.cpmkAktif && u.cplAktif;
                return (
                  <TableRow key={kunci}>
                    <TableCell className="min-w-36 align-top whitespace-normal">{u.mataKuliah}</TableCell>
                    <TableCell className="max-w-sm min-w-48 align-top whitespace-normal">
                      <span className="font-mono text-xs">{u.kodeCpmk}</span>
                      <span className="ml-1 text-xs">({angka(u.bobot)}%)</span>
                      {!u.cpmkAktif && <span className="ml-1 text-xs text-muted-foreground">nonaktif</span>}
                      <p className="text-xs text-muted-foreground">{u.rumusanCpmk}</p>
                    </TableCell>
                    <TableCell className="max-w-sm min-w-48 align-top whitespace-normal">
                      <span className="font-mono text-xs">{u.kodeCpl}</span>
                      {!u.cplAktif && <span className="ml-1 text-xs text-muted-foreground">(nonaktif)</span>}
                      <p className="text-xs text-muted-foreground">{u.rumusanCpl}</p>
                    </TableCell>
                    <TableCell className="text-right align-top">{angka(u.porsi)}%</TableCell>
                    <TableCell className="align-top whitespace-normal">{u.pengusul ?? "–"}</TableCell>
                    <TableCell className="align-top">
                      <div className="flex flex-col items-stretch gap-2">
                        <Button
                          size="sm"
                          iconStart={<Check aria-hidden="true" />}
                          aria-label={`Setujui keterkaitan ${u.kodeCpmk} dengan ${u.kodeCpl}`}
                          title={bolehSetuju ? undefined : "CPMK atau CPL nonaktif; usulan ini hanya dapat ditolak."}
                          disabled={!bolehSetuju || diproses !== null}
                          isLoading={diproses === kunci}
                          onClick={() => setujui(u)}
                        >
                          Setujui
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          iconStart={<X aria-hidden="true" />}
                          aria-label={`Tolak keterkaitan ${u.kodeCpmk} dengan ${u.kodeCpl}`}
                          disabled={diproses !== null}
                          onClick={() =>
                            onTolak({ cpmkId: u.cpmkId, cplId: u.cplId, kodeCpmk: u.kodeCpmk, kodeCpl: u.kodeCpl, porsi: u.porsi, status: "DIUSULKAN" })
                          }
                        >
                          Tolak
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

// --- Tolak atau cabut -------------------------------------------------------------------------

function DialogTolak({ sasaran, onTutup }: { sasaran: Sasaran | null; onTutup: () => void }) {
  const router = useRouter();
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<{ pesan: string; catatan?: string[] } | null>(null);
  const [menyimpan, mulai] = useTransition();
  const cabut = sasaran?.status === "DISETUJUI";

  function kirim() {
    if (!sasaran) return;
    setGalat(null);
    mulai(async () => {
      const hasil = await validasiKeterkaitan({
        cpmkId: sasaran.cpmkId,
        cplId: sasaran.cplId,
        keputusan: "TOLAK",
        statusTerlihat: sasaran.status,
        porsiTerlihat: sasaran.porsi,
        catatan,
      });
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, catatan: hasil.rincian?.catatan });
        return;
      }
      router.refresh();
      onTutup();
    });
  }

  return (
    <Dialog open={sasaran !== null} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="type-subtitle-2-semibold">
            {cabut ? "Cabut" : "Tolak"} keterkaitan {sasaran?.kodeCpmk} – {sasaran?.kodeCpl}
          </DialogTitle>
          <DialogDescription>
            {cabut
              ? "Keterkaitan yang dicabut berstatus Ditolak dan tidak lagi dihitung ke capaian CPL. Koordinator dapat mengusulkannya ulang."
              : "Usulan yang ditolak dikembalikan ke Koordinator beserta catatan Anda."}{" "}
            Porsi: {sasaran ? angka(sasaran.porsi) : ""}%.
          </DialogDescription>
        </DialogHeader>
        {galat && (
          <Alert variant="destructive">
            <AlertDescription>{galat.pesan}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="catatan-penolakan">Catatan untuk Koordinator</Label>
          <Textarea
            id="catatan-penolakan"
            value={catatan}
            rows={4}
            maxLength={1000}
            aria-invalid={galat?.catatan ? true : undefined}
            aria-describedby={galat?.catatan ? "catatan-penolakan-galat" : undefined}
            onChange={(e) => setCatatan(e.target.value)}
          />
          {galat?.catatan && <PesanGalatBidang id="catatan-penolakan-galat" galat={galat.catatan} />}
        </div>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" disabled={menyimpan} />}>Batal</DialogClose>
          <Button type="button" variant="destructive" onClick={kirim} isLoading={menyimpan}>
            {cabut ? "Cabut keterkaitan" : "Tolak usulan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
