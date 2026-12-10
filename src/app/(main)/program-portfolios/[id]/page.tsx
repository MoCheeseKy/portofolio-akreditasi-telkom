import type { Metadata } from "next";
import type { ReactNode } from "react";

import { CatatanTinjauan } from "@/components/_shared/ReviewNotes";
import { TabelMatriks } from "@/components/_shared/MatrixTable";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { MenuUnduhLaporan, NavigasiBagianPortofolio } from "@/components/_shared/PortfolioHeader";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LABEL_ASPEK } from "@/lib/constants/cpl";
import { gagal, type HasilAksi } from "@/lib/action-result";
import type { JenisPeran } from "@/lib/constants/roles";
import { labelPeriode } from "@/lib/format/periods";
import { LENCANA_STATUS_PORTOFOLIO_PRODI } from "@/lib/constants/portfolios";
import { ZONA_WAKTU } from "@/lib/format/date";
import { AksesDitolak as GalatAksesDitolak } from "@/server/shared/errors";
import { MAKS_ALASAN_BUKA_KUNCI } from "@/server/workflows/program-portfolio-finalize";
import { daftarCatatanTinjauan, MAKS_CATATAN_TINJAUAN } from "@/server/modules/audit/review";
import type { PeranPengguna } from "@/server/security/access/scope";
import { cekPeran, wajibLingkup } from "@/server/security/access/roles";
import { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { MAKS_ALASAN_PENGECUALIAN, periksaKesiapanFinal } from "@/server/workflows/program-portfolio-finalize";
import { tulisCatatanTinjauanProdi } from "../actions";
import { AnalisisCpl } from "@/components/_views/ProgramPortfolios/Detail/sections/CplAnalysis";
import { BukaFinalPortofolio } from "@/components/_views/ProgramPortfolios/Detail/dialogs/ReopenPortfolioDialog";
import { FinalkanPortofolio } from "@/components/_views/ProgramPortfolios/Detail/dialogs/FinalizePortfolioDialog";
import { Kesimpulan } from "@/components/_views/ProgramPortfolios/Detail/sections/ConclusionSection";
import { Lampiran } from "@/components/_views/ProgramPortfolios/Detail/sections/AttachmentsSection";
import { RekapCpl, TelusurCpmk } from "@/components/_views/ProgramPortfolios/Detail/sections/CplRecap";
import { TindakLanjut } from "@/components/_views/ProgramPortfolios/Detail/sections/FollowUpSection";

export const metadata: Metadata = { title: "Portofolio Program Studi" };

const PERAN: readonly JenisPeran[] = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI"];

/** Bagian templat Portofolio Program Studi (SRS bagian 5). */
const BAGIAN = [
  { kunci: "identitas", judul: "1. Identitas" },
  { kunci: "cpl", judul: "2. Daftar CPL" },
  { kunci: "matriks", judul: "3. Matriks CPMK–CPL" },
  { kunci: "rekap", judul: "4. Rekapitulasi Capaian CPL" },
  { kunci: "analisis", judul: "5. Analisis Pemenuhan CPL" },
  { kunci: "perbaikan", judul: "6. Tindak Lanjut" },
  { kunci: "kesimpulan", judul: "7. Kesimpulan Umum" },
  { kunci: "lampiran", judul: "8. Lampiran" },
  // Bukan bagian templat SRS 4 dan tidak dicetak (KF-PDK-05).
  { kunci: "tinjauan", judul: "Catatan Tinjauan" },
] as const;
type KunciBagian = (typeof BAGIAN)[number]["kunci"];

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_WAKTU });

/** SDD 9.2: peran aktif dan lingkup portofolio, dalam bentuk hasil untuk halaman. */
async function aksesPortofolio(id: string): Promise<HasilAksi<PeranPengguna>> {
  const akses = await cekPeran(PERAN);
  if (!akses.ok) return akses;
  if (!/^\d{1,9}$/.test(id)) return gagal("TIDAK_DITEMUKAN", "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio.");
  try {
    await wajibLingkup({ jenis: "portofolioProdi", id: Number(id) });
  } catch (galat) {
    if (galat instanceof GalatAksesDitolak) return gagal(galat.kode, galat.message);
    throw galat;
  }
  return akses;
}

/** UI-12: Portofolio Program Studi per bagian templat (KF-PPS-02 s.d. 16). */
export default async function HalamanPortofolioProdi({ params, searchParams }: PageProps<"/program-portfolios/[id]">) {
  const [{ id }, { bagian, cpmk }] = await Promise.all([params, searchParams]);
  const akses = await aksesPortofolio(id);
  const data = akses.ok ? await ambilPortofolioProdi(Number(id)) : null;
  const aktif: KunciBagian = BAGIAN.find((b) => b.kunci === bagian)?.kunci ?? "identitas";

  return (
    <Halaman
      judul="Portofolio Program Studi"
      subjudul={data ? `${data.kurikulum.kode} · Angkatan ${data.angkatan} · ${labelPeriode(data.periodeAkademik)}` : undefined}
      varian="polos"
    >
      {akses.ok && data ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card px-5 pt-4 shadow-card sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Status portofolio</span>
                <Badge variant={LENCANA_STATUS_PORTOFOLIO_PRODI[data.status].varian}>{LENCANA_STATUS_PORTOFOLIO_PRODI[data.status].label}</Badge>
                {data.status === "FINAL" && data.difinalkanPada ? (
                  <span className="text-xs text-muted-foreground sm:text-sm">
                    pada {formatWaktu.format(data.difinalkanPada)}
                    {data.pemfinal && ` oleh ${data.pemfinal.name}`} · hanya baca
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground sm:text-sm">
                    dibuat {formatWaktu.format(data.dibuatPada)}
                    {data.pembuat && ` oleh ${data.pembuat.name}`}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {/* KF-LAP-02, 03, 04, 05: PDF, XLSX, dan paket bukti ZIP dikelompokkan dalam satu menu. */}
                <MenuUnduhLaporan dasarJalur={`/api/reports/program-portfolios/${data.id}`} />
                {/* KF-PDK-03: Admin membuka finalisasi selama periode pelaporan belum ditutup (SRS 8). */}
                {data.status === "FINAL" && !data.periodeAkademik.ditutup && akses.data.jenis === "ADMIN" && (
                  <BukaFinalPortofolio portofolioProdiId={data.id} maksAlasan={MAKS_ALASAN_BUKA_KUNCI} />
                )}
              </div>
            </div>
            {data.status === "DRAF" && !data.periodeAkademik.ditutup && akses.data.jenis === "KAPRODI" && <SyaratFinal portofolioProdiId={data.id} />}
            <NavigasiBagianPortofolio dasarHref={`/program-portfolios/${data.id}`} bagian={BAGIAN} aktif={aktif} />
          </div>
          {aktif === "identitas" && <Identitas data={data} />}
          {aktif === "cpl" && <DaftarCpl data={data} />}
          {aktif === "matriks" && <Matriks data={data} />}
          {aktif === "rekap" &&
            (typeof cpmk === "string" && /^\d{1,9}$/.test(cpmk) ? (
              <TelusurCpmk portofolioProdiId={data.id} cpmkId={Number(cpmk)} />
            ) : (
              <RekapCpl portofolioProdiId={data.id} alasanPengecualian={data.status === "FINAL" ? data.alasanPengecualian : undefined} />
            ))}
          {aktif === "analisis" && <AnalisisCpl data={data} bolehUbah={akses.data.jenis === "KAPRODI"} />}
          {aktif === "perbaikan" && <TindakLanjut data={data} bolehUbah={akses.data.jenis === "KAPRODI"} />}
          {aktif === "kesimpulan" && <Kesimpulan data={data} bolehUbah={akses.data.jenis === "KAPRODI"} />}
          {aktif === "lampiran" && <Lampiran data={data} bolehUbah={akses.data.jenis === "KAPRODI"} />}
          {aktif === "tinjauan" && (
            <Tinjauan portofolioProdiId={data.id} bolehTulis={akses.data.jenis === "KAPRODI" || akses.data.jenis === "PENJAMIN_MUTU"} />
          )}
        </div>
      ) : (
        <AksesDitolak pesan={akses.ok ? "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio." : akses.pesan} />
      )}
    </Halaman>
  );
}

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioProdi>>>;

/** KF-PPS-17, 18: syarat finalisasi SRS 8 dan tombol Finalkan untuk Kaprodi selama Draf. */
async function SyaratFinal({ portofolioProdiId }: { portofolioProdiId: number }) {
  const kesiapan = await periksaKesiapanFinal(portofolioProdiId);
  return (
    kesiapan && (
      <FinalkanPortofolio
        portofolioProdiId={portofolioProdiId}
        syarat={kesiapan.syarat}
        belumDikunci={kesiapan.belumDikunci}
        maksAlasan={MAKS_ALASAN_PENGECUALIAN}
      />
    )
  );
}

function Kartu({ judul, id, keterangan, children }: { judul: string; id: string; keterangan?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="type-subtitle-2-semibold">
          {judul}
        </h2>
        {keterangan && <p className="text-sm text-muted-foreground">{keterangan}</p>}
      </div>
      {children}
    </section>
  );
}

/** KF-PPS-02: identitas dari data induk. */
function Identitas({ data }: { data: Data }) {
  const info: [string, string][] = [
    ["Program studi", data.prodi.nama],
    ["Fakultas", data.prodi.fakultas.nama],
    ["Perguruan tinggi", data.prodi.fakultas.perguruanTinggi.nama],
    ["Ketua Program Studi", data.kaprodi ?? "Belum ditetapkan"],
    ["Kurikulum", `${data.kurikulum.kode} · ${data.kurikulum.nama}${data.kurikulum.aktif ? "" : " (nonaktif)"}`],
    ["Tahun penerapan kurikulum", String(data.kurikulum.tahunPenerapan)],
    ["Angkatan", String(data.angkatan)],
    ["Jumlah mahasiswa angkatan", String(data.jumlahMahasiswa)],
    ["Periode pelaporan", labelPeriode(data.periodeAkademik) + (data.periodeAkademik.ditutup ? " (ditutup)" : "")],
  ];
  return (
    <Kartu
      judul="Identitas Program Studi"
      id="judul-identitas"
      keterangan="Diambil dari data induk dan diperbarui otomatis selama portofolio berstatus Draf."
    >
      <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {info.map(([label, nilai]) => (
          <div key={label} className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-foreground">{nilai}</dd>
          </div>
        ))}
      </dl>
    </Kartu>
  );
}

/** KF-PPS-03: CPL aktif beserta rumusan dan sumber turunan Profil Lulusan. */
function DaftarCpl({ data }: { data: Data }) {
  return (
    <Kartu judul="Daftar CPL" id="judul-cpl" keterangan={`CPL aktif kurikulum ${data.kurikulum.kode} beserta Profil Lulusan yang menurunkannya.`}>
      {data.cpl.length === 0 ? (
        <p className="text-sm text-muted-foreground">Kurikulum ini belum memiliki CPL aktif.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Daftar CPL">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Rumusan</TableHead>
                <TableHead>Aspek</TableHead>
                <TableHead>Profil Lulusan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.cpl.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="align-top font-mono text-xs">{c.kode}</TableCell>
                  <TableCell className="min-w-72 align-top whitespace-normal">{c.rumusan}</TableCell>
                  <TableCell className="align-top">{LABEL_ASPEK[c.aspek]}</TableCell>
                  <TableCell className="align-top whitespace-normal">
                    {c.profilLulusan.length === 0 ? (
                      <span className="text-muted-foreground">Belum ditautkan</span>
                    ) : (
                      <ul className="flex flex-col gap-0.5">
                        {c.profilLulusan.map(({ profilLulusan: pl }) => (
                          <li key={pl.kode}>
                            <span className="font-mono text-xs">{pl.kode}</span> {pl.nama}
                          </li>
                        ))}
                      </ul>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Kartu>
  );
}

/** KF-PPS-04: matriks CPMK–CPL kurikulum sesuai KF-OBE-08, hanya baca. */
function Matriks({ data }: { data: Data }) {
  return (
    <Kartu
      judul="Matriks CPMK terhadap CPL"
      id="judul-matriks"
      keterangan="Sel berisi porsi keterkaitan CPMK terhadap CPL yang sudah disetujui Kaprodi. Matriks dikelola pada menu Matriks CPMK–CPL."
    >
      {data.matriks.baris.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada mata kuliah pada kurikulum ini.</p>
      ) : (
        <TabelMatriks kolom={data.matriks.kolom} baris={data.matriks.baris} />
      )}
    </Kartu>
  );
}

/** KF-PDK-05: catatan tinjauan Kaprodi dan Penjamin Mutu (SDD 9.3); dapat dibaca semua peran yang membuka portofolio. */
async function Tinjauan({ portofolioProdiId, bolehTulis }: { portofolioProdiId: number; bolehTulis: boolean }) {
  const catatan = await daftarCatatanTinjauan({ portofolioProdiId });
  return (
    <Kartu judul="Catatan Tinjauan" id="judul-tinjauan">
      <CatatanTinjauan
        catatan={catatan.map((c) => ({ ...c, waktu: formatWaktu.format(c.dibuatPada), waktuIso: c.dibuatPada.toISOString() }))}
        bolehTulis={bolehTulis}
        aksi={tulisCatatanTinjauanProdi}
        namaPemilik="portofolioProdiId"
        idPemilik={portofolioProdiId}
        maksIsi={MAKS_CATATAN_TINJAUAN}
      />
    </Kartu>
  );
}
