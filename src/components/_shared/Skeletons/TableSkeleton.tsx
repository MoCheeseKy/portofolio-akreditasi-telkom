import { Skeleton } from "@/components/ui/skeleton";
import { KerangkaHalaman } from "./PageSkeleton";

interface KerangkaTabelIsiProps {
  /** Jumlah baris data yang ditampilkan. */
  baris?: number;
  /** Jumlah kolom tabel. */
  kolom?: number;
  /** Tampilkan bilah pencarian dan tombol aksi di atas tabel. */
  denganToolbar?: boolean;
}

const LEBAR_KOLOM = ["w-28", "w-44", "w-24", "w-32", "w-20", "w-28"] as const;

/** Isi kerangka tabel (bilah pencarian/aksi opsional + bingkai tabel) untuk dipakai ulang. */
export function KerangkaTabelIsi({ baris = 6, kolom = 5, denganToolbar = true }: KerangkaTabelIsiProps) {
  const jumlahKolom = Math.max(2, Math.min(kolom, LEBAR_KOLOM.length));

  return (
    <div className="flex flex-col gap-4">
      {denganToolbar && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full rounded-lg sm:w-72" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-28 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-lg" />
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center gap-4 border-b border-border bg-muted/40 px-4 py-3">
          {Array.from({ length: jumlahKolom }).map((_, i) => (
            <Skeleton key={i} className={`h-3.5 ${LEBAR_KOLOM[i] ?? "w-24"} ${i === jumlahKolom - 1 ? "ml-auto" : ""}`} />
          ))}
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: baris }).map((_, idxBaris) => (
            <div key={idxBaris} className="flex items-center gap-4 px-4 py-3.5">
              {Array.from({ length: jumlahKolom }).map((_, idxKolom) => (
                <Skeleton
                  key={idxKolom}
                  className={`h-4 ${idxKolom === 0 ? "w-24" : idxKolom === 1 ? (idxBaris % 2 === 0 ? "w-48" : "w-36") : (LEBAR_KOLOM[idxKolom] ?? "w-24")} ${idxKolom === jumlahKolom - 1 ? "ml-auto" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface KerangkaTabelProps extends KerangkaTabelIsiProps {
  varian?: "kartu" | "polos";
  denganAksi?: boolean;
}

/** Kerangka halaman daftar/tabel standar (`Halaman` + tabel). */
export function KerangkaTabel({ varian = "kartu", denganAksi = false, baris = 6, kolom = 5, denganToolbar = true }: KerangkaTabelProps) {
  return (
    <KerangkaHalaman varian={varian} denganAksi={denganAksi}>
      <KerangkaTabelIsi baris={baris} kolom={kolom} denganToolbar={denganToolbar} />
    </KerangkaHalaman>
  );
}

/** Kerangka halaman Data Induk (bilah tab horizontal jenis data + tabel). */
export function KerangkaDataInduk() {
  return (
    <KerangkaHalaman varian="kartu">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className={`h-8 rounded-lg ${i === 0 ? "w-32" : i % 2 === 0 ? "w-24" : "w-28"}`} />
          ))}
        </div>
        <KerangkaTabelIsi baris={6} kolom={5} denganToolbar />
      </div>
    </KerangkaHalaman>
  );
}
