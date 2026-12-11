import { Skeleton } from "@/components/ui/skeleton";
import { KerangkaHalaman, KerangkaTabelIsi } from "@/components/_shared/Skeletons";

export default function MemuatLogAudit() {
  return (
    <KerangkaHalaman varian="polos">
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
        <KerangkaTabelIsi baris={8} kolom={5} denganToolbar={false} />
      </div>
    </KerangkaHalaman>
  );
}
