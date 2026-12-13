import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { cn } from "cn";

import { CatatanTinjauan } from "@/components/_shared/ReviewNotes";
import { DokumenPendukung } from "@/components/_shared/SupportingDocuments";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { MenuUnduhLaporan, NavigasiBagianPortofolio } from "@/components/_shared/PortfolioHeader";
import { KartuBagian } from "@/components/_shared/SectionCard";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { gagal, type HasilAksi } from "@/lib/action-result";
import type { JenisPeran } from "@/lib/constants/roles";
import { periksaBobotKomponen } from "@/lib/calculations";
import type { RekapCpmk } from "@/lib/calculations";
import { bulatkan, jumlahkan, keDesimal, type Decimal } from "@/lib/calculations/decimal";
import { labelUkuran, TINGKAT_MK } from "@/lib/validation/documents";
import { labelPeriode } from "@/lib/format/periods";
import { ZONA_WAKTU } from "@/lib/format/date";
import { LENCANA_STATUS_NILAI_KELAS, LENCANA_STATUS_PORTOFOLIO_MK } from "@/lib/constants/portfolios";
import { AksesDitolak as GalatAksesDitolak } from "@/server/shared/errors";
import { type PeranPengguna } from "@/server/security/access/scope";
import { ambilPeranAktif, cekPeran, wajibLingkup } from "@/server/security/access/roles";
import { MAKS_ALASAN_BUKA_KUNCI } from "@/server/workflows/course-portfolio-lock";
import { daftarCatatanTinjauan, MAKS_CATATAN_TINJAUAN } from "@/server/modules/audit/review";
import { daftarTeknikAsesmen } from "@/server/modules/master-data/config/reference";
import { bolehHapusDokumen, daftarDokumenMk, jenisWajibBelumAda } from "@/server/modules/portfolios/documents/course";
import { ambilPeranDokumen } from "@/server/modules/portfolios/documents/roles";
import { ambilPortofolioMk } from "@/server/modules/portfolios/course/queries";
import { MAKS_ANALISIS_MK, MAKS_CATATAN_KELAS } from "@/server/modules/portfolios/course/evaluation/analysis";
import { alasanAnalisisTerkunci } from "@/server/shared/portfolio-guards";
import { ambilCapaianPortofolio } from "@/server/modules/portfolios/course/assessment/attainment";
import { daftarCqiMk, draftCqiTidakTercapai, MAKS_TEKS_CQI } from "@/server/modules/portfolios/course/evaluation/cqi";
import { daftarCqiSebelumnya } from "@/server/modules/portfolios/course/evaluation/cqi-follow-up";
import { daftarSyaratKunci } from "@/server/workflows/course-portfolio-lock";
import { alasanRencanaTerkunci } from "@/server/modules/portfolios/course/assessment/assessment-plan";
import { belumLengkapKelas } from "@/server/modules/portfolios/course/assessment/class-status";
import { tulisCatatanTinjauanMk } from "./actions";
import { BukaKunciPortofolio } from "@/components/_views/CoursePortfolios/Detail/dialogs/UnlockPortfolioDialog";
import { KeputusanKelas } from "@/components/_views/CoursePortfolios/Detail/sections/ClassDecision";
import { KunciPortofolio } from "@/components/_views/CoursePortfolios/Detail/dialogs/LockPortfolioDialog";
import { CqiSebelumnya } from "@/components/_views/CoursePortfolios/Detail/sections/PreviousCqi";
import { RencanaCqi } from "@/components/_views/CoursePortfolios/Detail/sections/CqiPlan";
import { RencanaPenilaian, type RingkasanCpmk } from "@/components/_views/CoursePortfolios/Detail/sections/AssessmentPlan";
import { SuntingAnalisis } from "@/components/_views/CoursePortfolios/Detail/sections/EditAnalysis";

export const metadata: Metadata = { title: "Portofolio Mata Kuliah" };

const PERAN: readonly JenisPeran[] = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"];
/** SDD 9.3: peran yang dapat menulis catatan tinjauan (KF-PDK-05). */
const PERAN_TINJAUAN: readonly JenisPeran[] = ["KOORDINATOR", "KAPRODI", "PENJAMIN_MUTU"];

/** Bagian templat portofolio (SRS bagian 4). */
const BAGIAN = [
  { kunci: "identitas", judul: "1. Identitas" },
  { kunci: "cpmk", judul: "2. CPMK" },
  { kunci: "penilaian", judul: "3. Rencana Penilaian" },
  { kunci: "analisis", judul: "4. Analisis Capaian" },
  { kunci: "cqi", judul: "5. Tindak Lanjut dan CQI" },
  { kunci: "dokumen", judul: "6. Dokumen Pendukung" },
  // Bukan bagian templat SRS 4 dan tidak dicetak (KF-PDK-05).
  { kunci: "tinjauan", judul: "Catatan Tinjauan" },
] as const;
type KunciBagian = (typeof BAGIAN)[number]["kunci"];

const angka = (teks: string) => teks.replace(".", ",");
/** Tampilan dibulatkan 2 desimal (AGENTS.md 6); perhitungan memakai presisi penuh. */
const tampil = (nilai: Decimal) => angka(bulatkan(nilai).toString());

/** SDD 9.2: peran aktif dan lingkup portofolio, dalam bentuk hasil untuk halaman. */
async function aksesPortofolio(id: string): Promise<HasilAksi<PeranPengguna>> {
  const akses = await cekPeran(PERAN);
  if (!akses.ok) return akses;
  if (!/^\d{1,9}$/.test(id)) return gagal("TIDAK_DITEMUKAN", "Portofolio Mata Kuliah tidak ditemukan. Buka dari daftar portofolio.");
  try {
    await wajibLingkup({ jenis: "portofolioMk", id: Number(id) });
  } catch (galat) {
    if (galat instanceof GalatAksesDitolak) return gagal(galat.kode, galat.message);
    throw galat;
  }
  return akses;
}

/** UI-09: Portofolio Mata Kuliah per bagian templat (KF-PMK-02 s.d. 05). */
export default async function HalamanPortofolioMk({ params, searchParams }: PageProps<"/course-portfolios/[id]">) {
  const [{ id }, { bagian }] = await Promise.all([params, searchParams]);
  const akses = await aksesPortofolio(id);
  const data = akses.ok ? await ambilPortofolioMk(Number(id)) : null;
  const aktif: KunciBagian = BAGIAN.find((b) => b.kunci === bagian)?.kunci ?? "identitas";

  return (
    <Halaman
      judul="Portofolio Mata Kuliah"
      subjudul={data ? `${data.mataKuliah.kode} ${data.mataKuliah.nama} (${labelPeriode(data.periodeAkademik)})` : undefined}
      varian="polos"
    >
      {akses.ok && data ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card px-5 pt-5 shadow-card sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Status portofolio</span>
                <Badge variant={LENCANA_STATUS_PORTOFOLIO_MK[data.status].varian}>{LENCANA_STATUS_PORTOFOLIO_MK[data.status].label}</Badge>
                {data.status === "DIKUNCI" && data.dikunciPada && (
                  <span className="text-xs text-muted-foreground sm:text-sm">
                    pada {formatWaktu.format(data.dikunciPada)}
                    {data.pengunci && ` oleh ${data.pengunci.name}`}, hanya baca
                  </span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {/* KF-LAP-01, 03, 04, 05: PDF, XLSX, dan paket bukti ZIP dikelompokkan dalam satu menu. */}
                <MenuUnduhLaporan dasarJalur={`/api/reports/course-portfolios/${data.id}`} />
                {data.status === "DIKUNCI" && !data.periodeAkademik.ditutup && akses.data.jenis === "ADMIN" && (
                  <BukaKunciPortofolio portofolioMkId={data.id} maksAlasan={MAKS_ALASAN_BUKA_KUNCI} />
                )}
              </div>
            </div>
            {data.status === "DRAF" && !data.periodeAkademik.ditutup && akses.data.jenis === "KOORDINATOR" && (
              <SyaratKunci portofolioMkId={data.id} />
            )}
            <NavigasiBagianPortofolio dasarHref={`/course-portfolios/${data.id}`} bagian={BAGIAN} aktif={aktif} />
          </div>
          {aktif === "identitas" && <Identitas data={data} peran={akses.data} />}
          {aktif === "cpmk" && <DaftarCpmk data={data} />}
          {aktif === "penilaian" && <Penilaian data={data} peran={akses.data} />}
          {aktif === "analisis" && <Analisis data={data} peran={akses.data} />}
          {aktif === "cqi" && <Cqi data={data} peran={akses.data} />}
          {aktif === "dokumen" && <Dokumen data={data} />}
          {aktif === "tinjauan" && <Tinjauan data={data} peran={akses.data} />}
        </div>
      ) : (
        <AksesDitolak pesan={akses.ok ? "Portofolio Mata Kuliah tidak ditemukan. Buka dari daftar portofolio." : akses.pesan} />
      )}
    </Halaman>
  );
}

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioMk>>>;

/** KF-PMK-19: syarat penguncian SRS 8 dan tombol Kunci untuk Koordinator selama Draf. */
async function SyaratKunci({ portofolioMkId }: { portofolioMkId: number }) {
  const syarat = await daftarSyaratKunci(portofolioMkId);
  return syarat && <KunciPortofolio portofolioMkId={portofolioMkId} syarat={syarat} />;
}

function Kartu({ judul, id, keterangan, children }: { judul: string; id: string; keterangan?: ReactNode; children: ReactNode }) {
  return (
    <KartuBagian judul={judul} id={id} keterangan={keterangan}>
      {children}
    </KartuBagian>
  );
}

// --- Bagian 1: Identitas (KF-PMK-02) ----------------------------------------------------------

async function Identitas({ data, peran }: { data: Data; peran: PeranPengguna }) {
  // Dosen hanya membuka nilai kelas yang diampunya (SDD 9.2); peran lain membaca semua kelas.
  const { dosenId } = await ambilPeranAktif();
  const bolehBuka = (k: Data["kelas"][number]) => peran.jenis !== "DOSEN" || k.kelasDosen.some((p) => p.dosen.id === dosenId);
  // UI-11, KF-PMK-18: Koordinator memutuskan kelas berstatus Diajukan selama portofolio Draf dan periode terbuka.
  const bolehPutuskan = peran.jenis === "KOORDINATOR" && data.status === "DRAF" && !data.periodeAkademik.ditutup;
  const belumLengkap = new Map(
    bolehPutuskan
      ? await Promise.all(data.kelas.filter((k) => k.statusNilai === "DIAJUKAN").map(async (k) => [k.id, await belumLengkapKelas(k.id)] as const))
      : [],
  );
  const terverifikasi = data.kelas.filter((k) => k.statusNilai === "DIVERIFIKASI").length;
  const mk = data.mataKuliah;
  const info: [string, string][] = [
    ["Mata kuliah", mk.nama],
    ["Kode", mk.kode],
    ["Program studi", mk.kurikulum.prodi.nama],
    ["Fakultas", mk.kurikulum.prodi.fakultas.nama],
    ["Kurikulum", `${mk.kurikulum.kode} - ${mk.kurikulum.nama}`],
    ["Semester", `${mk.semesterKe} (${mk.sifat === "WAJIB" ? "wajib" : "pilihan"})`],
    ["SKS", String(mk.sks)],
    ["Periode akademik", labelPeriode(data.periodeAkademik) + (data.periodeAkademik.ditutup ? " (ditutup)" : "")],
    [
      "Koordinator Mata Kuliah",
      data.koordinator ? `${data.koordinator.nama}${data.koordinator.kode ? ` (${data.koordinator.kode})` : ""}` : "Belum ditetapkan",
    ],
  ];
  return (
    <>
      <Kartu judul="Identitas Mata Kuliah" id="judul-identitas">
        <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {info.map(([label, nilai]) => (
            <div key={label} className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-foreground">{nilai}</dd>
            </div>
          ))}
        </dl>
      </Kartu>
      <Kartu judul="Kelas dan dosen pengampu" id="judul-kelas">
        {data.kelas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada kelas pada periode ini.</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Nilai {terverifikasi} dari {data.kelas.length} kelas sudah diverifikasi Koordinator Mata Kuliah. Portofolio dapat dikunci setelah nilai
              semua kelas diverifikasi.
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table aria-label="Kelas dan dosen pengampu">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-4 py-3">Kelas</TableHead>
                    <TableHead className="px-4 py-3">Dosen pengampu</TableHead>
                    <TableHead className="px-4 py-3 text-right">Peserta aktif</TableHead>
                    <TableHead className="px-4 py-3">Status nilai</TableHead>
                    <TableHead className="px-4 py-3">
                      <span className="sr-only">Aksi</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.kelas.map((k) => (
                    <TableRow key={k.id}>
                      <TableCell className="px-4 py-3.5 align-top font-mono text-xs">{k.kodeKelas}</TableCell>
                      <TableCell className="px-4 py-3.5 align-top whitespace-normal">
                        {k.kelasDosen.length === 0 ? (
                          <span className="text-muted-foreground">Belum ada</span>
                        ) : (
                          <ul className="flex flex-col gap-1">
                            {k.kelasDosen.map((p) => (
                              <li key={p.dosen.kode ?? p.dosen.nama}>
                                {p.dosen.nama}
                                {p.dosen.kode && <span className="text-muted-foreground"> ({p.dosen.kode})</span>}
                                {p.peran === "ANGGOTA" && <span className="text-xs text-muted-foreground"> (anggota)</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-right align-top tabular-nums">{k._count.kelasMahasiswa}</TableCell>
                      <TableCell className="px-4 py-3.5 align-top">
                        <Badge variant={LENCANA_STATUS_NILAI_KELAS[k.statusNilai].varian}>{LENCANA_STATUS_NILAI_KELAS[k.statusNilai].label}</Badge>
                        {k.statusNilai === "DIKEMBALIKAN" && k.catatanPengembalian && (
                          <p className="mt-1.5 max-w-xs text-xs leading-relaxed whitespace-normal text-muted-foreground">
                            Catatan: {k.catatanPengembalian}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-end gap-2">
                          {bolehBuka(k) && (
                            <Link
                              href={`/course-portfolios/${data.id}/classes/${k.id}/grades`}
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                              aria-label={`Nilai kelas ${k.kodeKelas}`}
                            >
                              <ClipboardList aria-hidden="true" /> Nilai
                            </Link>
                          )}
                          {bolehPutuskan && k.statusNilai === "DIAJUKAN" && (
                            <KeputusanKelas kelasId={k.id} kodeKelas={k.kodeKelas} belumLengkap={belumLengkap.get(k.id) ?? null} />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Kartu>
    </>
  );
}

// --- Bagian 2: CPMK (KF-PMK-03) ---------------------------------------------------------------

const LABEL_KETERKAITAN = { DIUSULKAN: "diusulkan", DISETUJUI: null, DITOLAK: "ditolak" } as const;

function DaftarCpmk({ data }: { data: Data }) {
  // Metode asesmen diambil dari teknik penilaian komponen yang mengukur CPMK itu (KF-PMK-03).
  const asesmen = (cpmkId: number) => [...new Set(data.komponenPenilaian.filter((k) => k.cpmkId === cpmkId).map((k) => k.teknikAsesmen.nama))];
  return (
    <Kartu
      judul="Capaian Pembelajaran Mata Kuliah"
      id="judul-cpmk"
      keterangan="Keterkaitan CPL yang belum disetujui Kaprodi diberi keterangan dan tidak dihitung ke capaian CPL."
    >
      {data.mataKuliah.cpmk.length === 0 ? (
        <p className="text-sm text-muted-foreground">Mata kuliah ini belum memiliki CPMK aktif.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Daftar CPMK">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">Kode</TableHead>
                <TableHead className="px-4 py-3">Rumusan</TableHead>
                <TableHead className="px-4 py-3 text-right">Bobot</TableHead>
                <TableHead className="px-4 py-3">Keterkaitan CPL</TableHead>
                <TableHead className="px-4 py-3">Metode pembelajaran</TableHead>
                <TableHead className="px-4 py-3">Metode asesmen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.mataKuliah.cpmk.map((c) => {
                const metodeAsesmen = asesmen(c.id);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="px-4 py-3.5 align-top font-mono text-xs">{c.kode}</TableCell>
                    <TableCell className="max-w-md min-w-56 px-4 py-3.5 align-top whitespace-normal leading-relaxed">{c.rumusan}</TableCell>
                    <TableCell className="px-4 py-3.5 text-right align-top tabular-nums">{angka(c.bobot.toString())}%</TableCell>
                    <TableCell className="px-4 py-3.5 align-top">
                      {c.cpl.length === 0 ? (
                        <span className="text-muted-foreground">–</span>
                      ) : (
                        <ul className="flex flex-col gap-1 text-xs">
                          {c.cpl.map((k) => (
                            <li key={k.cpl.kode} className="whitespace-nowrap">
                              <span className="font-mono">{k.cpl.kode}</span> {angka(k.porsi.toString())}%
                              {LABEL_KETERKAITAN[k.status] && <span className="text-muted-foreground"> ({LABEL_KETERKAITAN[k.status]})</span>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                      {c.metodePembelajaran.length ? c.metodePembelajaran.map((m) => m.metodePembelajaran.nama).join(", ") : "–"}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top whitespace-normal leading-relaxed">
                      {metodeAsesmen.length ? metodeAsesmen.join(", ") : <span className="text-muted-foreground">Belum ada komponen</span>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </Kartu>
  );
}

// --- Bagian 3: Rencana Penilaian (KF-PMK-04, 05) ----------------------------------------------

async function Penilaian({ data, peran }: { data: Data; peran: PeranPengguna }) {
  const koordinator = peran.jenis === "KOORDINATOR";
  const terkunci = alasanRencanaTerkunci({ status: data.status, periode: data.periodeAkademik, kelas: data.kelas });
  const teknik = koordinator ? await daftarTeknikAsesmen() : [];

  // KF-PMK-05 dihitung di server; komponen pada CPMK nonaktif tidak dihitung ke CPMK aktif.
  const cpmk = data.mataKuliah.cpmk.map((c) => ({ id: c.id, kode: c.kode, bobot: keDesimal(c.bobot) }));
  const komponenAktif = data.komponenPenilaian.filter((k) => k.cpmk.aktif);
  const masalah = new Map(
    periksaBobotKomponen(
      cpmk,
      komponenAktif.map((k) => ({ cpmkId: k.cpmkId, bobot: keDesimal(k.bobot) })),
    ).map((m) => [m.cpmkId, m]),
  );
  const ringkasan: RingkasanCpmk[] = cpmk.map((c) => {
    const m = masalah.get(c.id);
    return {
      id: c.id,
      kode: c.kode,
      bobot: c.bobot.toString(),
      jumlahKomponen: jumlahkan(komponenAktif.filter((k) => k.cpmkId === c.id).map((k) => keDesimal(k.bobot))).toString(),
      masalah: !m
        ? null
        : m.jenis === "TANPA_KOMPONEN"
          ? "Belum diukur komponen mana pun."
          : `Jumlah bobot komponen harus ${angka(c.bobot.toString())}%.`,
    };
  });

  return (
    <>
      <RencanaPenilaian
        portofolioMkId={data.id}
        komponen={data.komponenPenilaian.map((k) => ({
          id: k.id,
          nama: k.nama,
          indikator: k.indikator,
          bobot: k.bobot.toString(),
          cpmkId: k.cpmkId,
          cpmk: k.cpmk.kode,
          cpmkNonaktif: !k.cpmk.aktif,
          teknikAsesmenId: k.teknikAsesmen.id,
          teknik: k.teknikAsesmen.nama,
          dinilai: k._count.nilaiKomponen > 0,
        }))}
        ringkasan={ringkasan}
        bolehUbah={koordinator && terkunci === null}
        alasanTerkunci={koordinator ? (terkunci?.message ?? null) : null}
        opsiCpmk={cpmk.map((c) => ({ id: c.id, kode: c.kode, bobot: c.bobot.toString() }))}
        opsiTeknik={teknik.map((t) => ({ id: t.id, nama: t.nama, aktif: t.aktif }))}
      />
      <Realisasi portofolioMkId={data.id} />
    </>
  );
}

// --- Capaian CPMK (KF-PMK-09, 10; AB-03 s.d. AB-05) -------------------------------------------

const KETERANGAN_CAPAIAN =
  "M adalah jumlah mahasiswa yang memiliki nilai CPMK, R̄ rata-rata nilai CPMK, dan P persentase mahasiswa dengan nilai CPMK minimal T.";

/** Sel persentase capaian: di bawah S diberi warna dan teks agar tidak bergantung pada warna saja (SRS 9.1). */
function SelPersen({ rekap, keterangan }: { rekap: RekapCpmk; keterangan: boolean }) {
  if (rekap.persenCapaian === null) return <span className="text-muted-foreground">–</span>;
  return (
    <span className={cn(rekap.tercapai === false && "font-medium text-destructive")}>
      {tampil(rekap.persenCapaian)}%{keterangan && rekap.tercapai === false && <span className="block text-xs font-normal">tidak tercapai</span>}
    </span>
  );
}

/** `keterangan = false` bila baris sudah memiliki kolom status bertulisan "Tidak tercapai". */
function SelRekap({ rekap, keterangan = true }: { rekap: RekapCpmk; keterangan?: boolean }) {
  return (
    <>
      <TableCell className="border-l border-border/60 px-3 py-3 text-right align-top tabular-nums">{rekap.jumlahMahasiswa}</TableCell>
      <TableCell className="px-3 py-3 text-right align-top tabular-nums">{rekap.rataRata === null ? "–" : tampil(rekap.rataRata)}</TableCell>
      <TableCell className="px-3 py-3 text-right align-top tabular-nums">
        <SelPersen rekap={rekap} keterangan={keterangan} />
      </TableCell>
    </>
  );
}

function ParameterCapaian({ batasNilai, standar }: { batasNilai: Decimal; standar: Decimal }) {
  return (
    <dl className="grid gap-3.5 sm:grid-cols-2">
      <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
        <dt className="text-xs text-muted-foreground">Batas nilai CPMK (T)</dt>
        <dd className="mt-0.5 text-sm font-medium">{tampil(batasNilai)}</dd>
      </div>
      <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
        <dt className="text-xs text-muted-foreground">Standar minimal capaian (S)</dt>
        <dd className="mt-0.5 text-sm font-medium">{tampil(standar)}%</dd>
      </div>
    </dl>
  );
}

/** Bagian 3, KF-PMK-09: realisasi penilaian per kelas dan gabungan seluruh kelas paralel. */
async function Realisasi({ portofolioMkId }: { portofolioMkId: number }) {
  const capaian = await ambilCapaianPortofolio(portofolioMkId);
  if (!capaian) return null;
  return (
    <Kartu
      judul="Realisasi penilaian"
      id="judul-realisasi"
      keterangan={`Dihitung dari nilai tersimpan seluruh kelas. ${KETERANGAN_CAPAIAN} T = ${tampil(capaian.batasNilai)}, S = ${tampil(capaian.standar)}%.`}
    >
      {capaian.baris.length === 0 ? (
        <p className="text-sm text-muted-foreground">Mata kuliah ini belum memiliki CPMK aktif.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label="Realisasi penilaian per kelas dan gabungan">
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead rowSpan={2} className="sticky left-0 z-20 min-w-28 bg-muted px-4 py-3 align-bottom">
                  CPMK
                </TableHead>
                {capaian.kelas.map((k) => (
                  <TableHead key={k.id} colSpan={3} scope="colgroup" className="border-l border-border px-3 py-2.5 text-center font-mono text-xs">
                    {k.kodeKelas}
                  </TableHead>
                ))}
                <TableHead colSpan={3} scope="colgroup" className="border-l border-border px-3 py-2.5 text-center">
                  Gabungan
                </TableHead>
              </TableRow>
              <TableRow>
                {[...capaian.kelas.map((k) => String(k.id)), "gabungan"].map((kunci) => (
                  <JudulRekap key={kunci} />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {capaian.baris.map((b) => (
                <TableRow key={b.cpmkId}>
                  <TableCell className="sticky left-0 z-10 bg-card px-4 py-3 align-top font-mono text-xs">{b.kode}</TableCell>
                  {b.perKelas.map((r, i) => (
                    <SelRekap key={capaian.kelas[i]!.id} rekap={r} />
                  ))}
                  <SelRekap rekap={b.gabungan} />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Kartu>
  );
}

function JudulRekap() {
  return (
    <>
      <TableHead className="border-l border-border px-3 py-2 text-right">M</TableHead>
      <TableHead className="px-3 py-2 text-right">R̄</TableHead>
      <TableHead className="px-3 py-2 text-right">P</TableHead>
    </>
  );
}

// --- Bagian 4: Analisis Capaian (KF-PMK-10, 11) -----------------------------------------------

async function Analisis({ data, peran }: { data: Data; peran: PeranPengguna }) {
  const [capaian, { dosenId }] = await Promise.all([ambilCapaianPortofolio(data.id), ambilPeranAktif()]);
  if (!capaian) return null;
  const tidakTercapai = capaian.baris.filter((b) => b.gabungan.tercapai === false).length;
  const semuaTerverifikasi = capaian.kelas.length > 0 && capaian.kelas.every((k) => k.statusNilai === "DIVERIFIKASI");
  // KF-PMK-11: dapat diubah selama portofolio Draf dan periode terbuka (keputusan pemilik produk, 6 Desember 2026).
  const terkunci = alasanAnalisisTerkunci({ statusPortofolio: data.status, periode: data.periodeAkademik });
  const koordinator = peran.jenis === "KOORDINATOR";
  const pengampu = (k: Data["kelas"][number]) => peran.jenis === "DOSEN" && k.kelasDosen.some((p) => p.dosen.id === dosenId);
  const indeksKelas = new Map(capaian.kelas.map((k, i) => [k.id, i]));
  return (
    <>
      <Kartu
        judul="Capaian CPMK"
        id="judul-analisis"
        keterangan={
          <>
            CPMK tercapai bila persentase capaian gabungan (P) paling sedikit sama dengan standar minimal capaian (S).
            {!semuaTerverifikasi && " Angka masih dapat berubah sampai nilai semua kelas diverifikasi."}
          </>
        }
      >
        <ParameterCapaian batasNilai={capaian.batasNilai} standar={capaian.standar} />
        {capaian.baris.length === 0 ? (
          <p className="text-sm text-muted-foreground">Mata kuliah ini belum memiliki CPMK aktif.</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table aria-label="Capaian CPMK gabungan seluruh kelas">
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-4 py-3">CPMK</TableHead>
                    <TableHead className="px-3 py-3 text-right">Bobot</TableHead>
                    <TableHead className="border-l border-border/60 px-3 py-3 text-right">M</TableHead>
                    <TableHead className="px-3 py-3 text-right">R̄</TableHead>
                    <TableHead className="px-3 py-3 text-right">P</TableHead>
                    <TableHead className="px-4 py-3">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {capaian.baris.map((b) => (
                    <TableRow key={b.cpmkId}>
                      <TableCell className="px-4 py-3 align-top font-mono text-xs">{b.kode}</TableCell>
                      <TableCell className="px-3 py-3 text-right align-top tabular-nums">{tampil(b.bobot)}%</TableCell>
                      <SelRekap rekap={b.gabungan} keterangan={false} />
                      <TableCell className="px-4 py-3 align-top">
                        {b.gabungan.tercapai === null ? (
                          <Badge variant="outline">Belum ada nilai</Badge>
                        ) : b.gabungan.tercapai ? (
                          <Badge variant="success">Tercapai</Badge>
                        ) : (
                          <Badge variant="destructive">Tidak tercapai</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
              {tidakTercapai > 0 && `${tidakTercapai} CPMK tidak tercapai. `}
              {KETERANGAN_CAPAIAN}
            </p>
          </>
        )}
      </Kartu>
      <Kartu
        judul="Analisis singkat mata kuliah"
        id="judul-analisis-mk"
        keterangan={
          tidakTercapai > 0 && data.status === "DRAF"
            ? "Ada CPMK yang tidak tercapai, sehingga analisis singkat wajib diisi sebelum portofolio dikunci (SRS 8)."
            : undefined
        }
      >
        {koordinator && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
        {koordinator && !terkunci ? (
          <SuntingAnalisis
            jenis="mk"
            id={data.id}
            label="Analisis singkat"
            nilaiAwal={data.analisisSingkat}
            maks={MAKS_ANALISIS_MK}
            petunjuk="Ringkas capaian CPMK seluruh kelas, penyebab CPMK yang tidak tercapai, dan hal yang perlu diperbaiki."
          />
        ) : (
          <TeksAnalisis teks={data.analisisSingkat} />
        )}
      </Kartu>
      <Kartu
        judul="Catatan analisis kelas"
        id="judul-catatan-kelas"
        keterangan={`Ditulis dosen pengampu tiap kelas.${terkunci && peran.jenis === "DOSEN" ? ` ${terkunci.message}` : ""}`}
      >
        {data.kelas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada kelas pada periode ini.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {data.kelas.map((k) => {
              const i = indeksKelas.get(k.id);
              return (
                <li key={k.id} className="flex flex-col gap-2.5 py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <h3 className="font-mono text-sm font-medium">{k.kodeKelas}</h3>
                    <span className="text-sm text-muted-foreground">
                      {k.kelasDosen.length ? k.kelasDosen.map((p) => p.dosen.nama).join(", ") : "Belum ada dosen pengampu"}
                    </span>
                  </div>
                  {i !== undefined && capaian.baris.length > 0 && (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>P kelas ini:</span>
                      {capaian.baris.map((b) => {
                        const r = b.perKelas[i]!;
                        return (
                          <span key={b.cpmkId}>
                            <span className="font-mono">{b.kode}</span>{" "}
                            {r.persenCapaian === null ? (
                              "belum ada nilai"
                            ) : (
                              <span className={cn(r.tercapai === false && "font-medium text-destructive")}>
                                {tampil(r.persenCapaian)}%{r.tercapai === false && " (tidak tercapai)"}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </p>
                  )}
                  {pengampu(k) && !terkunci ? (
                    <SuntingAnalisis
                      jenis="kelas"
                      id={k.id}
                      label={`Catatan analisis kelas ${k.kodeKelas}`}
                      nilaiAwal={k.catatanAnalisis}
                      maks={MAKS_CATATAN_KELAS}
                      petunjuk="Misalnya kendala pembelajaran di kelas ini dan penyebab CPMK yang tidak tercapai."
                    />
                  ) : (
                    <TeksAnalisis teks={k.catatanAnalisis} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Kartu>
    </>
  );
}

function TeksAnalisis({ teks }: { teks: string | null }) {
  return teks ? <p className="text-sm whitespace-pre-line">{teks}</p> : <p className="text-sm text-muted-foreground">Belum diisi.</p>;
}

// --- Bagian 5: Tindak Lanjut dan CQI (KF-PMK-12, 13, 14) --------------------------------------

async function Cqi({ data, peran }: { data: Data; peran: PeranPengguna }) {
  const [capaian, cqi, sebelumnya] = await Promise.all([ambilCapaianPortofolio(data.id), daftarCqiMk(data.id), daftarCqiSebelumnya(data.id)]);
  if (!capaian) return null;
  // KF-PMK-12: dapat diubah selama portofolio Draf dan periode terbuka (keputusan pemilik produk, 6 Desember 2026).
  const terkunci = alasanAnalisisTerkunci({ statusPortofolio: data.status, periode: data.periodeAkademik }, "rencana CQI-nya");
  const koordinator = peran.jenis === "KOORDINATOR";
  const statusCpmk = new Map(capaian.baris.map((b) => [b.cpmkId, b.gabungan.tercapai]));
  const tidakTercapai = capaian.baris.filter((b) => b.gabungan.tercapai === false).map((b) => ({ id: b.cpmkId, kode: b.kode }));
  // Baris CQI untuk CPMK yang kemudian tercapai tidak dihapus otomatis, melainkan diberi keterangan.
  const keadaan = (c: (typeof cqi)[number]) =>
    c.cpmk && !c.cpmk.aktif
      ? "CPMK ini sudah nonaktif."
      : c.cpmkId !== null && statusCpmk.get(c.cpmkId) === true
        ? "CPMK ini sekarang tercapai. Hapus baris ini bila rencana perbaikan tidak lagi diperlukan."
        : null;
  // KF-PMK-14: baris lanjutan rencana periode sebelumnya diberi keterangan asalnya.
  const keterangan = (c: (typeof cqi)[number]) =>
    [c.cqiAsal && `Lanjutan rencana CQI ${labelPeriode(c.cqiAsal.portofolioMk.periodeAkademik)}.`, keadaan(c)].filter(Boolean).join(" ") || null;
  return (
    <>
      {sebelumnya && (
        <Kartu
          judul={`Tindak Lanjut CQI Periode Sebelumnya (${labelPeriode(sebelumnya.sumber.periodeAkademik)})`}
          id="judul-cqi-sebelumnya"
          keterangan={
            <>
              Rencana CQI dari{" "}
              <Link href={`/course-portfolios/${sebelumnya.sumber.id}?bagian=cqi`} className="text-primary underline-offset-4 hover:underline">
                Portofolio Mata Kuliah Dikunci {labelPeriode(sebelumnya.sumber.periodeAkademik)}
              </Link>
              . Koordinator mencatat status dan hasil tindak lanjutnya di sini; rencana yang belum tuntas dapat dilanjutkan ke Rencana CQI periode ini.
              Pembaruan ini tidak menjadi syarat penguncian.
            </>
          }
        >
          <CqiSebelumnya
            portofolioMkId={data.id}
            periode={labelPeriode(sebelumnya.sumber.periodeAkademik)}
            baris={sebelumnya.baris.map((b) => ({
              id: b.id,
              kodeCpmk: b.cpmk?.kode ?? null,
              masalah: b.masalah,
              rencanaPerbaikan: b.rencanaPerbaikan,
              penanggungJawab: b.penanggungJawab,
              jadwalImplementasi: b.jadwalImplementasi,
              status: b.status,
              catatan: b.catatanTindakLanjut,
              dilanjutkan: b.tindakLanjut.length > 0,
              versi: b.diubahPada.toISOString(),
            }))}
            bolehUbah={koordinator && terkunci === null}
            maksTeks={MAKS_TEKS_CQI}
          />
        </Kartu>
      )}
      <Kartu
        judul="Rencana CQI"
        id="judul-cqi"
        keterangan={
          <>
            Rencana perbaikan berkelanjutan berisi masalah, rencana perbaikan, penanggung jawab, dan jadwal implementasi.
            {capaian.kelas.some((k) => k.statusNilai !== "DIVERIFIKASI") &&
              " Status tercapai CPMK masih dapat berubah sampai nilai semua kelas diverifikasi."}
          </>
        }
      >
        {koordinator && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
        <RencanaCqi
          portofolioMkId={data.id}
          baris={cqi.map((c) => ({
            id: c.id,
            cpmkId: c.cpmkId,
            kodeCpmk: c.cpmk?.kode ?? null,
            keterangan: keterangan(c),
            masalah: c.masalah,
            rencanaPerbaikan: c.rencanaPerbaikan,
            penanggungJawab: c.penanggungJawab,
            jadwalImplementasi: c.jadwalImplementasi,
            versi: c.diubahPada.toISOString(),
          }))}
          draf={draftCqiTidakTercapai(tidakTercapai, cqi)}
          opsiCpmk={data.mataKuliah.cpmk.map((c) => ({ id: c.id, kode: c.kode }))}
          bolehUbah={koordinator && terkunci === null}
          maksTeks={MAKS_TEKS_CQI}
        />
      </Kartu>
    </>
  );
}

// --- Bagian 6: Dokumen Pendukung (KF-PMK-15, KF-PDK-06, 07) --------------------------------------

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_WAKTU });

async function Dokumen({ data }: { data: Data }) {
  const [{ jenis, dokumen }, peran] = await Promise.all([daftarDokumenMk(data.id), ambilPeranDokumen(data.id)]);
  // Unggah dan hapus hanya selama portofolio Draf dan periode terbuka (KF-PDK-07).
  const terkunci = alasanAnalisisTerkunci({ statusPortofolio: data.status, periode: data.periodeAkademik }, "dokumennya");
  const kelasSaya = peran?.jenis === "DOSEN" ? data.kelas.filter((k) => peran.kelasDiampu.has(k.id)) : [];
  const opsiKelas =
    peran?.jenis === "KOORDINATOR"
      ? [{ nilai: TINGKAT_MK, label: "Tingkat mata kuliah" }, ...data.kelas.map((k) => ({ nilai: String(k.id), label: k.kodeKelas }))]
      : kelasSaya.map((k) => ({ nilai: String(k.id), label: k.kodeKelas }));
  const belumAda = jenisWajibBelumAda(jenis, dokumen);
  return (
    <Kartu
      judul="Dokumen Pendukung"
      id="judul-dokumen"
      keterangan="Daftar periksa dokumen tingkat mata kuliah. Jenis wajib terpenuhi bila paling sedikit satu berkas terunggah, baik untuk tingkat mata kuliah maupun salah satu kelas."
    >
      {belumAda.length > 0 && (
        <p className="rounded-xl border border-dashed border-destructive/50 px-4 py-3 text-sm leading-relaxed">
          Dokumen wajib yang belum diunggah: {belumAda.map((j) => j.nama).join(", ")}. Portofolio baru dapat dikunci setelah semua dokumen wajib
          terunggah (SRS 8).
        </p>
      )}
      {peran && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
      <DokumenPendukung
        pemilik={{ bidang: "portofolioMkId", id: data.id }}
        keteranganBangkitan="Dibuat otomatis oleh Sistem saat portofolio dikunci."
        jenis={jenis.map((j) => ({
          id: j.id,
          nama: j.nama,
          wajib: j.wajib,
          dibangkitkanSistem: j.dibangkitkanSistem,
          dokumen: dokumen
            .filter((d) => d.jenisDokumenId === j.id)
            .map((d) => ({
              id: d.id,
              namaBerkas: d.namaBerkas,
              ukuran: labelUkuran(d.ukuranBita),
              lokasi: d.kelas ? `Kelas ${d.kelas.kodeKelas}` : "Tingkat mata kuliah",
              pengunggah: d.pengunggah.name,
              diunggahPada: formatWaktu.format(d.dibuatPada),
              // KF-PDK-07: Koordinator menghapus berkas mana pun, dosen hanya unggahannya sendiri, selama Draf.
              bolehHapus: terkunci === null && peran !== null && bolehHapusDokumen(peran, d),
            })),
        }))}
        opsiKelas={opsiKelas}
        bolehUnggah={terkunci === null && (peran?.jenis === "KOORDINATOR" || kelasSaya.length > 0)}
      />
    </Kartu>
  );
}

// --- Catatan tinjauan (KF-PDK-05) -------------------------------------------------------------

async function Tinjauan({ data, peran }: { data: Data; peran: PeranPengguna }) {
  const catatan = await daftarCatatanTinjauan({ portofolioMkId: data.id });
  return (
    <Kartu judul="Catatan Tinjauan" id="judul-tinjauan">
      <CatatanTinjauan
        catatan={catatan.map((c) => ({ ...c, waktu: formatWaktu.format(c.dibuatPada), waktuIso: c.dibuatPada.toISOString() }))}
        bolehTulis={PERAN_TINJAUAN.includes(peran.jenis)}
        aksi={tulisCatatanTinjauanMk}
        namaPemilik="portofolioMkId"
        idPemilik={data.id}
        maksIsi={MAKS_CATATAN_TINJAUAN}
      />
    </Kartu>
  );
}
