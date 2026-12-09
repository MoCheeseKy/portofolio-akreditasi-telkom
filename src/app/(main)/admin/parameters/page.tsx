import type { Metadata } from "next";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import type { LingkupPeran } from "@/lib/constants/roles";
import { cekPeran } from "@/server/security/access/roles";
import { daftarParameterPenilaian, type PenyaringKurikulum } from "@/server/modules/master-data/config/parameters";
import { TabelParameter } from "@/components/_views/Admin/Parameters/ParametersTable";

export const metadata: Metadata = { title: "Parameter Penilaian" };

/** Admin fakultas melihat fakultasnya, Kaprodi melihat program studinya (SDD 9.3). */
function penyaring(lingkup: LingkupPeran): PenyaringKurikulum {
  if (lingkup.jenis === "KAPRODI") return { fakultasId: null, prodiId: lingkup.prodiId };
  return { fakultasId: lingkup.jenis === "ADMIN" ? lingkup.fakultasId : null, prodiId: null };
}

/** UI-05: parameter penilaian per kurikulum (KF-DI-08, SRS 2.5). */
export default async function HalamanParameter() {
  const akses = await cekPeran(["ADMIN", "KAPRODI"]);
  return (
    <Halaman judul="Parameter Penilaian" subjudul="Standar capaian, batas nilai CPMK, pembobotan, dan aturan nilai mengulang per kurikulum">
      {akses.ok ? <Isi penyaring={penyaring(akses.data.lingkup)} /> : <AksesDitolak pesan={akses.pesan} />}
    </Halaman>
  );
}

async function Isi({ penyaring }: { penyaring: PenyaringKurikulum }) {
  const daftar = await daftarParameterPenilaian(penyaring);
  return (
    <div className="flex flex-col gap-4">
      <Alert>
        <AlertDescription>
          Perubahan berlaku untuk perhitungan berikutnya. Portofolio yang sudah dikunci atau difinalkan tetap memakai parameter yang
          berlaku saat penguncian. Setiap komponen penilaian selalu dipetakan ke tepat satu CPMK.
        </AlertDescription>
      </Alert>
      <TabelParameter
        data={daftar.map((k) => ({
          kurikulumId: k.id,
          kode: k.kode,
          kurikulum: k.nama,
          prodi: `${k.prodi.kode} · ${k.prodi.nama}`,
          aktif: k.aktif,
          parameter: k.parameterPenilaian && {
            standarCapaian: k.parameterPenilaian.standarCapaian.toString(),
            batasNilaiCpmk: k.parameterPenilaian.batasNilaiCpmk.toString(),
            metodeBobotCpl: k.parameterPenilaian.metodeBobotCpl,
            aturanMengulang: k.parameterPenilaian.aturanMengulang,
          },
        }))}
      />
    </div>
  );
}
