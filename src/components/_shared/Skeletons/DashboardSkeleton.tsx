import { Skeleton } from "@/components/ui/skeleton";
import { KerangkaHalaman } from "./PageSkeleton";

/** Kerangka pemuatan Beranda: 4 kartu KPI ringkas + 2 panel ringkasan tabel. */
export function KerangkaBeranda() {
  return (
    <KerangkaHalaman varian="polos" denganAksi>
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="mt-3 h-8 w-20" />
              <Skeleton className="mt-2.5 h-3 w-36" />
            </div>
          ))}
        </div>

        {Array.from({ length: 2 }).map((_, panel) => (
          <section key={panel} className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="mb-4 space-y-2">
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-3.5 w-96 max-w-full" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-4 border-b border-border pb-2.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="ml-auto h-3.5 w-24" />
                <Skeleton className="h-3.5 w-20" />
              </div>
              {Array.from({ length: 4 }).map((_, baris) => (
                <div key={baris} className="flex items-center gap-4 py-2">
                  <div className="w-40 space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-2.5 w-36 rounded-full" />
                  <Skeleton className="ml-auto h-4 w-16" />
                  <Skeleton className="h-4 w-12" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </KerangkaHalaman>
  );
}
