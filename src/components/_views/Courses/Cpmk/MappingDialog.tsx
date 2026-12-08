"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2 } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { StatusKeterkaitan } from "@/generated/prisma/enums";
import { usulkanKeterkaitan } from "@/app/(main)/courses/[id]/cpmk/actions";

export interface OpsiCpl {
  id: number;
  kode: string;
  rumusan: string;
  aktif: boolean;
}

export interface KeterkaitanCpmk {
  cplId: number;
  cpl: string;
  status: StatusKeterkaitan;
  /** Teks desimal dari kolom numeric, misalnya `"100"` atau `"50.5"`. */
  porsi: string;
  catatan: string | null;
}

export const LENCANA_STATUS: Record<StatusKeterkaitan, { label: string; varian: "success" | "warning" | "destructive" }> = {
  DIUSULKAN: { label: "Diusulkan", varian: "warning" },
  DISETUJUI: { label: "Disetujui", varian: "success" },
  DITOLAK: { label: "Ditolak", varian: "destructive" },
};

/** Angka desimal dengan koma sebagai pemisah, sesuai penulisan bahasa Indonesia. */
export const angka = (teks: string) => teks.replace(".", ",");

interface DialogKeterkaitanProps {
  mataKuliahId: number;
  cpmk: { id: number; kode: string; keterkaitan: KeterkaitanCpmk[] };
  opsiCpl: OpsiCpl[];
}

/** Usulan keterkaitan satu CPMK dengan CPL beserta porsinya (KF-OBE-06, SRS AB-10). */
export function DialogKeterkaitan({ mataKuliahId, cpmk, opsiCpl }: DialogKeterkaitanProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [putaran, setPutaran] = useState(0);
  const labelPemicu = cpmk.keterkaitan.length === 0 ? "Usulkan" : "Ubah usulan";

  return (
    <Dialog
      open={terbuka}
      onOpenChange={(buka) => {
        setTerbuka(buka);
        if (buka) setPutaran((n) => n + 1);
      }}
    >
      <DialogTrigger
        render={<Button variant="outline" size="xs" iconStart={<Link2 aria-hidden="true" />} aria-label={`${labelPemicu} keterkaitan CPL untuk ${cpmk.kode}`} />}
      >
        {labelPemicu}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="type-subtitle-2-semibold">Keterkaitan CPL · {cpmk.kode}</DialogTitle>
          <DialogDescription>
            Pilih CPL yang didukung CPMK ini beserta porsinya (1–100%, bawaan 100%). Usulan baru dan porsi yang diubah perlu divalidasi
            Kaprodi; hanya keterkaitan yang disetujui yang dihitung ke capaian CPL.
          </DialogDescription>
        </DialogHeader>
        <IsiDialog key={putaran} mataKuliahId={mataKuliahId} cpmk={cpmk} opsiCpl={opsiCpl} onBerhasil={() => setTerbuka(false)} />
      </DialogContent>
    </Dialog>
  );
}

interface Pilihan {
  dipilih: boolean;
  porsi: string;
  usulkanUlang: boolean;
}

function IsiDialog({ mataKuliahId, cpmk, opsiCpl, onBerhasil }: DialogKeterkaitanProps & { onBerhasil: () => void }) {
  const router = useRouter();
  const lama = new Map(cpmk.keterkaitan.map((k) => [k.cplId, k]));
  // CPL aktif ditambah CPL nonaktif yang sudah terkait agar keterkaitannya tetap terlihat.
  const daftar = opsiCpl.filter((c) => c.aktif || lama.has(c.id));
  const [pilihan, setPilihan] = useState<Record<number, Pilihan>>(() =>
    Object.fromEntries(
      daftar.map((c) => {
        const k = lama.get(c.id);
        return [c.id, { dipilih: Boolean(k), porsi: k ? angka(k.porsi) : "100", usulkanUlang: false }];
      }),
    ),
  );
  const [galat, setGalat] = useState<{ pesan: string; perCpl: Record<number, string[]> } | null>(null);
  const [menyimpan, mulai] = useTransition();

  const ubah = (cplId: number, perubahan: Partial<Pilihan>) => setPilihan((p) => ({ ...p, [cplId]: { ...p[cplId]!, ...perubahan } }));

  function simpan() {
    setGalat(null);
    const dikirim = daftar.filter((c) => pilihan[c.id]!.dipilih).map((c) => ({ cplId: c.id, ...pilihan[c.id]! }));
    mulai(async () => {
      const hasil = await usulkanKeterkaitan({
        mataKuliahId,
        cpmkId: cpmk.id,
        keterkaitan: dikirim.map(({ cplId, porsi, usulkanUlang }) => ({ cplId, porsi, usulkanUlang })),
      });
      if (!hasil.ok) {
        // Galat per baris berkunci `keterkaitan.<indeks>.<bidang>`; dipetakan kembali ke CPL-nya.
        const perCpl: Record<number, string[]> = {};
        for (const [kunci, pesan] of Object.entries(hasil.rincian ?? {})) {
          const indeks = /^keterkaitan\.(\d+)\./.exec(kunci)?.[1];
          const cplId = indeks === undefined ? undefined : dikirim[Number(indeks)]?.cplId;
          if (cplId !== undefined) (perCpl[cplId] ??= []).push(...pesan);
        }
        setGalat({ pesan: hasil.pesan, perCpl });
        return;
      }
      router.refresh();
      onBerhasil();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {galat && (
        <Alert variant="destructive">
          <AlertDescription>{galat.pesan}</AlertDescription>
        </Alert>
      )}
      {daftar.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Kurikulum mata kuliah ini belum memiliki CPL aktif. Minta Kaprodi menambahkan CPL lebih dulu.
        </p>
      ) : (
        <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
          {daftar.map((c) => {
            const p = pilihan[c.id]!;
            const k = lama.get(c.id);
            const idDasar = `keterkaitan-${cpmk.id}-${c.id}`;
            const galatCpl = galat?.perCpl[c.id];
            const porsiBerubah = k !== undefined && p.porsi.trim() !== angka(k.porsi);
            return (
              <li key={c.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 has-[input[type=checkbox]:checked]:border-primary/60">
                <div className="flex items-start gap-3">
                  <input
                    id={`${idDasar}-pilih`}
                    type="checkbox"
                    className="mt-1 accent-primary"
                    checked={p.dipilih}
                    // Keterkaitan yang disetujui hanya dapat dicabut Kaprodi (keputusan pemilik produk, 6 Desember 2026).
                    disabled={k?.status === "DISETUJUI"}
                    aria-describedby={`${idDasar}-rumusan`}
                    onChange={(e) => ubah(c.id, { dipilih: e.target.checked })}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <label htmlFor={`${idDasar}-pilih`} className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="font-mono">{c.kode}</span>
                      {!c.aktif && <span className="text-xs font-normal text-muted-foreground">(nonaktif)</span>}
                      {k && <Badge variant={LENCANA_STATUS[k.status].varian}>{LENCANA_STATUS[k.status].label}</Badge>}
                    </label>
                    <p id={`${idDasar}-rumusan`} className="text-xs text-muted-foreground">
                      {c.rumusan}
                    </p>
                    {k?.status === "DITOLAK" && k.catatan && (
                      <p className="text-xs">
                        <span className="font-medium">Catatan Kaprodi:</span> {k.catatan}
                      </p>
                    )}
                  </div>
                  <div className="flex w-28 shrink-0 flex-col gap-1">
                    <label htmlFor={`${idDasar}-porsi`} className="text-xs text-muted-foreground">
                      Porsi<span className="sr-only"> {c.kode}</span> (%)
                    </label>
                    <Input
                      id={`${idDasar}-porsi`}
                      value={p.porsi}
                      inputMode="decimal"
                      maxLength={6}
                      disabled={!p.dipilih}
                      aria-invalid={galatCpl ? true : undefined}
                      aria-describedby={galatCpl ? `${idDasar}-galat` : undefined}
                      onChange={(e) => ubah(c.id, { porsi: e.target.value })}
                    />
                  </div>
                </div>
                {p.dipilih && k?.status === "DISETUJUI" && (
                  <p className="text-xs text-muted-foreground">
                    {porsiBerubah
                      ? "Porsi diubah: keterkaitan ini kembali berstatus Diusulkan dan tidak dihitung ke CPL sampai disetujui ulang Kaprodi."
                      : "Sudah disetujui Kaprodi. Keterkaitan ini hanya dapat dicabut Kaprodi."}
                  </p>
                )}
                {p.dipilih && k?.status === "DITOLAK" && !porsiBerubah && (
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      className="accent-primary"
                      checked={p.usulkanUlang}
                      onChange={(e) => ubah(c.id, { usulkanUlang: e.target.checked })}
                    />
                    Usulkan ulang tanpa mengubah porsi
                  </label>
                )}
                {k?.status === "DITOLAK" && !p.dipilih && <p className="text-xs text-muted-foreground">Usulan yang ditolak ini akan dihapus.</p>}
                {k?.status === "DIUSULKAN" && !p.dipilih && <p className="text-xs text-muted-foreground">Usulan ini akan ditarik.</p>}
                {galatCpl && <PesanGalatBidang id={`${idDasar}-galat`} galat={galatCpl} />}
              </li>
            );
          })}
        </ul>
      )}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" disabled={menyimpan} />}>Batal</DialogClose>
        <Button type="button" onClick={simpan} isLoading={menyimpan} disabled={daftar.length === 0}>
          Simpan usulan
        </Button>
      </DialogFooter>
    </div>
  );
}
