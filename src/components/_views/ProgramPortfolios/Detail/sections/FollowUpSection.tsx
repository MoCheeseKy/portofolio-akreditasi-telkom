import type { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";
import { daftarCqiProdi, drafCqiBelumTercapai, MAKS_TEKS_CQI_PRODI } from "@/server/modules/portfolios/program/cqi";
import { ambilRekapCpl } from "@/server/modules/portfolios/program/recap";
import { RencanaPerbaikan } from "./ImprovementPlan";
import { Kartu } from "./CplRecap";

/*
 * Bagian 6 Portofolio Program Studi: Tindak Lanjut dan Rencana Perbaikan (KF-PPS-11, 12). Status CPL dibaca
 * dari rekapitulasi bagian 4; Kaprodi mengubah baris selama Draf dan periode pelaporan terbuka, sedangkan status
 * dan catatan tindak lanjut dapat diperbarui kapan saja, termasuk setelah Final (keputusan pemilik produk).
 */

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioProdi>>>;

export async function TindakLanjut({ data, bolehUbah }: { data: Data; bolehUbah: boolean }) {
  const [hasil, cqi] = await Promise.all([ambilRekapCpl(data.id), daftarCqiProdi(data.id)]);
  if (!hasil) return null;
  const terkunci = alasanPortofolioProdiTerkunci({ status: data.status, periode: data.periodeAkademik }, "isi rencana perbaikannya");
  const statusCpl = new Map(hasil.rekap.map((r) => [r.cpl.id, r.tercapai]));
  const belumTercapai = hasil.rekap.filter((r) => r.tercapai === false).map((r) => ({ id: r.cpl.id, kode: r.cpl.kode }));
  // Baris untuk CPL yang kemudian tercapai tidak dihapus otomatis, melainkan diberi keterangan.
  const keterangan = (c: (typeof cqi)[number]) =>
    !c.cpl.aktif
      ? "CPL ini sudah nonaktif."
      : statusCpl.get(c.cplId) === true
        ? "CPL ini sekarang tercapai. Hapus baris ini bila rencana perbaikan tidak lagi diperlukan."
        : statusCpl.get(c.cplId) === null
          ? "CPL ini sekarang belum diukur."
          : null;

  return (
    <Kartu
      judul="Tindak Lanjut dan Rencana Perbaikan"
      id="judul-tindak-lanjut"
      keterangan="Rencana perbaikan untuk tahun ajaran berikutnya berisi CPL, masalah utama, rencana tindakan, penanggung jawab, dan waktu pelaksanaan."
    >
      {bolehUbah && terkunci && (
        <p className="text-sm text-muted-foreground">{terkunci.message} Status dan catatan tindak lanjut setiap baris tetap dapat diperbarui.</p>
      )}
      <RencanaPerbaikan
        portofolioProdiId={data.id}
        baris={cqi.map((c) => ({
          id: c.id,
          cplId: c.cplId,
          kodeCpl: c.cpl.kode,
          keterangan: keterangan(c),
          masalahUtama: c.masalahUtama,
          rencanaTindakan: c.rencanaTindakan,
          penanggungJawab: c.penanggungJawab,
          waktuPelaksanaan: c.waktuPelaksanaan,
          status: c.status,
          catatanTindakLanjut: c.catatanTindakLanjut,
          versi: c.diubahPada.toISOString(),
        }))}
        draf={drafCqiBelumTercapai(belumTercapai, cqi, hasil.standar)}
        opsiCpl={data.cpl.map((c) => ({ id: c.id, kode: c.kode }))}
        bolehUbah={bolehUbah && terkunci === null}
        bolehTindakLanjut={bolehUbah}
        maksTeks={MAKS_TEKS_CQI_PRODI}
      />
    </Kartu>
  );
}
