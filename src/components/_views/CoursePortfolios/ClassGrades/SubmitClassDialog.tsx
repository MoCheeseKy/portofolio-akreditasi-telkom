"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ajukanKelas } from "@/app/(main)/course-portfolios/[id]/classes/[classId]/grades/actions";
import { usePerubahanNilai } from "./UnsavedChangesContext";

interface AjukanKelasProps {
  kelasId: number;
  kodeKelas: string;
  /** Syarat pengajuan yang belum terpenuhi menurut data tersimpan (SRS 8, 9.1). */
  syarat: string[];
  ulang: boolean;
}

/** UI-10, KF-PMK-17: dosen pengampu mengajukan nilai kelas kepada Koordinator Mata Kuliah. */
export function AjukanKelas({ kelasId, kodeKelas, syarat, ulang }: AjukanKelasProps) {
  const router = useRouter();
  const { ada: adaPerubahan } = usePerubahanNilai();
  const [terbuka, setTerbuka] = useState(false);
  const [galat, setGalat] = useState<{ pesan: string; syarat: string[] } | null>(null);
  const [menyimpan, mulai] = useTransition();
  const [menunggu, setMenunggu] = useState(false);

  const belum = [...syarat];
  if (adaPerubahan) belum.unshift("Masih ada perubahan nilai yang belum disimpan. Simpan atau batalkan perubahan lebih dulu.");

  function kirim() {
    setGalat(null);
    mulai(async () => {
      const hasil = await ajukanKelas({ kelasId });
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, syarat: hasil.rincian?.syarat ?? [] });
        return;
      }
      setMenunggu(true);
      setTerbuka(false);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="judul-ajukan" className={`flex flex-col gap-4 ${KELAS_KARTU_BAGIAN}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 id="judul-ajukan" className="type-subtitle-2-semibold">
            {ulang ? "Ajukan ulang nilai kelas" : "Ajukan nilai kelas"}
          </h2>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
            Setelah diajukan, nilai diperiksa Koordinator Mata Kuliah dan tidak dapat diubah kecuali dikembalikan.
          </p>
        </div>
        <Button
          type="button"
          className="shrink-0"
          iconStart={<Send aria-hidden="true" />}
          disabled={belum.length > 0 || menunggu}
          isLoading={menunggu}
          aria-describedby={belum.length > 0 ? "syarat-ajukan" : undefined}
          onClick={() => {
            setGalat(null);
            setTerbuka(true);
          }}
        >
          {ulang ? "Ajukan ulang" : "Ajukan nilai"}
        </Button>
      </div>
      {belum.length > 0 && (
        <div id="syarat-ajukan" className="rounded-xl border border-dashed border-border p-4 text-sm">
          <p className="font-medium">Syarat yang belum terpenuhi:</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {belum.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      <Dialog open={terbuka} onOpenChange={(buka) => !buka && !menyimpan && setTerbuka(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="type-subtitle-2-semibold">Ajukan nilai kelas {kodeKelas}</DialogTitle>
            <DialogDescription>
              Nilai akan dikirim ke Koordinator Mata Kuliah untuk diverifikasi. Selama berstatus Diajukan, nilai tidak dapat diubah, dan rencana
              penilaian mata kuliah ini ikut terkunci.
            </DialogDescription>
          </DialogHeader>
          {galat && (
            <Alert variant="destructive">
              <AlertDescription>
                {galat.pesan}
                {galat.syarat.length > 0 && (
                  <ul className="mt-2 list-disc pl-5">
                    {galat.syarat.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={menyimpan} />}>Batal</DialogClose>
            <Button type="button" onClick={kirim} isLoading={menyimpan}>
              Ajukan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
