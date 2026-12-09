import type { Metadata } from "next";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { jumlahkan, keDesimal } from "@/lib/calculations/decimal";
import { cekPeran } from "@/server/security/access/roles";
import { daftarMetodePembelajaran } from "@/server/modules/master-data/config/reference";
import { ambilMataKuliahCpmk } from "@/server/modules/curriculum/cpmk";
import { SusunanCpmk, type BarisCpmk } from "@/components/_views/Courses/Cpmk/CpmkStructure";

export const metadata: Metadata = { title: "CPMK Mata Kuliah" };

/** UI-07: CPMK, bobot, metode pembelajaran, dan usulan keterkaitan CPL mata kuliah yang dikoordinasikan (KF-OBE-04 s.d. 06). */
export default async function HalamanCpmk({ params }: PageProps<"/courses/[id]/cpmk">) {
  const { id } = await params;
  const akses = await cekPeran(["KOORDINATOR"]);
  // Koordinator hanya membuka mata kuliah pada peran aktifnya; mata kuliah lain dipilih lewat pengalih peran.
  const bolehBuka = akses.ok && akses.data.lingkup.jenis === "KOORDINATOR" && String(akses.data.lingkup.mataKuliahId) === id;
  const mataKuliah = bolehBuka ? await ambilMataKuliahCpmk(Number(id)) : null;

  return (
    <Halaman
      judul="CPMK Mata Kuliah"
      subjudul={mataKuliah ? `${mataKuliah.kode} ${mataKuliah.nama} · Kurikulum ${mataKuliah.kurikulum.kode}` : undefined}
      varian="polos"
    >
      {mataKuliah ? (
        <Isi mataKuliah={mataKuliah} />
      ) : (
        <AksesDitolak
          pesan={
            akses.ok
              ? "Mata kuliah ini berada di luar lingkup peran aktif Anda. Bila Anda Koordinator mata kuliah tersebut, pilih perannya melalui pengalih peran."
              : akses.pesan
          }
        />
      )}
    </Halaman>
  );
}

type DataMataKuliah = NonNullable<Awaited<ReturnType<typeof ambilMataKuliahCpmk>>>;

async function Isi({ mataKuliah }: { mataKuliah: DataMataKuliah }) {
  const metode = await daftarMetodePembelajaran();
  const baris = (c: DataMataKuliah["cpmk"][number]): BarisCpmk => ({
    id: c.id,
    kode: c.kode,
    rumusan: c.rumusan,
    bobot: c.bobot.toString(),
    metode: c.metodePembelajaran.map((m) => m.metodePembelajaran),
    keterkaitan: c.cpl.map((k) => ({ cplId: k.cplId, cpl: k.cpl.kode, status: k.status, porsi: k.porsi.toString(), catatan: k.catatan })),
  });
  const aktif = mataKuliah.cpmk.filter((c) => c.aktif);
  const jumlahBobot = jumlahkan(aktif.map((c) => keDesimal(c.bobot)));

  return (
    <SusunanCpmk
      mataKuliahId={mataKuliah.id}
      identitas={{ sks: mataKuliah.sks, kurikulum: `${mataKuliah.kurikulum.kode} · ${mataKuliah.kurikulum.nama}`, aktif: mataKuliah.aktif }}
      aktif={aktif.map(baris)}
      nonaktif={mataKuliah.cpmk.filter((c) => !c.aktif).map(baris)}
      jumlahBobot={jumlahBobot.toString()}
      opsiMetode={metode.map((m) => ({ id: m.id, nama: m.nama, aktif: m.aktif }))}
      opsiCpl={mataKuliah.kurikulum.cpl}
    />
  );
}
