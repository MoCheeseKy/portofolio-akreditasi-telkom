"use client";

import { useState, type ReactNode } from "react";
import { Info } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ItemTabDasbor {
  nilai: string;
  label: string;
  /** Lencana angka opsional (mis. jumlah portofolio tertahan / CQI belum selesai). */
  lencana?: number;
  isi: ReactNode;
}

/**
 * Kontainer tab sisi klien untuk mengelompokkan panel-panel Beranda agar halaman tetap lega
 * tanpa mengorbankan keteraksesan informasi atau memindahkan logika data ke klien.
 */
export function TabDasbor({ tab, awal }: { tab: readonly ItemTabDasbor[]; awal?: string }) {
  const nilaiAwal = awal ?? tab[0]?.nilai ?? "";
  return (
    <Tabs defaultValue={nilaiAwal} className="gap-4">
      <div className="overflow-x-auto pb-0.5">
        <TabsList className="h-10 gap-1 rounded-xl bg-muted/80 p-1">
          {tab.map((t) => (
            <TabsTrigger
              key={t.nilai}
              value={t.nilai}
              className="h-8 gap-2 rounded-lg px-3.5 text-sm font-medium data-active:bg-card data-active:text-foreground data-active:shadow-xs"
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
      </div>
      {tab.map((t) => (
        <TabsContent key={t.nilai} value={t.nilai} className="mt-0 flex flex-col gap-5">
          {t.isi}
        </TabsContent>
      ))}
    </Tabs>
  );
}

interface ItemKeteranganTahapan {
  label: string;
  keterangan: string;
}

/**
 * Tombol info ringkas yang membuka dialog definisi tahapan hambatan portofolio
 * agar tabel utama tidak penuh oleh daftar catatan panjang di bawahnya.
 */
export function TombolKeteranganTahapan({
  judul,
  deskripsi,
  daftar,
}: {
  judul: string;
  deskripsi?: string;
  daftar: readonly ItemKeteranganTahapan[];
}) {
  const [terbuka, setTerbuka] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setTerbuka(true)}
        className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <Info aria-hidden="true" className="size-3.5" />
        Keterangan tahapan
      </Button>

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="p-6 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-bold">{judul}</DialogTitle>
            {deskripsi && <DialogDescription className="text-xs leading-relaxed">{deskripsi}</DialogDescription>}
          </DialogHeader>
          <dl className="mt-1 divide-y divide-border text-sm">
            {daftar.map((item) => (
              <div key={item.label} className="py-2.5 first:pt-0 last:pb-0">
                <dt className="font-medium text-foreground">{item.label}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.keterangan}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}
