"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Undo2 } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { kembalikanKelas, verifikasiKelas } from "@/app/(main)/course-portfolios/[id]/actions";

interface KeputusanKelasProps {
  kelasId: number;
  kodeKelas: string;
  /** Peserta aktif tanpa nilai lengkap; verifikasi dinonaktifkan dan alasannya ditampilkan (SRS 9.1). */
  belumLengkap: string | null;
  ukuran?: "sm" | "default";
}

type Dialog = "verifikasi" | "kembalikan" | null;

/** UI-11, KF-PMK-18: Koordinator memverifikasi atau mengembalikan nilai kelas berstatus Diajukan. */
export function KeputusanKelas({ kelasId, kodeKelas, belumLengkap, ukuran = "sm" }: KeputusanKelasProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<{ pesan: string; catatan?: string[] } | null>(null);
  const [menyimpan, mulai] = useTransition();
  // Setelah berhasil, tombol tetap sibuk sampai halaman memuat status baru (komponen lalu dilepas).
  const [menunggu, setMenunggu] = useState(false);

  function buka(jenis: Dialog) {
    setGalat(null);
    setCatatan("");
    setDialog(jenis);
  }

  function kirim() {
    setGalat(null);
    mulai(async () => {
      const hasil = dialog === "verifikasi" ? await verifikasiKelas({ kelasId }) : await kembalikanKelas({ kelasId, catatan });
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, catatan: hasil.rincian?.catatan });
        return;
      }
      setMenunggu(true);
      setDialog(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          size={ukuran}
          iconStart={<CheckCheck aria-hidden="true" />}
          aria-label={`Verifikasi nilai kelas ${kodeKelas}`}
          aria-describedby={belumLengkap ? `belum-lengkap-${kelasId}` : undefined}
          disabled={belumLengkap !== null || menunggu}
          isLoading={menunggu}
          onClick={() => buka("verifikasi")}
        >
          Verifikasi
        </Button>
        <Button
          size={ukuran}
          variant="outline"
          iconStart={<Undo2 aria-hidden="true" />}
          aria-label={`Kembalikan nilai kelas ${kodeKelas}`}
          disabled={menunggu}
          onClick={() => buka("kembalikan")}
        >
          Kembalikan
        </Button>
      </div>
      {belumLengkap && (
        <p id={`belum-lengkap-${kelasId}`} className="max-w-sm text-xs whitespace-normal text-destructive">
          Belum dapat diverifikasi: {belumLengkap} Kembalikan kelas agar nilainya dilengkapi.
        </p>
      )}

      <Dialog open={dialog !== null} onOpenChange={(terbuka) => !terbuka && !menyimpan && setDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="type-subtitle-2-semibold">
              {dialog === "verifikasi" ? "Verifikasi" : "Kembalikan"} nilai kelas {kodeKelas}
            </DialogTitle>
            <DialogDescription>
              {dialog === "verifikasi"
                ? "Nilai kelas yang diverifikasi tidak dapat diubah lagi. Portofolio dapat dikunci setelah semua kelas diverifikasi."
                : "Nilai kelas dikembalikan ke dosen pengampu agar diperbaiki, lalu diajukan ulang. Tuliskan apa yang perlu diperbaiki."}
            </DialogDescription>
          </DialogHeader>
          {galat && (
            <Alert variant="destructive">
              <AlertDescription>{galat.pesan}</AlertDescription>
            </Alert>
          )}
          {dialog === "kembalikan" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`catatan-kembali-${kelasId}`}>Catatan untuk dosen pengampu</Label>
              <Textarea
                id={`catatan-kembali-${kelasId}`}
                value={catatan}
                rows={4}
                maxLength={1000}
                aria-invalid={galat?.catatan ? true : undefined}
                aria-describedby={galat?.catatan ? `catatan-kembali-${kelasId}-galat` : undefined}
                onChange={(e) => setCatatan(e.target.value)}
              />
              {galat?.catatan && <PesanGalatBidang id={`catatan-kembali-${kelasId}-galat`} galat={galat.catatan} />}
            </div>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={menyimpan} />}>Batal</DialogClose>
            <Button type="button" variant={dialog === "verifikasi" ? "default" : "destructive"} onClick={kirim} isLoading={menyimpan}>
              {dialog === "verifikasi" ? "Verifikasi nilai" : "Kembalikan ke dosen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
