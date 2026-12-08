"use client";

import { MessageSquarePlus } from "lucide-react";

import { BidangTeksPanjang } from "@/components/formulir/bidang-teks-panjang";
import { DialogFormulir, type AksiFormulir } from "@/components/formulir/dialog-formulir";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";

export interface CatatanTinjauanTampil {
  id: number;
  isi: string;
  penulis: string;
  peran: string | null;
  /** Waktu tulis yang sudah diformat (WIB). */
  waktu: string;
  /** ISO 8601 untuk atribut `dateTime`. */
  waktuIso: string;
}

interface CatatanTinjauanProps {
  catatan: CatatanTinjauanTampil[];
  /** Tombol tulis hanya untuk peran yang berhak (SDD 9.3); server tetap memeriksa ulang. */
  bolehTulis: boolean;
  aksi: AksiFormulir;
  /** Nama dan nilai isian tersembunyi pemilik catatan, misalnya `portofolioMkId`. */
  namaPemilik: "portofolioMkId" | "portofolioProdiId";
  idPemilik: number;
  maksIsi: number;
}

/** KF-PDK-05: daftar catatan tinjauan portofolio dan formulir menambah catatan. Catatan tidak dapat diubah atau dihapus. */
export function CatatanTinjauan({ catatan, bolehTulis, aksi, namaPemilik, idPemilik, maksIsi }: CatatanTinjauanProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground">
          Catatan dari Koordinator Mata Kuliah, Kaprodi, atau Penjamin Mutu atas portofolio ini. Catatan tidak dapat diubah atau dihapus; tulis
          catatan baru untuk meralat. Catatan tidak dicetak di laporan PDF, XLSX, maupun ZIP.
        </p>
        {bolehTulis && (
          <DialogFormulir
            pemicu={<DialogTrigger render={<Button size="sm" iconStart={<MessageSquarePlus aria-hidden="true" />} />}>Tulis catatan</DialogTrigger>}
            judul="Tulis catatan tinjauan"
            deskripsi="Catatan tersimpan permanen dengan nama Anda dan peran aktif saat ini, serta dapat dibaca semua pengguna yang membuka portofolio ini."
            aksi={aksi}
            labelSimpan="Simpan catatan"
          >
            {({ galat, nilai }) => (
              <>
                <input type="hidden" name={namaPemilik} value={idPemilik} />
                <BidangTeksPanjang
                  name="isi"
                  label="Catatan tinjauan"
                  defaultValue={nilai("isi")}
                  galat={galat.isi}
                  rows={6}
                  maxLength={maksIsi}
                  placeholder="Misalnya: analisis CPMK-02 belum menjelaskan penyebab capaian rendah pada kelas paralel; mohon dilengkapi sebelum visitasi."
                  required
                />
              </>
            )}
          </DialogFormulir>
        )}
      </div>
      {catatan.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada catatan tinjauan.</p>
      ) : (
        <ol className="flex flex-col gap-3" aria-label="Catatan tinjauan, terbaru lebih dulu">
          {catatan.map((c) => (
            <li key={c.id} className="rounded-lg border border-border p-4">
              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-medium">{c.penulis}</span>
                {c.peran && <span className="text-muted-foreground">{c.peran}</span>}
                <time dateTime={c.waktuIso} className="text-xs text-muted-foreground">
                  {c.waktu}
                </time>
              </p>
              <p className="mt-2 text-sm whitespace-pre-line">{c.isi}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
