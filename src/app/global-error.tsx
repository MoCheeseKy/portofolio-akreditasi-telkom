"use client";

import { useEffect } from "react";

import { SKRIP_INISIALISASI_TEMA } from "@/components/_shared/Theme/theme.interface";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_INISIALISASI_TEMA }} />
      </head>
      <body className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center font-sans text-foreground">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 shadow-sm">
          <h1 className="font-heading text-xl font-bold">Terjadi gangguan sistem</h1>
          <p className="text-sm text-muted-foreground">Muat ulang halaman untuk memulihkan aplikasi.</p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
          >
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
