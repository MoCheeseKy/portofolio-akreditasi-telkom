import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ambilSesi } from "@/server/security/access/session";
import { FormulirMasuk } from "@/components/_views/Auth/Login/LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default async function HalamanMasuk({ searchParams }: PageProps<"/login">) {
  if (await ambilSesi()) redirect("/home");

  const { ke } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="type-heading-5 text-foreground">Masuk</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gunakan kode dosen dan kata sandi akun Anda.</p>
      </div>
      <FormulirMasuk ke={typeof ke === "string" ? ke : undefined} />
    </div>
  );
}
