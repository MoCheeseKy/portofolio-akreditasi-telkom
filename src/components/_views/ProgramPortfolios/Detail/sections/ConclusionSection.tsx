import { susunKesimpulan } from "@/lib/calculations";
import { MAKS_ANALISIS_PRODI } from "@/server/modules/portfolios/program/analysis";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";
import type { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { ambilRekapCpl } from "@/server/modules/portfolios/program/recap";
import { Kartu } from "./CplRecap";
import { SuntingKesimpulanProdi } from "./EditProgramAnalysis";

/*
 * Bagian 7 Portofolio Program Studi: Kesimpulan Umum (KF-PPS-13, AB-13). Kalimat dibangkitkan dari
 * rekapitulasi bagian 4 setiap kali dibaca; yang tersimpan adalah teks yang sudah disunting Kaprodi.
 */

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioProdi>>>;

export async function Kesimpulan({ data, bolehUbah }: { data: Data; bolehUbah: boolean }) {
  const hasil = await ambilRekapCpl(data.id);
  if (!hasil) return null;
  const diukur = hasil.rekap.filter((r) => r.tercapai !== null);
  const bangkitan = susunKesimpulan(diukur.length, diukur.filter((r) => r.tercapai).length, hasil.standar);
  const belumDiukur = hasil.rekap.length - diukur.length;
  const terkunci = alasanPortofolioProdiTerkunci({ status: data.status, periode: data.periodeAkademik }, "kesimpulannya");
  const berbeda = data.kesimpulan !== null && data.kesimpulan.trim() !== bangkitan;

  return (
    <Kartu
      judul="Kesimpulan Umum"
      id="judul-kesimpulan"
      keterangan="Kalimat dibangkitkan dari rekapitulasi bagian 4 (AB-13) dan dapat disunting Kaprodi. Kesimpulan wajib terisi sebelum portofolio difinalkan."
    >
      <div className="flex flex-col gap-1 rounded-lg bg-muted/50 p-4">
        <p className="text-xs font-medium text-muted-foreground">Kalimat bangkitan Sistem saat ini</p>
        <p className="text-sm">{bangkitan}</p>
        {belumDiukur > 0 && (
          <p className="text-xs text-muted-foreground">{belumDiukur} CPL belum diukur sehingga tidak dihitung dalam kalimat ini.</p>
        )}
      </div>
      {berbeda && (
        <p className="text-sm text-muted-foreground">
          Kesimpulan tersimpan berbeda dari kalimat bangkitan di atas, karena sudah disunting atau karena rekapitulasi berubah sejak disimpan.
          Pastikan angkanya masih sesuai.
        </p>
      )}
      {bolehUbah && !terkunci ? (
        <SuntingKesimpulanProdi
          portofolioProdiId={data.id}
          label="Kesimpulan umum"
          nilaiAwal={data.kesimpulan}
          maks={MAKS_ANALISIS_PRODI}
          usulan={bangkitan}
          petunjuk={data.kesimpulan ? undefined : "Kalimat bangkitan sudah diisikan dan belum tersimpan. Sunting bila perlu, lalu simpan."}
        />
      ) : (
        <div className="flex flex-col gap-1">
          {bolehUbah && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
          <p className="text-sm font-medium">Kesimpulan umum</p>
          {data.kesimpulan ? (
            <p className="text-sm whitespace-pre-line">{data.kesimpulan}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Belum disimpan oleh Kaprodi.</p>
          )}
        </div>
      )}
    </Kartu>
  );
}
