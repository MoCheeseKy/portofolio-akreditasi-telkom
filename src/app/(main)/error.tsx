"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

export default function MainErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-neutral-100 bg-card p-8 shadow-card">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle aria-hidden="true" className="size-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Gagal memuat halaman</h2>
        <p className="text-sm text-muted-foreground">
          Terjadi kendala saat mengambil data. Coba muat ulang halaman atau kembali ke beranda.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button onClick={reset}>Coba lagi</Button>
          <Link href="/home" className={buttonVariants({ variant: "outline" })}>
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
