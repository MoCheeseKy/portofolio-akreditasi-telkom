"use client";

import { useMemo, useState, useTransition } from "react";
import {
  BookOpenCheck,
  Building2,
  Check,
  ChevronsUpDown,
  ClipboardCheck,
  GraduationCap,
  Loader2,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { cn } from "cn";

import { gantiPeranAktif } from "@/app/(main)/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { JENIS_PERAN, LABEL_PERAN, type JenisPeran, type PilihanPeran } from "@/lib/constants/roles";

const IKON_PERAN: Record<JenisPeran, typeof ShieldCheck> = {
  ADMIN: ShieldCheck,
  PENJAMIN_MUTU: ClipboardCheck,
  KAPRODI: Building2,
  KOORDINATOR: BookOpenCheck,
  DOSEN: GraduationCap,
};

interface PengalihPeranProps {
  daftarPeran: readonly PilihanPeran[];
  kunciPeranAktif: string | null;
  /** Rel sempit 48px di bilah samping desktop. */
  ciut?: boolean;
  /** Dipanggil ketika pengguna mulai mengganti peran (misalnya menutup laci seluler). */
  onGanti?: () => void;
}

/**
 * Pengalih peran aktif di bagian atas bilah samping (KF-AUT-04).
 * Menampilkan peran & lingkup aktif secara langsung; klik untuk membuka dialog pemilih peran.
 */
export function PengalihPeran({ daftarPeran, kunciPeranAktif, ciut = false, onGanti }: PengalihPeranProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [cari, setCari] = useState("");
  const [sedangMengganti, mulaiGanti] = useTransition();
  const [kunciTarget, setKunciTarget] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const peranAktif = daftarPeran.find((p) => p.kunci === kunciPeranAktif) ?? null;
  const bisaGanti = daftarPeran.length > 1;
  const IkonAktif = peranAktif ? IKON_PERAN[peranAktif.jenis] : UserRound;

  const kelompok = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const tersaring = q
      ? daftarPeran.filter((p) => p.label.toLowerCase().includes(q) || p.keterangan.toLowerCase().includes(q))
      : daftarPeran;
    return JENIS_PERAN.map((jenis) => ({
      jenis,
      judul: LABEL_PERAN[jenis],
      item: tersaring.filter((p) => p.jenis === jenis),
    })).filter((g) => g.item.length > 0);
  }, [cari, daftarPeran]);

  const pilihPeran = (kunci: string) => {
    if (kunci === kunciPeranAktif || sedangMengganti) {
      setTerbuka(false);
      return;
    }
    setGalat(null);
    setKunciTarget(kunci);
    mulaiGanti(async () => {
      const hasil = await gantiPeranAktif(kunci);
      if (hasil && !hasil.ok) {
        setGalat(hasil.pesan);
        setKunciTarget(null);
        return;
      }
      setTerbuka(false);
      onGanti?.();
    });
  };

  const teksTooltip = peranAktif ? `${peranAktif.label} — ${peranAktif.keterangan}` : "Belum ada peran aktif";

  if (ciut) {
    return (
      <>
        <div className="flex justify-center px-2">
          <button
            type="button"
            disabled={!bisaGanti || sedangMengganti}
            onClick={() => {
              setGalat(null);
              setCari("");
              setTerbuka(true);
            }}
            title={bisaGanti ? `${teksTooltip} (Klik untuk ganti peran)` : teksTooltip}
            aria-label={bisaGanti ? `Ganti peran aktif. Saat ini: ${teksTooltip}` : `Peran aktif: ${teksTooltip}`}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg border border-sidebar-border bg-muted/60 text-primary transition-colors",
              bisaGanti && "hover:border-primary/40 hover:bg-sidebar-accent",
              !bisaGanti && "cursor-default",
            )}
          >
            {sedangMengganti ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <IkonAktif aria-hidden="true" className="size-4" />}
          </button>
        </div>
        {bisaGanti && (
          <DialogPeran
            terbuka={terbuka}
            onOpenChange={setTerbuka}
            daftarPeran={daftarPeran}
            kelompok={kelompok}
            kunciPeranAktif={kunciPeranAktif}
            kunciTarget={kunciTarget}
            sedangMengganti={sedangMengganti}
            cari={cari}
            onCariChange={setCari}
            galat={galat}
            onPilih={pilihPeran}
          />
        )}
      </>
    );
  }

  return (
    <div className="px-3">
      {bisaGanti ? (
        <button
          type="button"
          disabled={sedangMengganti}
          onClick={() => {
            setGalat(null);
            setCari("");
            setTerbuka(true);
          }}
          aria-label={`Ganti peran aktif. Saat ini: ${teksTooltip}`}
          className="group flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border bg-muted/45 px-2.5 py-2 text-left transition-all hover:border-primary/40 hover:bg-sidebar-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {sedangMengganti ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <IkonAktif aria-hidden="true" className="size-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-foreground">
              {sedangMengganti ? "Mengganti peran…" : (peranAktif?.label ?? "Belum ada peran")}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {peranAktif?.keterangan ?? "Hubungi Admin untuk penugasan"}
            </span>
          </span>
          <ChevronsUpDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
          />
        </button>
      ) : (
        <div
          aria-label={`Peran aktif: ${teksTooltip}`}
          className="flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border bg-muted/35 px-2.5 py-2"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <IkonAktif aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{peranAktif?.label ?? "Belum ada peran"}</p>
            <p className="truncate text-[11px] text-muted-foreground">{peranAktif?.keterangan ?? "Hubungi Admin untuk penugasan"}</p>
          </div>
        </div>
      )}

      {bisaGanti && (
        <DialogPeran
          terbuka={terbuka}
          onOpenChange={setTerbuka}
          daftarPeran={daftarPeran}
          kelompok={kelompok}
          kunciPeranAktif={kunciPeranAktif}
          kunciTarget={kunciTarget}
          sedangMengganti={sedangMengganti}
          cari={cari}
          onCariChange={setCari}
          galat={galat}
          onPilih={pilihPeran}
        />
      )}
    </div>
  );
}

interface DialogPeranProps {
  terbuka: boolean;
  onOpenChange: (nilai: boolean) => void;
  daftarPeran: readonly PilihanPeran[];
  kelompok: { jenis: JenisPeran; judul: string; item: PilihanPeran[] }[];
  kunciPeranAktif: string | null;
  kunciTarget: string | null;
  sedangMengganti: boolean;
  cari: string;
  onCariChange: (nilai: string) => void;
  galat: string | null;
  onPilih: (kunci: string) => void;
}

function DialogPeran({
  terbuka,
  onOpenChange,
  daftarPeran,
  kelompok,
  kunciPeranAktif,
  kunciTarget,
  sedangMengganti,
  cari,
  onCariChange,
  galat,
  onPilih,
}: DialogPeranProps) {
  return (
    <Dialog open={terbuka} onOpenChange={(nilai) => !sedangMengganti && onOpenChange(nilai)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ganti Peran Aktif</DialogTitle>
          <DialogDescription>Pilih peran dan lingkup kerja yang ingin digunakan. Setelah berpindah, Anda akan diarahkan ke Beranda.</DialogDescription>
        </DialogHeader>

        {daftarPeran.length > 4 && (
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={cari}
              onChange={(e) => onCariChange(e.target.value)}
              placeholder="Cari peran, mata kuliah, atau periode…"
              aria-label="Cari peran"
              className="pl-9"
            />
          </div>
        )}

        {galat && (
          <Alert variant="destructive">
            <AlertDescription>{galat}</AlertDescription>
          </Alert>
        )}

        <div className="flex max-h-80 flex-col gap-4 overflow-y-auto pr-1">
          {kelompok.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada peran yang cocok dengan pencarian.</p>
          ) : (
            kelompok.map((g) => {
              const Ikon = IKON_PERAN[g.jenis];
              return (
                <div key={g.jenis} className="flex flex-col gap-1.5">
                  <p className="flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground">
                    <Ikon aria-hidden="true" className="size-3.5" />
                    {g.judul}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {g.item.map((p) => {
                      const aktif = p.kunci === kunciPeranAktif;
                      const memuat = sedangMengganti && kunciTarget === p.kunci;
                      return (
                        <button
                          key={p.kunci}
                          type="button"
                          disabled={sedangMengganti}
                          aria-pressed={aktif}
                          onClick={() => onPilih(p.kunci)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
                            aktif
                              ? "border-primary/50 bg-primary/5 text-foreground"
                              : "border-border bg-card hover:border-primary/35 hover:bg-muted/60",
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">{p.keterangan}</span>
                            <span className="block truncate text-xs text-muted-foreground">{p.label}</span>
                          </span>
                          {memuat ? (
                            <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-primary" />
                          ) : aktif ? (
                            <span className="flex shrink-0 items-center gap-1.5">
                              <Badge variant="secondary" className="bg-primary/10 text-primary">
                                Aktif
                              </Badge>
                              <Check aria-hidden="true" className="size-4 text-primary" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
