"use client";

import { usePathname, useRouter } from "next/navigation";

import type { OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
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
  return (
    <Select
      value={nilai === null ? null : String(nilai)}
      onValueChange={(baru) => baru && router.replace(`${pathname}?${parameter}=${baru}`)}
    >
      <SelectTrigger aria-label={label} className={className}>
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
