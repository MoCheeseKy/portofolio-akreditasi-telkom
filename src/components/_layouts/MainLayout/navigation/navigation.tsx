"use client";

import { useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Loader2, type LucideIcon } from "lucide-react";
import { cn } from "cn";

import type { JenisPeran } from "@/lib/constants/roles";
import { menuUntukPeran, rutenAktif, type ItemMenu } from "./menu";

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

/** Indikator pemuatan halus pada tautan submenu yang baru diklik. */
function IndikatorSubmenu() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 aria-hidden="true" className="ml-auto size-3.5 shrink-0 animate-spin text-primary" />;
}

/** Item menu dengan daftar submenu yang dapat dibentangkan (*accordion*) di bilah samping. */
function ItemMenuBertingkat({
  item,
  pathname,
  ciut,
  onPilih,
}: {
  item: ItemMenu;
  pathname: string;
  ciut: boolean;
  onPilih?: () => void;
}) {
  const aktif = rutenAktif(item.href, pathname);
  const [terbukaManual, setTerbukaManual] = useState<boolean | null>(null);
  const terbuka = terbukaManual ?? aktif;

  if (ciut) {
    return (
      <div className="px-2 py-0.5">
        <Link
          href={item.href}
          title={item.judul}
          aria-current={aktif ? "page" : undefined}
          onClick={onPilih}
          className={cn(
            "group type-subtitle-3-regular flex w-full items-center justify-center rounded-xl border border-transparent p-[7px] text-sidebar-foreground transition-colors",
            "hover:border-primary/50 hover:bg-sidebar-accent hover:text-primary",
            "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            aktif && "border-primary/50 bg-sidebar-accent text-primary",
          )}
        >
          <IkonItemMenu ikon={item.ikon} aktif={aktif} />
          <span className="sr-only">{item.judul}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="px-2 py-0.5">
      <button
        type="button"
        aria-expanded={terbuka}
        onClick={() => setTerbukaManual(!terbuka)}
        className={cn(
          "group type-subtitle-3-regular flex w-full items-center gap-2 rounded-xl border border-transparent p-2 text-left text-sidebar-foreground transition-colors",
          "hover:border-primary/50 hover:bg-sidebar-accent hover:text-primary",
          "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          aktif && "border-primary/40 bg-sidebar-accent/70 font-medium text-primary",
        )}
      >
        <item.ikon
          aria-hidden="true"
          className={cn("size-4 shrink-0", aktif ? "text-primary" : "text-sidebar-foreground group-hover:text-primary")}
        />
        <span className="min-w-0 flex-1 truncate">{item.judul}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 text-sidebar-foreground/60 transition-transform duration-200 group-hover:text-primary",
            terbuka && "rotate-180",
          )}
        />
      </button>

      {terbuka && item.anak && (
        <div className="mt-1 ml-4 space-y-2 border-l border-sidebar-border/80 pl-2.5">
          {item.anak.map((grup) => (
            <div key={grup.judul} className="space-y-0.5">
              <p className="px-2 pt-1 pb-0.5 text-[11px] font-medium text-sidebar-foreground/55">{grup.judul}</p>
              {grup.item.map((sub) => {
                const subAktif = rutenAktif(sub.href, pathname);
                return (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    aria-current={subAktif ? "page" : undefined}
                    onClick={onPilih}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-sidebar-foreground/85 transition-colors",
                      "hover:bg-sidebar-accent hover:text-primary",
                      "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                      subAktif && "bg-sidebar-accent font-medium text-primary",
                    )}
                  >
                    <span className="truncate">{sub.judul}</span>
                    <IndikatorSubmenu />
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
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
            if (item.anak && item.anak.length > 0) {
              return <ItemMenuBertingkat key={item.href} item={item} pathname={pathname} ciut={ciut} onPilih={onPilih} />;
            }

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
