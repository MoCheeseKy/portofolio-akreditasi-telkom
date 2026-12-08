import { CalendarDays } from "lucide-react";
import { cn } from "cn";

/** Periode akademik aktif di kaki bilah samping, di atas tombol Keluar. */
export function InfoPeriodeAktif({ label, ciut = false }: { label: string | null; ciut?: boolean }) {
  const teks = label ?? "Belum ada periode aktif";
  return (
    <div className="px-2 pb-1">
      <div
        title={ciut ? `Periode Akademik Aktif: ${teks}` : undefined}
        className={cn("flex items-center gap-2.5 rounded-lg bg-sidebar-accent px-2.5 py-2", ciut && "justify-center px-0")}
      >
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <div className={cn("flex min-w-0 flex-col leading-tight", ciut && "sr-only")}>
          <span className="text-[11px] text-muted-foreground">Periode Akademik Aktif</span>
          <span className="truncate text-xs font-semibold text-foreground">{teks}</span>
        </div>
      </div>
    </div>
  );
}
