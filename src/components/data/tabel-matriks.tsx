"use client";

import { Fragment } from "react";
import { TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface KolomCpl {
  id: number;
  kode: string;
  rumusan: string;
  aktif: boolean;
  /** CPL tanpa CPMK kontributor yang disetujui (KF-OBE-09). */
  tanpaKontributor: boolean;
}

export interface BarisMatriks {
  id: number;
  kode: string;
  nama: string;
  sks: number;
  semesterKe: number;
  aktif: boolean;
  /** CPMK aktif; `sel` memetakan id CPL ke porsi keterkaitan yang disetujui. */
  cpmk: { id: number; kode: string; rumusan: string; bobot: string; sel: Record<number, string> }[];
}

const angka = (teks: string) => teks.replace(".", ",");

/** Sel matriks yang dipilih untuk dicabut. */
export interface SelMatriks {
  cpmkId: number;
  cplId: number;
  kodeCpmk: string;
  kodeCpl: string;
  porsi: string;
}

/**
 * Matriks CPMK terhadap CPL (KF-OBE-08, 09; KF-PPS-04): baris mata kuliah dan CPMK aktif, kolom CPL, sel berisi porsi
 * keterkaitan DISETUJUI. Tanpa `onCabut` matriks hanya-baca.
 */
export function TabelMatriks({ kolom, baris, onCabut }: { kolom: KolomCpl[]; baris: BarisMatriks[]; onCabut?: (s: SelMatriks) => void }) {
  return (
    <>
      {baris.length === 0 || kolom.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {kolom.length === 0 ? "Kurikulum ini belum memiliki CPL aktif." : "Belum ada mata kuliah dengan CPMK aktif pada kurikulum ini."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Matriks CPMK terhadap CPL">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>CPMK</TableHead>
                <TableHead className="text-right">Bobot</TableHead>
                {kolom.map((c) => (
                  <TableHead key={c.id} className="text-center align-bottom" title={c.rumusan}>
                    <span className="flex flex-col items-center gap-1 py-1">
                      <span className="font-mono text-xs">{c.kode}</span>
                      {!c.aktif && <span className="text-[0.7rem] font-normal text-muted-foreground">nonaktif</span>}
                      {c.aktif && c.tanpaKontributor && (
                        <Badge variant="warning">
                          <TriangleAlert aria-hidden="true" />
                          Belum ada CPMK
                        </Badge>
                      )}
                    </span>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {baris.map((mk) => (
                <Fragment key={mk.id}>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={2 + kolom.length} className="text-sm font-medium">
                      <span className="font-mono text-xs">{mk.kode}</span> {mk.nama}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {mk.sks} SKS · Semester {mk.semesterKe}
                        {!mk.aktif && " · nonaktif"}
                      </span>
                    </TableCell>
                  </TableRow>
                  {mk.cpmk.map((c) => {
                    const tanpaKeterkaitan = Object.keys(c.sel).length === 0;
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="align-top" title={c.rumusan}>
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs">{c.kode}</span>
                            {tanpaKeterkaitan && (
                              <Badge variant="warning">
                                <TriangleAlert aria-hidden="true" />
                                Belum terkait CPL
                              </Badge>
                            )}
                          </span>
                        </TableCell>
                        <TableCell className="text-right align-top">{angka(c.bobot)}%</TableCell>
                        {kolom.map((k) => {
                          const porsi = c.sel[k.id];
                          return (
                            <TableCell key={k.id} className="text-center align-top">
                              {porsi === undefined ? (
                                <span className="text-muted-foreground" aria-label="Tidak terkait">
                                  –
                                </span>
                              ) : !onCabut ? (
                                <span className="font-medium text-success">{angka(porsi)}%</span>
                              ) : (
                                <Button
                                  size="xs"
                                  variant="ghost"
                                  className="font-medium text-success hover:text-destructive"
                                  aria-label={`${c.kode} terkait ${k.kode} dengan porsi ${angka(porsi)}%. Cabut keterkaitan`}
                                  title="Cabut keterkaitan"
                                  onClick={() => onCabut({ cpmkId: c.id, cplId: k.id, kodeCpmk: c.kode, kodeCpl: k.kode, porsi })}
                                >
                                  {angka(porsi)}%
                                </Button>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
