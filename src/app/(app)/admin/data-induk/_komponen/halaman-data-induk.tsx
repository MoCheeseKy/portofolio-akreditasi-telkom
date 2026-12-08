import type { ReactNode } from "react";

import { AksesDitolak } from "@/components/tata-letak/akses-ditolak";
import { Halaman } from "@/components/tata-letak/halaman";
import type { HasilAksi } from "@/lib/hasil-aksi";
import { NavigasiDataInduk } from "./navigasi-data-induk";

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
