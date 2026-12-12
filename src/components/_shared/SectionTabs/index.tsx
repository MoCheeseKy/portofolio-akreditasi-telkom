"use client";

import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ItemTabBagian {
  nilai: string;
  label: string;
  /** Lencana jumlah item opsional pada pemicu tab. */
  lencana?: number;
  isi: ReactNode;
}

/**
 * Pengelompokan tab untuk halaman dengan dua atau lebih daftar besar agar tidak menumpuk
 * memanjang ke bawah dalam satu guliran.
 */
export function TabBagian({ tab, awal }: { tab: readonly ItemTabBagian[]; awal?: string }) {
  const nilaiAwal = awal ?? tab[0]?.nilai ?? "";
  return (
    <Tabs defaultValue={nilaiAwal} className="gap-4">
      <TabsList className="w-fit max-w-full flex-wrap gap-1 rounded-xl bg-muted/80 p-1 group-data-horizontal/tabs:h-auto">
        {tab.map((t) => (
          <TabsTrigger
            key={t.nilai}
            value={t.nilai}
            className="h-8 flex-none gap-2 rounded-lg px-3.5 text-sm font-medium after:hidden data-active:bg-card data-active:text-foreground data-active:shadow-xs"
          >
            <span>{t.label}</span>
            {t.lencana !== undefined && t.lencana > 0 && (
              <Badge variant="secondary" className="h-5 min-w-5 rounded-full px-1.5 text-[11px] font-semibold tabular-nums">
                {t.lencana}
              </Badge>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tab.map((t) => (
        <TabsContent key={t.nilai} value={t.nilai} className="mt-0 flex flex-col gap-5">
          {t.isi}
        </TabsContent>
      ))}
    </Tabs>
  );
}
