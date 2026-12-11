import { Skeleton } from "@/components/ui/skeleton";
import { KerangkaHalaman } from "./PageSkeleton";

interface KerangkaDetailProps {
  /** Jumlah tab bagian pada halaman rincian portofolio. */
  jumlahTab?: number;
}

/** Kerangka pemuatan rincian Portofolio MK / Portofolio Prodi: bilah status, tab bagian, dan kartu isi. */
export function KerangkaDetail({ jumlahTab = 7 }: KerangkaDetailProps) {
  return (
    <KerangkaHalaman varian="polos">
      <div className="flex flex-col gap-5">
        {/* Bilah status & tombol unduhan/aksi */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>

        {/* Bilah tab bagian */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2.5">
          {Array.from({ length: jumlahTab }).map((_, i) => (
            <Skeleton key={i} className={`h-8 rounded-lg ${i === 0 ? "w-24" : i % 2 === 0 ? "w-32" : "w-28"}`} />
          ))}
        </div>

        {/* Kartu identitas / ringkasan 3 kolom */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <Skeleton className="mb-5 h-5 w-48" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-4 w-44" />
              </div>
            ))}
          </div>
        </section>

        {/* Kartu daftar / tabel sekunder */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <Skeleton className="mb-4 h-5 w-52" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 border-t border-border pt-3 first:border-t-0 first:pt-0">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="ml-auto h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </KerangkaHalaman>
  );
}
