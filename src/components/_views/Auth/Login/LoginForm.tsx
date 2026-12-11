"use client";

import { useActionState, useState } from "react";
import { CircleAlert, User } from "lucide-react";

import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangKataSandi } from "@/components/_shared/FormFields/PasswordField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { masuk } from "@/app/(auth)/actions";

export function FormulirMasuk({ ke }: { ke?: string }) {
  const [hasil, aksi, sedangProses] = useActionState(masuk, null);
  // Formulir dikosongkan React setelah aksi; identitas disimpan agar tidak perlu diketik ulang.
  const [identitas, setIdentitas] = useState("");
  const rincian = hasil && !hasil.ok ? hasil.rincian : undefined;

  return (
    <form action={aksi} className="flex flex-col gap-5" noValidate>
      {ke && <input type="hidden" name="ke" value={ke} />}
      {hasil && !hasil.ok && hasil.kode !== "VALIDASI" && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{hasil.pesan}</AlertDescription>
        </Alert>
      )}
      <BidangIsian
        name="identitas"
        label="Kode Dosen"
        wajib
        ikonAwal={<User aria-hidden="true" />}
        type="text"
        placeholder="Masukan kode dosen"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus
        value={identitas}
        onChange={(e) => setIdentitas(e.target.value)}
        galat={rincian?.identitas}
      />
      <BidangKataSandi
        name="kataSandi"
        label="Kata Sandi"
        wajib
        placeholder="Masukan kata sandi"
        autoComplete="current-password"
        required
        galat={rincian?.kataSandi}
      />
      <Button type="submit" isLoading={sedangProses} className="mt-1 w-full">
        {sedangProses ? "Memproses…" : "Masuk"}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Lupa kata sandi? Hubungi Admin untuk mengatur ulang kata sandi akun Anda.
      </p>
    </form>
  );
}
