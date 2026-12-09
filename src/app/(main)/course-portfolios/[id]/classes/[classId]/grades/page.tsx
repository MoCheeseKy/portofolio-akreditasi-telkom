import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { gagal, type HasilAksi } from "@/lib/action-result";
import type { JenisPeran } from "@/lib/constants/roles";
import { labelPeriode } from "@/lib/format/periods";
import { LENCANA_STATUS_NILAI_KELAS } from "@/lib/constants/portfolios";
import { AksesDitolak as GalatAksesDitolak } from "@/server/shared/errors";
import type { PeranPengguna } from "@/server/security/access/scope";
import { cekPeran, wajibLingkup } from "@/server/security/access/roles";
import { alasanNilaiTerkunci, ambilTabelNilai } from "@/server/modules/portfolios/grades/class-grades";
import { alasanTidakDapatDiputuskan, belumLengkapKelas, syaratAjukanKelas } from "@/server/modules/portfolios/course/assessment/class-status";
import { KeputusanKelas } from "@/components/_views/CoursePortfolios/Detail/sections/ClassDecision";
import { AjukanKelas } from "@/components/_views/CoursePortfolios/ClassGrades/SubmitClassDialog";
import { PenyediaPerubahan } from "@/components/_views/CoursePortfolios/ClassGrades/UnsavedChangesContext";
import { TabelNilai } from "@/components/_views/CoursePortfolios/ClassGrades/GradesTable";

export const metadata: Metadata = { title: "Nilai Kelas" };

const PERAN: readonly JenisPeran[] = ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"];
const PESAN_TIDAK_DITEMUKAN = "Kelas tidak ditemukan pada portofolio ini. Buka dari bagian Identitas portofolio.";

/** SDD 9.2: Dosen hanya kelas yang diampunya; peran lain menurut lingkupnya (baca, SDD 9.3). */
async function aksesKelas(kelasId: string): Promise<HasilAksi<PeranPengguna>> {
  const akses = await cekPeran(PERAN);
  if (!akses.ok) return akses;
  if (!/^\d{1,9}$/.test(kelasId)) return gagal("TIDAK_DITEMUKAN", PESAN_TIDAK_DITEMUKAN);
  try {
    await wajibLingkup({ jenis: "kelas", id: Number(kelasId) });
  } catch (galat) {
    if (galat instanceof GalatAksesDitolak) return gagal(galat.kode, galat.message);
    throw galat;
  }
  return akses;
}

/** Ringkasan isi tabel (FNV-1a) sebagai `key`, agar tabel dipasang ulang setelah nilai tersimpan berubah. */
function ringkas(teks: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < teks.length; i++) h = Math.imul(h ^ teks.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** UI-10: input nilai kelas, tabel mahasiswa × komponen (KF-PMK-06, 07). */
export default async function HalamanNilaiKelas({ params }: PageProps<"/course-portfolios/[id]/classes/[classId]/grades">) {
  const { id, classId: kelasId } = await params;
  const akses = await aksesKelas(kelasId);
  const data = akses.ok ? await ambilTabelNilai(Number(kelasId)) : null;
  const cocok = data !== null && String(data.portofolio?.id) === id;

  return (
    <Halaman
      judul="Nilai Kelas"
      subjudul={
        cocok ? `${data.mataKuliah.kode} ${data.mataKuliah.nama} · Kelas ${data.kelas.kodeKelas} · ${labelPeriode(data.keadaan.periode)}` : undefined
      }
      varian="polos"
    >
      {akses.ok && cocok ? (
        <Isi data={data} peran={akses.data} portofolioId={id} />
      ) : (
        <AksesDitolak pesan={akses.ok ? PESAN_TIDAK_DITEMUKAN : akses.pesan} />
      )}
    </Halaman>
  );
}

type Data = NonNullable<Awaited<ReturnType<typeof ambilTabelNilai>>>;

async function Isi({ data, peran, portofolioId }: { data: Data; peran: PeranPengguna; portofolioId: string }) {
  const dosen = peran.jenis === "DOSEN";
  const terkunci = alasanNilaiTerkunci(data.keadaan);
  // KF-PMK-17: Dosen mengajukan selama nilai dapat diubah; KF-PMK-18: Koordinator memutuskan kelas berstatus Diajukan.
  const syarat = dosen && terkunci === null ? await syaratAjukanKelas(data.kelas.id) : null;
  const putuskan = peran.jenis === "KOORDINATOR" && alasanTidakDapatDiputuskan(data.keadaan) === null;
  const belumLengkap = putuskan ? await belumLengkapKelas(data.kelas.id) : null;
  const bolehUbah = dosen && terkunci === null && data.komponen.length > 0;
  const status = LENCANA_STATUS_NILAI_KELAS[data.kelas.statusNilai];
  const tersimpan = Object.fromEntries(data.nilai.map((n) => [`${n.kelasMahasiswaId}:${n.komponenPenilaianId}`, n.nilai.toString()]));
  const aktif = data.kelasMahasiswa.filter((p) => p.status === "AKTIF");
  const idKomponen = new Set(data.komponen.map((k) => k.id));
  const terisi = data.nilai.filter((n) => idKomponen.has(n.komponenPenilaianId) && aktif.some((p) => p.id === n.kelasMahasiswaId)).length;
  const versi = ringkas(
    Object.entries(tersimpan)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join(";") + `|${data.kelas.statusNilai}`,
  );

  return (
    <PenyediaPerubahan>
      <div className="flex flex-col gap-6">
        <div>
          <Link href={`/course-portfolios/${portofolioId}?bagian=identitas`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            <ArrowLeft aria-hidden="true" /> Kembali ke portofolio
          </Link>
        </div>
        <section className="grid gap-4 rounded-xl bg-card p-5 shadow-sm sm:grid-cols-4" aria-label="Ringkasan kelas">
          <Info label="Status nilai">
            <Badge variant={status.varian}>{status.label}</Badge>
          </Info>
          <Info label="Dosen pengampu">{data.kelasDosen.map((p) => p.dosen.nama).join(", ") || "–"}</Info>
          <Info label="Peserta aktif">{`${aktif.length} dari ${data.kelasMahasiswa.length}`}</Info>
          <Info label="Sel terisi">{`${terisi} dari ${aktif.length * data.komponen.length}`}</Info>
        </section>

        {data.kelas.statusNilai === "DIKEMBALIKAN" && data.kelas.catatanPengembalian && (
          <Alert variant="destructive">
            <AlertDescription>Catatan pengembalian dari Koordinator: {data.kelas.catatanPengembalian}</AlertDescription>
          </Alert>
        )}
        {dosen && terkunci && (
          <Alert>
            <AlertDescription>{terkunci.message}</AlertDescription>
          </Alert>
        )}
        {!dosen && (
          <Alert>
            <AlertDescription>Nilai hanya dapat diubah dosen pengampu kelas ini melalui peran Dosen Pengampu.</AlertDescription>
          </Alert>
        )}
        {putuskan && (
          <section aria-labelledby="judul-keputusan" className="flex flex-col gap-3 rounded-xl bg-card p-5 shadow-sm">
            <div>
              <h2 id="judul-keputusan" className="type-subtitle-2-semibold">
                Verifikasi nilai kelas
              </h2>
              <p className="text-sm text-muted-foreground">
                Periksa nilai di bawah, lalu verifikasi, atau kembalikan ke dosen pengampu beserta catatan perbaikan.
              </p>
            </div>
            <KeputusanKelas kelasId={data.kelas.id} kodeKelas={data.kelas.kodeKelas} belumLengkap={belumLengkap} ukuran="default" />
          </section>
        )}

        <section aria-labelledby="judul-nilai" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
          <h2 id="judul-nilai" className="type-subtitle-2-semibold">
            Nilai per komponen
          </h2>
          {data.komponen.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Rencana penilaian belum disusun Koordinator Mata Kuliah, sehingga belum ada kolom nilai.
            </p>
          ) : data.kelasMahasiswa.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Kelas ini belum memiliki peserta.
            </p>
          ) : (
            <TabelNilai
              key={data.kelas.statusNilai}
              kelasId={data.kelas.id}
              versi={versi}
              bolehUbah={bolehUbah}
              komponen={data.komponen.map((k) => ({ id: k.id, nama: k.nama, cpmk: k.cpmk.kode, bobot: k.bobot.toString() }))}
              peserta={data.kelasMahasiswa.map((p) => ({ id: p.id, nim: p.mahasiswa.nim, nama: p.mahasiswa.nama, mundur: p.status !== "AKTIF" }))}
              tersimpan={tersimpan}
            />
          )}
        </section>

        {syarat && (
          <AjukanKelas kelasId={data.kelas.id} kodeKelas={data.kelas.kodeKelas} syarat={syarat} ulang={data.kelas.statusNilai === "DIKEMBALIKAN"} />
        )}
      </div>
    </PenyediaPerubahan>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}
