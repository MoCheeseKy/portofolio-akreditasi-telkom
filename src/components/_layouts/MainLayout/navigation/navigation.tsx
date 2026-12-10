"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, type LucideIcon } from "lucide-react";
import { cn } from "cn";

import type { JenisPeran } from "@/lib/constants/roles";
import { menuUntukPeran, rutenAktif } from "./menu";

interface NavigasiProps {
  peranAktif: JenisPeran | null;
  /** Rel sempit 48px: hanya ikon, judul kelompok diganti garis pemisah. */
  ciut?: boolean;
  /** Dipanggil setelah tautan dipilih, misalnya untuk menutup laci di layar kecil. */
  onPilih?: () => void;
}

/** Mengganti ikon menu menjadi indikator putar halus selama transisi tautan berlangsung. */
function IkonItemMenu({ ikon: Ikon, aktif }: { ikon: LucideIcon; aktif: boolean }) {
  const { pending } = useLinkStatus();
  if (pending) {
    return <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-primary" />;
  }
  return (
    <Ikon
      aria-hidden="true"
      className={cn("size-4 shrink-0", aktif ? "text-primary" : "text-sidebar-foreground group-hover:text-primary")}
    />
  );
}

/** Daftar menu bilah samping (pola App-SoC `SidebarNavigation`). */
export function Navigasi({ peranAktif, ciut = false, onPilih }: NavigasiProps) {
  const pathname = usePathname();
  const kelompok = menuUntukPeran(peranAktif);

  return (
    <nav aria-label="Navigasi utama" className="space-y-1">
      {kelompok.map((k, indeks) => (
        <div key={k.judul ?? `kelompok-${indeks}`}>
          {k.judul &&
            (ciut ? (
              <div aria-hidden="true" className="mx-2 my-2 h-px bg-sidebar-border" />
            ) : (
              <p className="type-subtitle-3-medium px-4 pt-3 pb-1 text-sidebar-foreground/70">{k.judul}</p>
            ))}
          {k.item.map((item) => {
            const aktif = rutenAktif(item.href, pathname);
            return (
              <div key={item.href} className="px-2 py-0.5">
                <Link
                  href={item.href}
                  title={item.judul}
                  aria-current={aktif ? "page" : undefined}
                  onClick={onPilih}
                  className={cn(
                    "group type-subtitle-3-regular flex w-full items-center gap-2 rounded-xl border border-transparent p-2 text-sidebar-foreground transition-colors",
                    "hover:border-primary/50 hover:bg-sidebar-accent hover:text-primary",
                    "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    // Rel 48px dengan sela 8px menyisakan kotak 32px: ikon 16px + garis 1px butuh padding 7px.
                    ciut && "justify-center p-[7px]",
                    aktif && "border-primary/50 bg-sidebar-accent text-primary",
                  )}
                >
                  <IkonItemMenu ikon={item.ikon} aktif={aktif} />
                  <span className={cn("truncate", ciut && "sr-only")}>{item.judul}</span>
                </Link>
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
