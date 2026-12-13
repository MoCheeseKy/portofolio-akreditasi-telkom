"use client";

import type { ReactNode } from "react";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";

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
import type { StatusCqi } from "@/generated/prisma/enums";
import { LENCANA_STATUS_CQI, STATUS_CQI } from "@/lib/constants/cqi";
import { hapusCqiProdi, perbaruiTindakLanjutCqiProdi, simpanCqiProdi } from "@/app/(main)/program-portfolios/actions";

export interface BarisPerbaikan {
  id: number;
  cplId: number;
  kodeCpl: string;
  /** Keterangan keadaan CPL saat ini, misalnya "CPL ini sekarang tercapai". */
  keterangan: string | null;
  masalahUtama: string;
  rencanaTindakan: string;
  penanggungJawab: string;
  waktuPelaksanaan: string;
  status: StatusCqi;
  catatanTindakLanjut: string | null;
  /** `diubah_pada` (ISO 8601) untuk pemeriksaan KONFLIK. */
  versi: string;
}

export interface DrafPerbaikan {
  cplId: number;
  kode: string;
  masalahUtama: string;
}

interface RencanaPerbaikanProps {
  portofolioProdiId: number;
  baris: BarisPerbaikan[];
  /** KF-PPS-12: CPL belum tercapai yang belum memiliki baris rencana perbaikan. */
  draf: DrafPerbaikan[];
  opsiCpl: { id: number; kode: string }[];
  /** Mengubah isi baris: Kaprodi selama Draf dan periode terbuka. */
  bolehUbah: boolean;
  /** Memperbarui status dan catatan tindak lanjut: Kaprodi pada status portofolio dan periode apa pun. */
  bolehTindakLanjut: boolean;
  maksTeks: number;
}

/** Bagian 6, KF-PPS-11, 12: Tindak Lanjut dan Rencana Perbaikan Portofolio Program Studi. */
export function RencanaPerbaikan({ portofolioProdiId, baris, draf, opsiCpl, bolehUbah, bolehTindakLanjut, maksTeks }: RencanaPerbaikanProps) {
  const adaAksi = bolehUbah || bolehTindakLanjut;
  const formulir = { portofolioProdiId, opsiCpl, maksTeks };
  return (
    <div className="flex flex-col gap-4">
      {draf.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-destructive/50 p-4">
          <div>
            <p className="text-sm font-medium">CPL belum tercapai yang belum memiliki rencana perbaikan</p>
            <p className="text-sm text-muted-foreground">
              Setiap CPL belum tercapai memerlukan paling sedikit satu rencana perbaikan sebelum portofolio difinalkan (SRS 8).
              {bolehUbah && " Baris sudah disiapkan; lengkapi lalu simpan."}
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {draf.map((d) => (
              <li key={d.cplId} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                <span className="text-sm">
                  <span className="font-mono text-xs font-medium">{d.kode}</span>: {d.masalahUtama}
                </span>
                {bolehUbah && (
                  <FormulirPerbaikan
                    {...formulir}
                    awal={{ cplId: d.cplId, masalahUtama: d.masalahUtama }}
                    pemicu={
                      <DialogTrigger
                        render={<Button size="sm" iconStart={<Pencil aria-hidden="true" />} aria-label={`Lengkapi rencana perbaikan ${d.kode}`} />}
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
        <p className="text-sm text-muted-foreground">Belum ada rencana perbaikan.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Rencana perbaikan">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">CPL</TableHead>
                <TableHead className="px-4 py-3">Masalah utama</TableHead>
                <TableHead className="px-4 py-3">Rencana tindakan</TableHead>
                <TableHead className="px-4 py-3">Pelaksanaan</TableHead>
                <TableHead className="px-4 py-3">Tindak lanjut</TableHead>
                {adaAksi && (
                  <TableHead className="px-4 py-3">
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {baris.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="px-4 py-3.5 align-top">
                    <Badge variant="outline" className="font-mono">
                      {b.kodeCpl}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs min-w-48 px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                    <span className="whitespace-pre-line">{b.masalahUtama}</span>
                    {b.keterangan && <span className="mt-1.5 block text-xs text-muted-foreground">{b.keterangan}</span>}
                  </TableCell>
                  <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-pre-line leading-relaxed">{b.rencanaTindakan}</TableCell>
                  <TableCell className="min-w-44 px-4 py-3.5 align-top whitespace-normal">
                    <span className="block font-medium text-foreground">{b.penanggungJawab}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{b.waktuPelaksanaan}</span>
                  </TableCell>
                  <TableCell className="max-w-xs min-w-40 px-4 py-3.5 align-top whitespace-normal">
                    <Badge variant={LENCANA_STATUS_CQI[b.status].varian}>{LENCANA_STATUS_CQI[b.status].label}</Badge>
                    {b.catatanTindakLanjut && <span className="mt-1.5 block text-sm leading-relaxed whitespace-pre-line">{b.catatanTindakLanjut}</span>}
                  </TableCell>
                  {adaAksi && (
                    <TableCell className="px-4 py-3.5 align-top">
                      <div className="flex flex-nowrap items-center justify-end gap-1">
                        {bolehTindakLanjut && (
                          <FormulirTindakLanjut
                            portofolioProdiId={portofolioProdiId}
                            baris={b}
                            maksTeks={maksTeks}
                            pemicu={
                              <DialogTrigger
                                render={
                                  <Button variant="ghost" size="icon-sm" aria-label={`Perbarui tindak lanjut ${b.kodeCpl}`} title="Tindak lanjut" />
                                }
                              >
                                <ListChecks aria-hidden="true" />
                              </DialogTrigger>
                            }
                          />
                        )}
                        {bolehUbah && (
                          <>
                            <FormulirPerbaikan
                              {...formulir}
                              awal={b}
                              pemicu={
                                <DialogTrigger
                                  render={<Button variant="ghost" size="icon-sm" aria-label={`Ubah rencana perbaikan ${b.kodeCpl}`} title="Ubah" />}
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
                                      aria-label={`Hapus rencana perbaikan ${b.kodeCpl}`}
                                      title="Hapus"
                                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    />
                                  }
                                >
                                  <Trash2 aria-hidden="true" />
                                </AlertDialogTrigger>
                              }
                              judul="Hapus rencana perbaikan?"
                              deskripsi={`Rencana perbaikan ${b.kodeCpl} "${b.masalahUtama}" akan dihapus. Penghapusan tercatat di log audit.`}
                              labelKonfirmasi="Hapus"
                              varian="destructive"
                              aksi={() => hapusCqiProdi({ portofolioProdiId, id: b.id })}
                            />
                          </>
                        )}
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
          <FormulirPerbaikan
            {...formulir}
            pemicu={
              <DialogTrigger render={<Button variant="outline" iconStart={<Plus aria-hidden="true" />} />}>Tambah rencana perbaikan</DialogTrigger>
            }
          />
        </div>
      )}
    </div>
  );
}

interface FormulirPerbaikanProps {
  portofolioProdiId: number;
  opsiCpl: { id: number; kode: string }[];
  maksTeks: number;
  pemicu: ReactNode;
  /** Baris tersimpan (mode ubah) atau draf KF-PPS-12 (mode tambah dengan isian awal). */
  awal?: Partial<BarisPerbaikan> & Pick<BarisPerbaikan, "cplId" | "masalahUtama">;
}

function FormulirPerbaikan({ portofolioProdiId, opsiCpl, maksTeks, pemicu, awal }: FormulirPerbaikanProps) {
  const ubah = awal?.id !== undefined;
  // CPL lama yang sudah nonaktif tetap dapat dipilih pada mode ubah agar baris tidak berpindah CPL.
  const opsi = [
    ...opsiCpl.map((c) => ({ nilai: String(c.id), label: c.kode })),
    ...(awal?.cplId && !opsiCpl.some((c) => c.id === awal.cplId)
      ? [{ nilai: String(awal.cplId), label: `${awal.kodeCpl ?? "CPL"} (nonaktif)` }]
      : []),
  ];
  return (
    <DialogFormulir
      pemicu={pemicu}
      judul={ubah ? "Ubah rencana perbaikan" : "Tambah rencana perbaikan"}
      deskripsi="Tindak lanjut untuk tahun ajaran berikutnya. Semua isian wajib diisi."
      aksi={simpanCqiProdi}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioProdiId" value={portofolioProdiId} />
          <input type="hidden" name="id" value={awal?.id ?? ""} />
          {awal?.versi && <input type="hidden" name="versi" value={awal.versi} />}
          <BidangPilihan
            name="cplId"
            label="CPL"
            opsi={opsi}
            nilaiAwal={nilai("cplId", awal ? String(awal.cplId) : undefined)}
            placeholder="Pilih CPL"
            galat={galat.cplId}
          />
          <BidangTeksPanjang
            name="masalahUtama"
            label="Masalah utama"
            defaultValue={nilai("masalahUtama", awal?.masalahUtama)}
            galat={galat.masalahUtama}
            rows={2}
            maxLength={maksTeks}
            required
          />
          <BidangTeksPanjang
            name="rencanaTindakan"
            label="Rencana tindakan"
            defaultValue={nilai("rencanaTindakan", awal?.rencanaTindakan)}
            galat={galat.rencanaTindakan}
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
              name="waktuPelaksanaan"
              label="Waktu pelaksanaan"
              defaultValue={nilai("waktuPelaksanaan", awal?.waktuPelaksanaan)}
              galat={galat.waktuPelaksanaan}
              placeholder="Misalnya Tahun ajaran 2027/2028"
              maxLength={100}
              required
            />
          </div>
        </>
      )}
    </DialogFormulir>
  );
}

interface FormulirTindakLanjutProps {
  portofolioProdiId: number;
  baris: BarisPerbaikan;
  maksTeks: number;
  pemicu: ReactNode;
}

/** Tindak lanjut rencana perbaikan: status dan catatan, juga setelah portofolio Final (keputusan pemilik produk). */
function FormulirTindakLanjut({ portofolioProdiId, baris, maksTeks, pemicu }: FormulirTindakLanjutProps) {
  return (
    <DialogFormulir
      pemicu={pemicu}
      judul="Perbarui tindak lanjut"
      deskripsi={`${baris.kodeCpl}: ${baris.masalahUtama}`}
      aksi={perbaruiTindakLanjutCqiProdi}
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name="portofolioProdiId" value={portofolioProdiId} />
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
            defaultValue={nilai("catatan", baris.catatanTindakLanjut ?? "")}
            galat={galat.catatan}
            rows={4}
            maxLength={maksTeks}
            placeholder="Misalnya: lokakarya penulisan ilmiah sudah dilaksanakan pada Februari 2028; capaian CPL-05 angkatan berikutnya naik menjadi 72%."
          />
        </>
      )}
    </DialogFormulir>
  );
}
