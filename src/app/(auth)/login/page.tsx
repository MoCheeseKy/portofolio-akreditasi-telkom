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
      <h1 className="font-heading text-3xl font-bold tracking-tight text-primary">Masuk</h1>
      <FormulirMasuk ke={typeof ke === "string" ? ke : undefined} />
    </div>
  );
}
