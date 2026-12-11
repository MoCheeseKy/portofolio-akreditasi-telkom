"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import type { OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { mulaiProgresNavigasi } from "@/components/_layouts/MainLayout/navigation/navigation-progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface PilihParameterUrlProps {
  /** Nama parameter URL, misalnya `periode` atau `kurikulum`. */
  parameter: string;
  nilai: number | null;
  opsi: OpsiPilihan[];
  label: string;
  placeholder: string;
  className?: string;
}

/** Penyaring lewat parameter URL (`?periode=`, `?kurikulum=`), agar tautan dapat dibagikan. */
export function PilihParameterUrl({ parameter, nilai, opsi, label, placeholder, className = "w-56" }: PilihParameterUrlProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sedangMemuat, mulaiTransisi] = useTransition();

  return (
    <Select
      value={nilai === null ? null : String(nilai)}
      disabled={sedangMemuat}
      onValueChange={(baru) => {
        if (!baru || baru === String(nilai)) return;
        mulaiProgresNavigasi();
        mulaiTransisi(() => {
          router.replace(`${pathname}?${parameter}=${baru}`);
        });
      }}
    >
      <SelectTrigger aria-label={label} aria-busy={sedangMemuat} className={className}>
        {sedangMemuat && <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-primary" />}
        <SelectValue>{(n: string | null) => opsi.find((o) => o.nilai === n)?.label ?? placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {opsi.map((o) => (
          <SelectItem key={o.nilai} value={o.nilai}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
