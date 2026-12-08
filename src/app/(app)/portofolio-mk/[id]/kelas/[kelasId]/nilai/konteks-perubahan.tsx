"use client";

import { createContext, use, useState, type ReactNode } from "react";

/** Apakah tabel nilai memiliki perubahan yang belum disimpan, agar pengajuan menunggu penyimpanan. */
const KonteksPerubahan = createContext<{ ada: boolean; atur: (ada: boolean) => void }>({ ada: false, atur: () => {} });

export function PenyediaPerubahan({ children }: { children: ReactNode }) {
  const [ada, atur] = useState(false);
  return <KonteksPerubahan value={{ ada, atur }}>{children}</KonteksPerubahan>;
}

export const usePerubahanNilai = () => use(KonteksPerubahan);
