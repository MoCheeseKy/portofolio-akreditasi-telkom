import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-neutral-100 bg-card p-8 shadow-card">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FileQuestion aria-hidden="true" className="size-6" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Halaman tidak ditemukan</h1>
        <p className="text-sm text-muted-foreground">
          Tautan yang Anda buka tidak tersedia atau telah dipindahkan.
        </p>
        <Link href="/home" className={buttonVariants({ variant: "default" })}>
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
