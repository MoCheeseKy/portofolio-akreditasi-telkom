import { CalendarDays } from "lucide-react";
import { cn } from "cn";

/** Periode akademik aktif di blok konteks bilah samping (tepat di bawah pengalih peran). */
export function InfoPeriodeAktif({ label, ciut = false }: { label: string | null; ciut?: boolean }) {
  const teks = label ?? "Belum ada periode aktif";

  if (ciut) {
    return (
      <div className="flex justify-center px-2">
        <div
          title={`Periode Akademik Aktif: ${teks}`}
          className="flex size-8 items-center justify-center rounded-lg bg-sidebar-accent/70 text-primary"
        >
          <CalendarDays aria-hidden="true" className="size-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-3">
      <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent/70 px-2.5 py-1.5">
        <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
        <div className="flex min-w-0 items-baseline justify-between gap-2 flex-1">
          <span className="shrink-0 text-[11px] text-muted-foreground">Periode aktif</span>
          <span className={cn("truncate text-xs font-semibold text-foreground")}>{teks}</span>
        </div>
      </div>
    </div>
  );
}
