"use client";

import { useState, useTransition, type ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { HasilAksi } from "@/lib/action-result";

interface KonfirmasiAksiProps {
  /** Tombol pembuka (elemen `AlertDialogTrigger`). */
  pemicu: ReactNode;
  judul: string;
  deskripsi: ReactNode;
  labelKonfirmasi: string;
  varian?: "default" | "destructive";
  aksi: () => Promise<HasilAksi<unknown>>;
}

/** Dialog konfirmasi untuk aksi satu klik seperti menonaktifkan atau menutup periode. */
export function KonfirmasiAksi({ pemicu, judul, deskripsi, labelKonfirmasi, varian = "default", aksi }: KonfirmasiAksiProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangProses, mulai] = useTransition();

  return (
    <AlertDialog
      open={terbuka}
      onOpenChange={(buka) => {
        setTerbuka(buka);
        if (buka) setGalat(null);
      }}
    >
      {pemicu}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{judul}</AlertDialogTitle>
          <AlertDialogDescription>{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        {galat && (
          <Alert variant="destructive">
            <AlertDescription>{galat}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sedangProses}>Batal</AlertDialogCancel>
          <Button
            variant={varian}
            isLoading={sedangProses}
            onClick={() =>
              mulai(async () => {
                const hasil = await aksi();
                if (hasil.ok) setTerbuka(false);
                else setGalat(hasil.pesan);
              })
            }
          >
            {labelKonfirmasi}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
