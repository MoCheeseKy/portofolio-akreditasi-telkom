import { ShieldAlert } from "lucide-react";

/**
 * Isi halaman saat peran aktif tidak berhak (SDD 9.2). Dipakai bersama `cekPeran`:
 *
 * ```tsx
 * const akses = await cekPeran(["ADMIN"]);
 * if (!akses.ok) return <Halaman judul="…"><AksesDitolak pesan={akses.pesan} /></Halaman>;
 * ```
 */
export function AksesDitolak({ judul = "Akses ditolak", pesan }: { judul?: string; pesan: string }) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/5">
        <ShieldAlert aria-hidden="true" className="size-6 text-primary" />
      </div>
      <h2 className="type-subtitle-2-semibold text-foreground">{judul}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{pesan}</p>
    </div>
  );
}
