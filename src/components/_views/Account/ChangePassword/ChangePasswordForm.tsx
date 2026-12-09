"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ubahKataSandi } from "@/app/(main)/account/actions";

export function FormulirUbahKataSandi() {
  const [hasil, aksi, sedangProses] = useActionState(ubahKataSandi, null);
  const rincian = hasil && !hasil.ok ? hasil.rincian : undefined;

  return (
    <form action={aksi} className="flex max-w-md flex-col gap-4" noValidate>
      {hasil?.ok && (
        <Alert>
          <CircleCheck aria-hidden="true" className="text-success" />
          <AlertDescription>Kata sandi berhasil diubah. Sesi di perangkat lain telah diakhiri.</AlertDescription>
        </Alert>
      )}
      {hasil && !hasil.ok && hasil.kode !== "VALIDASI" && hasil.kode !== "KATA_SANDI_SALAH" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{hasil.pesan}</AlertDescription>
        </Alert>
      )}
      <BidangIsian
        name="kataSandiLama"
        label="Kata sandi saat ini"
        type="password"
        autoComplete="current-password"
        required
        galat={rincian?.kataSandiLama}
      />
      <BidangIsian
        name="kataSandiBaru"
        label="Kata sandi baru"
        type="password"
        autoComplete="new-password"
        required
        keterangan="Minimal 8 karakter, berisi huruf dan angka."
        galat={rincian?.kataSandiBaru}
      />
      <BidangIsian
        name="ulangiKataSandi"
        label="Ulangi kata sandi baru"
        type="password"
        autoComplete="new-password"
        required
        galat={rincian?.ulangiKataSandi}
      />
      <Button type="submit" isLoading={sedangProses} className="self-start">
        {sedangProses ? "Menyimpan…" : "Simpan kata sandi"}
      </Button>
    </form>
  );
}
