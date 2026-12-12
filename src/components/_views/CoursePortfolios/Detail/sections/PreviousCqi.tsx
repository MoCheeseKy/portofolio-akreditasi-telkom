"use client";

import type { ReactNode } from "react";
import { CornerDownRight, Pencil } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { BidangPilihan } from "@/components/_shared/FormFields/SelectField";
import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StatusCqi } from "@/generated/prisma/enums";
import { LENCANA_STATUS_CQI, STATUS_CQI } from "@/lib/constants/cqi";
import { lanjutkanCqi, perbaruiTindakLanjutCqi } from "@/app/(main)/course-portfolios/[id]/actions";

export interface BarisCqiSebelumnya {
  id: number;
  kodeCpmk: string | null;
  masalah: string;
  rencanaPerbaikan: string;
  penanggungJawab: string;
  jadwalImplementasi: string;
  status: StatusCqi;
  catatan: string | null;
  /** Sudah dilanjutkan sebagai baris CQI portofolio ini. */
  dilanjutkan: boolean;
  /** `diubah_pada` (ISO 8601) untuk pemeriksaan KONFLIK. */
  versi: string;
}

interface CqiSebelumnyaProps {
  portofolioMkId: number;
  periode: string;
  baris: BarisCqiSebelumnya[];
  bolehUbah: boolean;
  maksTeks: number;
}

/** KF-PMK-14, US-14: rencana CQI periode sebelumnya beserta status tindak lanjutnya. */
export function CqiSebelumnya({ portofolioMkId, periode, baris, bolehUbah, maksTeks }: CqiSebelumnyaProps) {
  if (baris.length === 0) {
    return <p className="text-sm text-muted-foreground">Portofolio {periode} tidak memiliki rencana CQI.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table aria-label={`Rencana CQI periode ${periode}`}>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="px-4 py-3">CPMK</TableHead>
            <TableHead className="px-4 py-3">Masalah dan rencana perbaikan</TableHead>
            <TableHead className="px-4 py-3">Pelaksanaan</TableHead>
            <TableHead className="px-4 py-3">Tindak lanjut</TableHead>
            {bolehUbah && (
              <TableHead className="px-4 py-3">
                <span className="sr-only">Aksi</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {baris.map((b) => {
            const label = b.kodeCpmk ?? "Masalah umum";
            return (
              <TableRow key={b.id}>
                <TableCell className="px-4 py-3.5 align-top">
                  {b.kodeCpmk ? (
                    <Badge variant="outline" className="font-mono">
                      {b.kodeCpmk}
                    </Badge>
                  ) : (
                    <span className="text-sm text-muted-foreground">Umum</span>
                  )}
                </TableCell>
                <TableCell className="max-w-md min-w-64 px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                  <span className="block font-medium whitespace-pre-line">{b.masalah}</span>
                  <span className="mt-1.5 block text-sm whitespace-pre-line text-muted-foreground">{b.rencanaPerbaikan}</span>
                </TableCell>
                <TableCell className="min-w-40 px-4 py-3.5 align-top whitespace-normal">
                  <span className="block font-medium text-foreground">{b.penanggungJawab}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{b.jadwalImplementasi}</span>
                </TableCell>
                <TableCell className="max-w-xs min-w-48 px-4 py-3.5 align-top whitespace-normal">
                  <Badge variant={LENCANA_STATUS_CQI[b.status].varian}>{LENCANA_STATUS_CQI[b.status].label}</Badge>
                  {b.catatan && <span className="mt-1.5 block text-sm leading-relaxed whitespace-pre-line">{b.catatan}</span>}
                  {b.dilanjutkan && <span className="mt-1.5 block text-xs text-muted-foreground">Dilanjutkan di Rencana CQI periode ini.</span>}
                </TableCell>
                {bolehUbah && (
                  <TableCell className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <FormulirTindakLanjut
                        portofolioMkId={portofolioMkId}
                        baris={b}
                        maksTeks={maksTeks}
                        pemicu={
                          <DialogTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                iconStart={<Pencil aria-hidden="true" />}
                                aria-label={`Perbarui tindak lanjut ${label}`}
                              />
                            }
                          >
                            Tindak lanjut
                          </DialogTrigger>
                        }
                      />
                      {!b.dilanjutkan && (
                        <KonfirmasiAksi
                          pemicu={
                            <AlertDialogTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  iconStart={<CornerDownRight aria-hidden="true" />}
                                  aria-label={`Lanjutkan rencana ${label} ke periode ini`}
                                />
                              }
                            >
                              Lanjutkan
                            </AlertDialogTrigger>
                          }
                          judul="Lanjutkan ke periode ini?"
                          deskripsi={`Rencana "${b.masalah}" disalin sebagai baris baru di Rencana CQI portofolio ini dan dapat diubah sesudahnya. Status rencana lama tidak berubah.`}
                          labelKonfirmasi="Lanjutkan"
                          aksi={() => lanjutkanCqi({ portofolioMkId, id: b.id })}
                        />
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

interface FormulirTindakLanjutProps {
  portofolioMkId: number;
  baris: BarisCqiSebelumnya;
  maksTeks: number;
  pemicu: ReactNode;
}

function FormulirTindakLanjut({ portofolioMkId, baris, maksTeks, pemicu }: FormulirTindakLanjutProps) {
  return (
    <DialogFormulir
      pemicu={pemicu}
      judul="Perbarui tindak lanjut"
      deskripsi={`${baris.kodeCpmk ?? "Masalah umum"}: ${baris.masalah}`}
      aksi={perbaruiTindakLanjutCqi}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioMkId" value={portofolioMkId} />
          <input type="hidden" name="id" value={baris.id} />
          <input type="hidden" name="versi" value={baris.versi} />
          <BidangPilihan
            name="status"
            label="Status tindak lanjut"
            opsi={STATUS_CQI.map((s) => ({ nilai: s, label: LENCANA_STATUS_CQI[s].label }))}
            nilaiAwal={nilai("status", baris.status)}
            placeholder="Pilih status"
            galat={galat.status}
          />
          <BidangTeksPanjang
            name="catatan"
            label="Catatan tindak lanjut"
            defaultValue={nilai("catatan", baris.catatan ?? "")}
            galat={galat.catatan}
            rows={4}
            maxLength={maksTeks}
            placeholder="Misalnya: latihan studi kasus sudah ditambahkan pada pertemuan 5–7; nilai CPMK-021 naik dari 58% menjadi 76%."
          />
        </>
      )}
    </DialogFormulir>
  );
}
