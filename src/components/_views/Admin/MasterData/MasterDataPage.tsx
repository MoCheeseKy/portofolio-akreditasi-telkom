import type { ReactNode } from "react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import type { HasilAksi } from "@/lib/action-result";

interface HalamanDataIndukProps {
  akses: HasilAksi<unknown>;
  judul?: string;
  subjudul?: string;
  children: ReactNode;
}

/** Kerangka UI-03: judul spesifik entitas data induk dan isi tabel, atau pesan akses ditolak. */
export function HalamanDataInduk({
  akses,
  judul = "Data Induk",
  subjudul = "Kelola data organisasi dan akademik sebagai sumber identitas portofolio",
  children,
}: HalamanDataIndukProps) {
  return <Halaman judul={judul} subjudul={subjudul}>{akses.ok ? children : <AksesDitolak pesan={akses.pesan} />}</Halaman>;
}
