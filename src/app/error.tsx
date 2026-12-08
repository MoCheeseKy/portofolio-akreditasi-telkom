"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

export default function GlobalErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-neutral-100 bg-card p-8 shadow-card">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle aria-hidden="true" className="size-6" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Terjadi kesalahan</h1>
        <p className="text-sm text-muted-foreground">
          Permintaan tidak dapat diproses saat ini. Muat ulang halaman atau kembali ke beranda.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button onClick={reset}>Coba lagi</Button>
          <Link href="/home" className={buttonVariants({ variant: "outline" })}>
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
