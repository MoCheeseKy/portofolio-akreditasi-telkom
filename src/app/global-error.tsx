"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center font-sans text-foreground">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold">Terjadi gangguan sistem</h1>
          <p className="text-sm text-neutral-600">Muat ulang halaman untuk memulihkan aplikasi.</p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#b6252a] px-4 text-sm font-medium text-white hover:bg-[#9e1a1e]"
          >
            Muat ulang
          </button>
        </div>
      </body>
    </html>
  );
}
