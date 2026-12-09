import type { ReactNode } from "react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import type { HasilAksi } from "@/lib/action-result";
import { NavigasiDataInduk } from "./MasterDataNav";

/** Kerangka UI-03: judul, tab jenis data induk, lalu isi; atau pesan akses ditolak. */
export function HalamanDataInduk({ akses, children }: { akses: HasilAksi<unknown>; children: ReactNode }) {
  return (
    <Halaman judul="Data Induk" subjudul="Kelola data organisasi dan akademik sebagai sumber identitas portofolio">
      {akses.ok ? (
        <div className="flex flex-col gap-5">
          <NavigasiDataInduk />
          {children}
        </div>
      ) : (
        <AksesDitolak pesan={akses.pesan} />
      )}
    </Halaman>
  );
}
