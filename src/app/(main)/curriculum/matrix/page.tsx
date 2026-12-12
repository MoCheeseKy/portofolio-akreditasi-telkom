import type { Metadata } from "next";

import { PilihParameterUrl } from "@/components/_shared/UrlParamSelector";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { KELAS_KARTU_BAGIAN } from "@/components/_shared/SectionCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cekPeran } from "@/server/security/access/roles";
import { ambilMatriks, susunMatriks } from "@/server/modules/curriculum/mapping";
import { daftarKurikulumProdi } from "@/server/modules/curriculum/obe";
import { ValidasiKeterkaitan, type Usulan } from "@/components/_views/Curriculum/Matrix/MappingValidation";

export const metadata: Metadata = { title: "Matriks CPMK–CPL" };

/** UI-08: validasi usulan keterkaitan dan matriks CPMK terhadap CPL per kurikulum (KF-OBE-07 s.d. 09). */
export default async function HalamanMatriks({ searchParams }: PageProps<"/curriculum/matrix">) {
  const akses = await cekPeran(["KAPRODI"]);
  const { kurikulum } = await searchParams;
  return (
    <Halaman judul="Matriks CPMK–CPL" subjudul="Validasi usulan keterkaitan dan pemetaan CPMK terhadap CPL per kurikulum" varian="polos">
      {akses.ok && akses.data.lingkup.jenis === "KAPRODI" ? (
        <Isi prodiId={akses.data.lingkup.prodiId} kurikulumDiminta={typeof kurikulum === "string" ? kurikulum : null} />
      ) : (
        <AksesDitolak pesan={akses.ok ? "Halaman ini hanya untuk Kaprodi." : akses.pesan} />
      )}
    </Halaman>
  );
}

async function Isi({ prodiId, kurikulumDiminta }: { prodiId: number; kurikulumDiminta: string | null }) {
  const daftarKurikulum = await daftarKurikulumProdi(prodiId);
  const dipilih = daftarKurikulum.find((k) => String(k.id) === kurikulumDiminta) ?? daftarKurikulum[0] ?? null;
  if (!dipilih) {
    return (
      <div className={KELAS_KARTU_BAGIAN}>
        <Alert>
          <AlertDescription>Program studi Anda belum memiliki kurikulum. Minta Admin menambahkan kurikulum pada Data Induk.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const data = await ambilMatriks(dipilih.id);
  const cplPerId = new Map(data.cpl.map((c) => [c.id, c]));

  // Usulan menunggu validasi, termasuk pada CPMK atau CPL yang kini nonaktif agar dapat ditolak.
  const usulan: Usulan[] = data.mataKuliah.flatMap((mk) =>
    mk.cpmk.flatMap((c) =>
      c.cpl
        .filter((k) => k.status === "DIUSULKAN")
        .map((k) => {
          const cpl = cplPerId.get(k.cplId)!;
          return {
            cpmkId: c.id,
            cplId: k.cplId,
            mataKuliah: `${mk.kode} ${mk.nama}`,
            kodeCpmk: c.kode,
            rumusanCpmk: c.rumusan,
            bobot: c.bobot.toString(),
            kodeCpl: cpl.kode,
            rumusanCpl: cpl.rumusan,
            porsi: k.porsi.toString(),
            pengusul: k.pengusul?.name ?? null,
            cpmkAktif: c.aktif,
            cplAktif: cpl.aktif,
          };
        }),
    ),
  );

  const { kolom, baris } = susunMatriks(data);

  return (
    <div className="flex flex-col gap-6">
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${KELAS_KARTU_BAGIAN}`}>
        <div className="space-y-0.5">
          <p className="text-sm font-medium">Kurikulum</p>
          <p className="text-xs text-muted-foreground">CPMK hanya dapat dikaitkan dengan CPL pada kurikulum yang sama.</p>
        </div>
        <PilihParameterUrl
          parameter="kurikulum"
          nilai={dipilih.id}
          opsi={daftarKurikulum.map((k) => ({ nilai: String(k.id), label: `${k.kode} - ${k.nama}${k.aktif ? "" : " (nonaktif)"}` }))}
          label="Kurikulum"
          placeholder="Pilih kurikulum"
          className="w-72"
        />
      </div>
      <ValidasiKeterkaitan usulan={usulan} kolom={kolom} baris={baris} />
    </div>
  );
}
