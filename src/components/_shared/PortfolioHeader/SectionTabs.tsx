"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "cn";

export interface ItemBagianPortofolio {
  kunci: string;
  judul: string;
}

function IndikatorMemuatTab() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-primary" />;
}

/**
 * Navigasi tab bagian rincian portofolio (`?bagian=...`) dengan indikator pemuatan halus
 * dan pengguliran otomatis agar tab aktif selalu terlihat di layar sempit.
 */
export function NavigasiBagianPortofolio({
  dasarHref,
  bagian,
  aktif,
}: {
  dasarHref: string;
  bagian: readonly ItemBagianPortofolio[];
  aktif: string;
}) {
  const tabAktifRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    tabAktifRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [aktif]);

  return (
    <nav aria-label="Bagian portofolio" className="-mx-1 overflow-x-auto overflow-y-hidden border-t border-border/70 px-1 pt-1">
      <ul className="flex min-w-max gap-1">
        {bagian.map((b) => {
          const dipilih = b.kunci === aktif;
          return (
            <li key={b.kunci}>
              <Link
                ref={dipilih ? tabAktifRef : undefined}
                href={`${dasarHref}?bagian=${b.kunci}`}
                aria-current={dipilih ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                  dipilih
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                <IndikatorMemuatTab />
                {b.judul}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
