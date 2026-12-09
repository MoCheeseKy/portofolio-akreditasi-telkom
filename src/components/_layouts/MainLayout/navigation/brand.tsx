import Image from "next/image";
import { cn } from "cn";

export const NAMA_APLIKASI = "Portofolio Capaian";
export const SUBJUDUL_APLIKASI = "Telkom University";

/** Logo dan nama aplikasi untuk kepala bilah samping dan bilah atas layar kecil. */
export function Merek({ ringkas = false, className }: { ringkas?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <Image src="/images/telkom-logo.png" alt="Logo Telkom University" width={32} height={32} priority className="size-8 shrink-0 object-contain" />
      {!ringkas && (
        <div className="min-w-0">
          <p className="type-body-1-semibold truncate text-sidebar-foreground" title={NAMA_APLIKASI}>
            {NAMA_APLIKASI}
          </p>
          <p className="type-caption-regular truncate text-sidebar-foreground">{SUBJUDUL_APLIKASI}</p>
        </div>
      )}
    </div>
  );
}
