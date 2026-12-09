"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

import { PesanGalatBidang } from "@/components/_shared/FormError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { HasilAksi } from "@/lib/action-result";

export interface SuntingTeksProps {
  label: string;
  /** Teks tersimpan saat halaman dibuka. */
  nilaiAwal: string | null;
  maks: number;
  petunjuk?: string;
  /** Menyimpan teks baru; `sebelum` adalah teks tersimpan terakhir yang dilihat pengguna (pembanding KONFLIK). */
  simpan: (teks: string, sebelum: string | null) => Promise<HasilAksi<{ berubah: boolean }>>;
  /** Kunci `rincian` galat validasi untuk bidang ini. */
  kunciGalat: string;
  /**
   * Teks usulan Sistem, misalnya kalimat bangkitan. Mengisi penyunting bila belum ada teks tersimpan (belum
   * disimpan sampai pengguna memilih Simpan) dan dapat dipakai ulang lewat tombol `labelUsulan`.
   */
  usulan?: string;
  labelUsulan?: string;
}

/** Penyunting satu isian teks panjang yang disimpan sendiri, dengan pemeriksaan KONFLIK. */
export function SuntingTeks({
  label,
  nilaiAwal,
  maks,
  petunjuk,
  simpan: aksiSimpan,
  kunciGalat,
  usulan,
  labelUsulan = "Pakai teks usulan",
}: SuntingTeksProps) {
  const router = useRouter();
  const idBidang = useId();
  // Teks tersimpan terakhir yang dilihat pengguna, dikirim sebagai pembanding KONFLIK.
  const [tersimpan, setTersimpan] = useState(nilaiAwal ?? "");
  const [teks, setTeks] = useState(nilaiAwal || usulan || "");
  const [galat, setGalat] = useState<{ pesan: string; bidang?: string[] } | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [menyimpan, mulai] = useTransition();
  const berubah = teks.trim() !== tersimpan.trim();

  function simpan() {
    setGalat(null);
    setPesan(null);
    mulai(async () => {
      const hasil = await aksiSimpan(teks, tersimpan || null);
      if (!hasil.ok) {
        setGalat({ pesan: hasil.pesan, bidang: hasil.rincian?.[kunciGalat] });
        return;
      }
      const baru = teks.trim();
      setTersimpan(baru);
      setTeks(baru);
      setPesan(hasil.data.berubah ? `${label} tersimpan.` : "Tidak ada perubahan untuk disimpan.");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={idBidang}>{label}</Label>
      {petunjuk && (
        <p id={`${idBidang}-petunjuk`} className="text-xs text-muted-foreground">
          {petunjuk}
        </p>
      )}
      <Textarea
        id={idBidang}
        value={teks}
        onChange={(e) => {
          setTeks(e.target.value);
          setPesan(null);
        }}
        rows={5}
        maxLength={maks}
        disabled={menyimpan}
        aria-invalid={galat?.bidang ? true : undefined}
        aria-describedby={[petunjuk && `${idBidang}-petunjuk`, `${idBidang}-hitung`, galat?.bidang && `${idBidang}-galat`].filter(Boolean).join(" ")}
      />
      {galat?.bidang && <PesanGalatBidang id={`${idBidang}-galat`} galat={galat.bidang} />}
      {galat && !galat.bidang && (
        <Alert variant="destructive">
          <AlertDescription>{galat.pesan}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${idBidang}-hitung`} className="text-xs text-muted-foreground">
          {teks.length.toLocaleString("id-ID")} dari {maks.toLocaleString("id-ID")} karakter
        </p>
        <div className="flex items-center gap-2">
          {pesan && (
            <p role="status" className="text-sm text-muted-foreground">
              {pesan}
            </p>
          )}
          {usulan && teks.trim() !== usulan.trim() && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={menyimpan}
              onClick={() => {
                setTeks(usulan);
                setPesan(null);
              }}
            >
              {labelUsulan}
            </Button>
          )}
          {berubah && (
            <Button type="button" variant="outline" size="sm" disabled={menyimpan} onClick={() => setTeks(tersimpan)}>
              Batalkan
            </Button>
          )}
          <Button type="button" size="sm" iconStart={<Save aria-hidden="true" />} onClick={simpan} isLoading={menyimpan} disabled={!berubah}>
            Simpan
          </Button>
        </div>
      </div>
    </div>
  );
}
