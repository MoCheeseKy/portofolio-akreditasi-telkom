"use client";

import { Pencil, Plus, type LucideIcon } from "lucide-react";

import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";

/** Pemicu dialog tambah data di bilah alat tabel. */
export function TombolTambah({ label }: { label: string }) {
  return <DialogTrigger render={<Button iconStart={<Plus aria-hidden="true" />} />}>{label}</DialogTrigger>;
}

/** Pemicu dialog ubah pada satu baris. */
export function TombolUbah({ label }: { label: string }) {
  return (
    <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} title={label} />}>
      <Pencil aria-hidden="true" />
    </DialogTrigger>
  );
}

/** Pemicu dialog formulir lain pada satu baris, berupa ikon dengan label untuk pembaca layar dan tooltip. */
export function TombolAksi({ label, ikon: Ikon }: { label: string; ikon: LucideIcon }) {
  return (
    <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label} title={label} />}>
      <Ikon aria-hidden="true" />
    </DialogTrigger>
  );
}

/** Pemicu dialog konfirmasi pada satu baris, berupa ikon dengan label untuk pembaca layar dan tooltip. */
export function TombolKonfirmasi({ label, ikon: Ikon, berbahaya = false }: { label: string; ikon: LucideIcon; berbahaya?: boolean }) {
  return (
    <AlertDialogTrigger
      render={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          title={label}
          className={berbahaya ? "text-destructive hover:bg-destructive/10 hover:text-destructive" : undefined}
        />
      }
    >
      <Ikon aria-hidden="true" />
    </AlertDialogTrigger>
  );
}
