"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";

import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { Button } from "@/components/ui/button";

export interface ItemRincianCpl {
  id: number;
  kode: string;
  rumusan: string;
  /** Ringkasan capaian siap tampil (mis. "74,4%") atau null bila belum diukur. */
  persenTeks: string | null;
  jumlahKontributor: number;
  belumTercapai: boolean;
  lencanaStatus: ReactNode;
  konten: ReactNode;
}

/**
 * Daftar rincian kontributor per CPL dalam bentuk panel lipat (akordeon) agar halaman Rekapitulasi
 * tetap ringkas dibaca. Secara bawaan CPL yang belum tercapai terbuka lebih dulu (atau CPL pertama
 * bila semua sudah tercapai); menavigasi tautan `#cpl-{id}` otomatis membuka panel tujuan.
 */
export function DaftarRincianCpl({ daftar }: { daftar: readonly ItemRincianCpl[] }) {
  const awalTerbuka = () => {
    const id = new Set<number>();
    const adaBelumTercapai = daftar.some((d) => d.belumTercapai);
    for (const [i, item] of daftar.entries()) {
      if (daftar.length <= 2 || (adaBelumTercapai ? item.belumTercapai : i === 0)) {
        id.add(item.id);
      }
    }
    return id;
  };

  const [terbuka, setTerbuka] = useState<Set<number>>(awalTerbuka);

  useEffect(() => {
    const bukaDariHash = () => {
      const cocok = /^#cpl-(\d+)$/.exec(window.location.hash);
      if (!cocok) return;
      const targetId = Number(cocok[1]);
      setTerbuka((lama) => {
        if (lama.has(targetId)) return lama;
        const baru = new Set(lama);
        baru.add(targetId);
        return baru;
      });
    };
    bukaDariHash();
    window.addEventListener("hashchange", bukaDariHash);
    return () => window.removeEventListener("hashchange", bukaDariHash);
  }, []);

  if (daftar.length === 0) return null;

  const semuaTerbuka = daftar.every((d) => terbuka.has(d.id));
  const toggleItem = (id: number) =>
    setTerbuka((lama) => {
      const baru = new Set(lama);
      if (baru.has(id)) baru.delete(id);
      else baru.add(id);
      return baru;
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className="type-subtitle-2-semibold text-foreground">Rincian kontributor per CPL ({daftar.length})</h2>
        {daftar.length > 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTerbuka(semuaTerbuka ? new Set() : new Set(daftar.map((d) => d.id)))}
          >
            {semuaTerbuka ? "Tutup semua rincian" : "Buka semua rincian"}
          </Button>
        )}
      </div>

      {daftar.map((item) => {
        const dibuka = terbuka.has(item.id);
        return (
          <section
            key={item.id}
            id={`cpl-${item.id}`}
            aria-labelledby={`judul-cpl-${item.id}`}
            className={cn("scroll-mt-24 transition-colors", KELAS_KARTU_BAGIAN)}
          >
            <button
              type="button"
              aria-expanded={dibuka}
              aria-controls={`isi-cpl-${item.id}`}
              onClick={() => toggleItem(item.id)}
              className="flex w-full items-start justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-lg"
            >
              <div className="flex max-w-3xl flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 id={`judul-cpl-${item.id}`} className="type-subtitle-2-semibold text-foreground">
                    {item.kode}
                  </h3>
                  {item.persenTeks && <span className="text-sm font-medium text-muted-foreground tabular-nums">{item.persenTeks}</span>}
                  {item.lencanaStatus}
                  <span className="text-xs text-muted-foreground">({item.jumlahKontributor} CPMK)</span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.rumusan}</p>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={cn("mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200", dibuka && "rotate-180")}
              />
            </button>
            {dibuka && (
              <div id={`isi-cpl-${item.id}`} className="mt-5 border-t border-border/70 pt-5">
                {item.konten}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
