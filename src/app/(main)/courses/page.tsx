import { redirect } from "next/navigation";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { cekPeran } from "@/server/security/access/roles";

/** Tautan menu Koordinator: mengalihkan ke CPMK mata kuliah pada peran aktif (UI-07). */
export default async function HalamanMataKuliah() {
  const akses = await cekPeran(["KOORDINATOR"]);
  if (akses.ok && akses.data.lingkup.jenis === "KOORDINATOR") redirect(`/courses/${akses.data.lingkup.mataKuliahId}/cpmk`);
  return (
    <Halaman judul="CPMK Mata Kuliah">
      <AksesDitolak pesan={akses.ok ? "Halaman ini hanya untuk Koordinator Mata Kuliah." : akses.pesan} />
    </Halaman>
  );
}
