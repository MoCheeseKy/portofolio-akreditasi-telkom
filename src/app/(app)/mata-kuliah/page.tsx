import { redirect } from "next/navigation";

import { AksesDitolak } from "@/components/tata-letak/akses-ditolak";
import { Halaman } from "@/components/tata-letak/halaman";
import { cekPeran } from "@/server/akses/peran";

/** Tautan menu Koordinator: mengalihkan ke CPMK mata kuliah pada peran aktif (UI-07). */
export default async function HalamanMataKuliah() {
  const akses = await cekPeran(["KOORDINATOR"]);
  if (akses.ok && akses.data.lingkup.jenis === "KOORDINATOR") redirect(`/mata-kuliah/${akses.data.lingkup.mataKuliahId}/cpmk`);
  return (
    <Halaman judul="CPMK Mata Kuliah">
      <AksesDitolak pesan={akses.ok ? "Halaman ini hanya untuk Koordinator Mata Kuliah." : akses.pesan} />
    </Halaman>
  );
}
