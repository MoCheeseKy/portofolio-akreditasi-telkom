"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { HasilAksi } from "@/lib/action-result";

export interface BantuanFormulir {
  galat: Record<string, string[]>;
  nilai: (nama: string, bawaan?: string | number | null) => string | undefined;
  /** Seperti `nilai`, untuk isian berganda dengan nama yang sama (misalnya kotak centang). */
  nilaiDaftar: (nama: string, bawaan: readonly string[]) => readonly string[];
}

export type AksiFormulir = (sebelumnya: HasilAksi<unknown> | null, formData: FormData) => Promise<HasilAksi<unknown>>;

interface DialogFormulirProps {
  /** Tombol pembuka dialog (elemen yang dirender Base UI `Dialog.Trigger`). */
  pemicu: ReactNode;
  judul: string;
  deskripsi?: string;
  aksi: AksiFormulir;
  labelSimpan?: string;
  /**
   * Isi formulir. `galat` berisi galat per field dari hasil terakhir; `nilai(nama, bawaan)` memberi
   * isian yang terakhir dikirim (setelah gagal) atau nilai bawaan, untuk `defaultValue`.
   */
  children: (bantuan: BantuanFormulir) => ReactNode;
}

/**
 * Formulir tambah/ubah di dalam dialog. Server Action dipanggil lewat `useActionState`; dialog
 * tertutup setelah berhasil, dan isinya diulang dari awal setiap kali dibuka.
 */
export function DialogFormulir({ pemicu, judul, deskripsi, aksi, labelSimpan = "Simpan", children }: DialogFormulirProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [putaran, setPutaran] = useState(0);

  return (
    <Dialog
      open={terbuka}
      onOpenChange={(buka) => {
        setTerbuka(buka);
        if (buka) setPutaran((n) => n + 1);
      }}
    >
      {pemicu}
      <DialogContent className="p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">{judul}</DialogTitle>
          {deskripsi && <DialogDescription>{deskripsi}</DialogDescription>}
        </DialogHeader>
        <IsiFormulir key={putaran} aksi={aksi} labelSimpan={labelSimpan} onBerhasil={() => setTerbuka(false)}>
          {children}
        </IsiFormulir>
      </DialogContent>
    </Dialog>
  );
}

function IsiFormulir({
  aksi,
  labelSimpan,
  onBerhasil,
  children,
}: Pick<DialogFormulirProps, "aksi" | "children"> & { labelSimpan: string; onBerhasil: () => void }) {
  // Isian yang dikirim ikut disimpan: React mengosongkan formulir setelah aksi, sehingga setelah
  // gagal bidang dipasang ulang dengan isian terakhir agar pengguna tidak mengetik ulang.
  const [keadaan, kirim, sedangMenyimpan] = useActionState(
    async (sebelumnya: KeadaanFormulir | null, formData: FormData): Promise<KeadaanFormulir> => ({
      hasil: await aksi(sebelumnya?.hasil ?? null, formData),
      isian: isianTeks(formData),
      daftar: isianDaftar(formData),
      ke: (sebelumnya?.ke ?? 0) + 1,
    }),
    null,
  );
  const hasil = keadaan?.hasil ?? null;

  useEffect(() => {
    if (hasil?.ok) onBerhasil();
  }, [hasil, onBerhasil]);

  const bantuan: BantuanFormulir = {
    galat: hasil && !hasil.ok ? (hasil.rincian ?? {}) : {},
    nilai: (nama, bawaan) => keadaan?.isian[nama] ?? (bawaan === null || bawaan === undefined ? undefined : String(bawaan)),
    // Setelah dikirim, kotak yang tidak dicentang tidak ikut terkirim sehingga daftarnya kosong.
    nilaiDaftar: (nama, bawaan) => (keadaan ? (keadaan.daftar[nama] ?? []) : bawaan),
  };

  return (
    <form action={kirim} className="mt-1 flex flex-col gap-5" noValidate>
      {hasil && !hasil.ok && (
        <Alert variant="destructive">
          <AlertDescription>{hasil.pesan}</AlertDescription>
        </Alert>
      )}
      <div key={keadaan?.ke ?? 0} className="flex max-h-[62vh] flex-col gap-4 overflow-y-auto px-0.5 py-0.5">
        {children(bantuan)}
      </div>
      <DialogFooter className="border-t border-border pt-4">
        <DialogClose render={<Button type="button" variant="outline" />}>Batal</DialogClose>
        <Button type="submit" isLoading={sedangMenyimpan}>
          {labelSimpan}
        </Button>
      </DialogFooter>
    </form>
  );
}

interface KeadaanFormulir {
  hasil: HasilAksi<unknown>;
  isian: Record<string, string>;
  daftar: Record<string, string[]>;
  /** Penghitung pengiriman, dipakai sebagai `key` untuk memasang ulang bidang. */
  ke: number;
}

function isianTeks(formData: FormData): Record<string, string> {
  const isian: Record<string, string> = {};
  for (const [nama, nilai] of formData.entries()) if (typeof nilai === "string") isian[nama] = nilai;
  return isian;
}

function isianDaftar(formData: FormData): Record<string, string[]> {
  const daftar: Record<string, string[]> = {};
  for (const [nama, nilai] of formData.entries()) if (typeof nilai === "string") (daftar[nama] ??= []).push(nilai);
  return daftar;
}
