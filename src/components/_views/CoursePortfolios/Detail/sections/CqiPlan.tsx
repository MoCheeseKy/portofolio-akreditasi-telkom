"use client";

import type { ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan } from "@/components/_shared/FormFields/SelectField";
import { BidangTeksPanjang } from "@/components/_shared/FormFields/TextareaField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { hapusCqiMk, simpanCqiMk } from "@/app/(main)/course-portfolios/[id]/actions";

export interface BarisCqi {
  id: number;
  cpmkId: number | null;
  kodeCpmk: string | null;
  /** Keterangan keadaan CPMK saat ini, misalnya "CPMK ini sekarang tercapai". */
  keterangan: string | null;
  masalah: string;
  rencanaPerbaikan: string;
  penanggungJawab: string;
  jadwalImplementasi: string;
  /** `diubah_pada` (ISO 8601) untuk pemeriksaan KONFLIK. */
  versi: string;
}

export interface DrafCqi {
  cpmkId: number;
  kode: string;
  masalah: string;
}

interface RencanaCqiProps {
  portofolioMkId: number;
  baris: BarisCqi[];
  /** KF-PMK-13: CPMK tidak tercapai yang belum memiliki baris CQI. */
  draf: DrafCqi[];
  opsiCpmk: { id: number; kode: string }[];
  bolehUbah: boolean;
  maksTeks: number;
}

/** Bagian 5, KF-PMK-12, 13: rencana CQI Portofolio Mata Kuliah. */
export function RencanaCqi({ portofolioMkId, baris, draf, opsiCpmk, bolehUbah, maksTeks }: RencanaCqiProps) {
  const formulir = { portofolioMkId, opsiCpmk, maksTeks };
  return (
    <div className="flex flex-col gap-4">
      {draf.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-destructive/50 p-4">
          <div>
            <p className="text-sm font-medium">CPMK tidak tercapai yang belum memiliki rencana CQI</p>
            <p className="text-sm text-muted-foreground">
              Setiap CPMK tidak tercapai memerlukan paling sedikit satu baris CQI sebelum portofolio dikunci (SRS 8).
              {bolehUbah && " Baris sudah disiapkan; lengkapi lalu simpan."}
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {draf.map((d) => (
              <li key={d.cpmkId} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                <span className="text-sm">{d.masalah}</span>
                {bolehUbah && (
                  <FormulirCqi
                    {...formulir}
                    awal={{ cpmkId: d.cpmkId, masalah: d.masalah }}
                    pemicu={
                      <DialogTrigger
                        render={<Button size="sm" iconStart={<Pencil aria-hidden="true" />} aria-label={`Lengkapi rencana CQI ${d.kode}`} />}
                      >
                        Lengkapi
                      </DialogTrigger>
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {baris.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada rencana CQI.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Rencana CQI">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">Masalah</TableHead>
                <TableHead className="px-4 py-3">Rencana perbaikan</TableHead>
                <TableHead className="px-4 py-3">Penanggung jawab</TableHead>
                <TableHead className="px-4 py-3">Jadwal implementasi</TableHead>
                {bolehUbah && (
                  <TableHead className="px-4 py-3">
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {baris.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="max-w-xs min-w-48 px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                    <span className="mb-1.5 flex flex-wrap items-center gap-1">
                      {b.kodeCpmk ? (
                        <Badge variant="outline" className="font-mono">
                          {b.kodeCpmk}
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Masalah umum</Badge>
                      )}
                    </span>
                    <span className="whitespace-pre-line">{b.masalah}</span>
                    {b.keterangan && <span className="mt-1.5 block text-xs text-muted-foreground">{b.keterangan}</span>}
                  </TableCell>
                  <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-pre-line leading-relaxed">{b.rencanaPerbaikan}</TableCell>
                  <TableCell className="px-4 py-3.5 align-top whitespace-normal">{b.penanggungJawab}</TableCell>
                  <TableCell className="px-4 py-3.5 align-top whitespace-normal">{b.jadwalImplementasi}</TableCell>
                  {bolehUbah && (
                    <TableCell className="px-4 py-3.5 align-top">
                      <div className="flex flex-nowrap items-center justify-end gap-1">
                        <FormulirCqi
                          {...formulir}
                          awal={b}
                          pemicu={
                            <DialogTrigger
                              render={<Button variant="ghost" size="icon-sm" aria-label={`Ubah rencana CQI: ${b.masalah}`} title="Ubah" />}
                            >
                              <Pencil aria-hidden="true" />
                            </DialogTrigger>
                          }
                        />
                        <KonfirmasiAksi
                          pemicu={
                            <AlertDialogTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Hapus rencana CQI: ${b.masalah}`}
                                  title="Hapus"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                />
                              }
                            >
                              <Trash2 aria-hidden="true" />
                            </AlertDialogTrigger>
                          }
                          judul="Hapus baris CQI?"
                          deskripsi={`Baris "${b.masalah}" akan dihapus dari rencana CQI. Penghapusan tercatat di log audit.`}
                          labelKonfirmasi="Hapus"
                          varian="destructive"
                          aksi={() => hapusCqiMk({ portofolioMkId, id: b.id })}
                        />
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {bolehUbah && (
        <div>
          <FormulirCqi
            {...formulir}
            pemicu={<DialogTrigger render={<Button variant="outline" iconStart={<Plus aria-hidden="true" />} />}>Tambah baris CQI</DialogTrigger>}
          />
        </div>
      )}
    </div>
  );
}

interface FormulirCqiProps {
  portofolioMkId: number;
  opsiCpmk: { id: number; kode: string }[];
  maksTeks: number;
  pemicu: ReactNode;
  /** Baris tersimpan (mode ubah) atau draf KF-PMK-13 (mode tambah dengan isian awal). */
  awal?: Partial<BarisCqi> & Pick<BarisCqi, "cpmkId" | "masalah">;
}

function FormulirCqi({ portofolioMkId, opsiCpmk, maksTeks, pemicu, awal }: FormulirCqiProps) {
  const ubah = awal?.id !== undefined;
  // CPMK lama yang sudah nonaktif tetap dapat dipilih pada mode ubah agar baris tidak berpindah CPMK.
  const opsi = [
    ...opsiCpmk.map((c) => ({ nilai: String(c.id), label: c.kode })),
    ...(awal?.cpmkId && !opsiCpmk.some((c) => c.id === awal.cpmkId)
      ? [{ nilai: String(awal.cpmkId), label: `${awal.kodeCpmk ?? "CPMK"} (nonaktif)` }]
      : []),
    { nilai: "umum", label: "Masalah umum (tidak terkait satu CPMK)" },
  ];
  return (
    <DialogFormulir
      pemicu={pemicu}
      judul={ubah ? "Ubah rencana CQI" : "Tambah rencana CQI"}
      deskripsi="Rencana perbaikan berkelanjutan untuk periode berikutnya. Semua isian wajib diisi."
      aksi={simpanCqiMk}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioMkId" value={portofolioMkId} />
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          {awal?.versi && <input type="hidden" name="versi" value={awal.versi} />}
          <BidangPilihan
            name="cpmkId"
            label="CPMK"
            opsi={opsi}
            nilaiAwal={nilai("cpmkId", awal ? (awal.cpmkId === null ? "umum" : String(awal.cpmkId)) : undefined)}
            placeholder="Pilih CPMK"
            galat={galat.cpmkId}
          />
          <BidangTeksPanjang
            name="masalah"
            label="Masalah"
            defaultValue={nilai("masalah", awal?.masalah)}
            galat={galat.masalah}
            rows={2}
            maxLength={maksTeks}
            required
          />
          <BidangTeksPanjang
            name="rencanaPerbaikan"
            label="Rencana perbaikan"
            defaultValue={nilai("rencanaPerbaikan", awal?.rencanaPerbaikan)}
            galat={galat.rencanaPerbaikan}
            rows={4}
            maxLength={maksTeks}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <BidangIsian
              name="penanggungJawab"
              label="Penanggung jawab"
              defaultValue={nilai("penanggungJawab", awal?.penanggungJawab)}
              galat={galat.penanggungJawab}
              maxLength={150}
              required
            />
            <BidangIsian
              name="jadwalImplementasi"
              label="Jadwal implementasi"
              defaultValue={nilai("jadwalImplementasi", awal?.jadwalImplementasi)}
              galat={galat.jadwalImplementasi}
              placeholder="Misalnya Semester depan"
              maxLength={100}
              required
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}
