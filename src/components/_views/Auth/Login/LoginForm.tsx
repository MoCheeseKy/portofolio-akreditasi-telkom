"use client";

import { useActionState, useState } from "react";
import { CircleAlert } from "lucide-react";

import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { masuk } from "@/app/(auth)/actions";

export function FormulirMasuk({ ke }: { ke?: string }) {
  const [hasil, aksi, sedangProses] = useActionState(masuk, null);
  // Formulir dikosongkan React setelah aksi; identitas disimpan agar tidak perlu diketik ulang.
  const [identitas, setIdentitas] = useState("");
  const rincian = hasil && !hasil.ok ? hasil.rincian : undefined;

  return (
    <form action={aksi} className="flex flex-col gap-4" noValidate>
      {ke && <input type="hidden" name="ke" value={ke} />}
      {hasil && !hasil.ok && hasil.kode !== "VALIDASI" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{hasil.pesan}</AlertDescription>
        </Alert>
      )}
      <BidangIsian
        name="identitas"
        label="Kode"
        type="text"
        placeholder="Misalnya JTI"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus
        value={identitas}
        onChange={(e) => setIdentitas(e.target.value)}
        galat={rincian?.identitas}
      />
      <BidangIsian name="kataSandi" label="Kata sandi" type="password" autoComplete="current-password" required galat={rincian?.kataSandi} />
      <p className="-mt-1 text-sm text-muted-foreground">Lupa kata sandi? Hubungi Admin untuk mengatur ulang kata sandi Anda.</p>
      <Button type="submit" isLoading={sedangProses} className="w-full">
        {sedangProses ? "Memproses…" : "Masuk"}
      </Button>
    </form>
  );
}
