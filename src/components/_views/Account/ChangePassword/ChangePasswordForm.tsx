"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";

import { BidangKataSandi } from "@/components/_shared/FormFields/PasswordField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ubahKataSandi } from "@/app/(main)/account/actions";

export function FormulirUbahKataSandi() {
  const [hasil, aksi, sedangProses] = useActionState(ubahKataSandi, null);
  const rincian = hasil && !hasil.ok ? hasil.rincian : undefined;

  return (
    <form action={aksi} className="flex w-full max-w-md flex-col gap-5" noValidate>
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
      <BidangKataSandi
        name="kataSandiLama"
        label="Kata Sandi Saat Ini"
        wajib
        placeholder="Kata sandi saat ini"
        autoComplete="current-password"
        required
        galat={rincian?.kataSandiLama}
      />
      <BidangKataSandi
        name="kataSandiBaru"
        label="Kata Sandi Baru"
        wajib
        placeholder="Kata sandi baru"
        autoComplete="new-password"
        required
        keterangan="Minimal 8 karakter, berisi huruf dan angka."
        galat={rincian?.kataSandiBaru}
      />
      <BidangKataSandi
        name="ulangiKataSandi"
        label="Ulangi Kata Sandi Baru"
        wajib
        placeholder="Ulangi kata sandi baru"
        autoComplete="new-password"
        required
        galat={rincian?.ulangiKataSandi}
      />
      <Button type="submit" isLoading={sedangProses} className="mt-1 w-full">
        {sedangProses ? "Menyimpan…" : "Simpan Kata Sandi"}
      </Button>
    </form>
  );
}
