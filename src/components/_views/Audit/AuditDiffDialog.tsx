"use client";

import { useState } from "react";
import { FileDiff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BarisPerubahanAudit, RingkasanEntriAudit } from "./audit-filter.interface";

interface DialogRincianPerubahanProps {
  entri: RingkasanEntriAudit;
  rincian: readonly BarisPerubahanAudit[];
}

/**
 * Tombol ringkas di kolom Rincian log audit yang membuka dialog perbandingan sebelum → sesudah
 * agar baris tabel tetap ramping dan mudah dipindai.
 */
export function TombolRincianPerubahan({ entri, rincian }: DialogRincianPerubahanProps) {
  const [terbuka, setTerbuka] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setTerbuka(true)}
        className="h-7 gap-1.5 px-2 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
      >
        <FileDiff aria-hidden="true" className="size-3.5" />
        <span>
          Lihat {rincian.length} bidang{entri.adaSebelumDanSesudah ? " berubah" : ""}
        </span>
      </Button>

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-4 p-6 sm:max-w-2xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <Badge variant={entri.aksiVarian}>{entri.aksiLabel}</Badge>
              <DialogTitle className="font-heading text-base font-bold">
                {entri.objekLabel} <span className="font-mono text-sm font-normal text-muted-foreground">#{entri.idRekaman}</span>
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              {entri.waktu} WIB · {entri.pelaku}
              {entri.peran ? ` (${entri.peran})` : ""}
              {entri.alamatIp ? ` · IP ${entri.alamatIp}` : ""}
            </DialogDescription>
          </DialogHeader>

          {entri.alasan && (
            <div className="rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-foreground">Alasan: </span>
              <span className="text-muted-foreground">{entri.alasan}</span>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-xs">
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Bidang
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Sebelum
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Sesudah
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rincian.map((r) => {
                  const berubah = entri.adaSebelumDanSesudah && r.sebelum !== r.sesudah;
                  return (
                    <tr key={r.bidang} className="align-top">
                      <th scope="row" className="px-3.5 py-2.5 text-left font-mono font-medium whitespace-nowrap text-foreground">
                        {r.bidang}
                      </th>
                      <td
                        className={`px-3.5 py-2.5 break-all ${
                          berubah && r.sebelum !== "–" ? "bg-destructive/8 text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {r.sebelum}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 break-all ${
                          berubah && r.sesudah !== "–" ? "bg-success/10 font-medium text-foreground" : "text-foreground"
                        }`}
                      >
                        {r.sesudah}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
