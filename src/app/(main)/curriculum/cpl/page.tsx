import type { Metadata } from "next";

import { PilihParameterUrl } from "@/components/_shared/UrlParamSelector";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cekPeran } from "@/server/security/access/roles";
import { daftarCpl, daftarKurikulumProdi, daftarProfilLulusan } from "@/server/modules/curriculum/obe";
import { TabelCpl } from "@/components/_views/Curriculum/Cpl/CplTable";
import { TabelProfilLulusan } from "@/components/_views/Curriculum/Cpl/GraduateProfilesTable";

export const metadata: Metadata = { title: "Profil Lulusan dan CPL" };

/** UI-06: Profil Lulusan, CPL, dan sumber turunannya per kurikulum (KF-OBE-01 s.d. 03). */
export default async function HalamanCpl({ searchParams }: PageProps<"/curriculum/cpl">) {
  const akses = await cekPeran(["KAPRODI"]);
  const { kurikulum } = await searchParams;
  return (
    <Halaman judul="Profil Lulusan dan CPL" subjudul="Profil Lulusan, Capaian Pembelajaran Lulusan, dan sumber turunannya per kurikulum" varian="polos">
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
      <div className="rounded-xl bg-card p-5 shadow-sm">
        <Alert>
          <AlertDescription>Program studi Anda belum memiliki kurikulum. Minta Admin menambahkan kurikulum pada Data Induk.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const [profil, cpl] = await Promise.all([daftarProfilLulusan(dipilih.id), daftarCpl(dipilih.id)]);
  const opsiProfil = profil.map((p) => ({ nilai: String(p.id), label: `${p.kode} · ${p.nama}` }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-xl bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Kurikulum</p>
          <p className="text-xs text-muted-foreground">Profil Lulusan dan CPL berlaku untuk satu kurikulum.</p>
        </div>
        <PilihParameterUrl
          parameter="kurikulum"
          nilai={dipilih.id}
          opsi={daftarKurikulum.map((k) => ({ nilai: String(k.id), label: `${k.kode} · ${k.nama}${k.aktif ? "" : " (nonaktif)"}` }))}
          label="Kurikulum"
          placeholder="Pilih kurikulum"
          className="w-72"
        />
      </div>
      {!dipilih.aktif && (
        <Alert>
          <AlertDescription>
            Kurikulum {dipilih.kode} nonaktif. Profil Lulusan dan CPL yang ada masih dapat diubah, tetapi data baru tidak dapat ditambahkan.
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="judul-profil" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div>
          <h2 id="judul-profil" className="type-subtitle-2-semibold">
            Profil Lulusan
          </h2>
          <p className="text-sm text-muted-foreground">Peran yang dapat dijalankan lulusan di masyarakat atau dunia kerja.</p>
        </div>
        <TabelProfilLulusan
          kurikulumId={dipilih.id}
          bolehTambah={dipilih.aktif}
          data={profil.map((p) => ({ id: p.id, kode: p.kode, nama: p.nama, deskripsi: p.deskripsi, jumlahCpl: p._count.cpl }))}
        />
      </section>

      <section aria-labelledby="judul-cpl" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div>
          <h2 id="judul-cpl" className="type-subtitle-2-semibold">
            Capaian Pembelajaran Lulusan (CPL)
          </h2>
          <p className="text-sm text-muted-foreground">
            Kode CPL unik dalam satu kurikulum. Setiap CPL dapat diturunkan dari satu atau lebih Profil Lulusan.
          </p>
        </div>
        <TabelCpl
          kurikulumId={dipilih.id}
          bolehTambah={dipilih.aktif}
          opsiProfil={opsiProfil}
          data={cpl.map((c) => ({
            id: c.id,
            kode: c.kode,
            rumusan: c.rumusan,
            aspek: c.aspek,
            urutan: c.urutan,
            aktif: c.aktif,
            profil: c.profilLulusan.map((p) => ({ id: p.profilLulusan.id, kode: p.profilLulusan.kode })),
            dipakai: c._count.cpmk + c._count.rekapCpl + c._count.rekapCplDetail + c._count.cqiProdi > 0,
          }))}
        />
      </section>
    </div>
  );
}
