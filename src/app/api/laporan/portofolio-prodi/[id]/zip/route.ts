import { lampiran } from "@/lib/dokumen";
import { gagal } from "@/lib/hasil-aksi";
import { responsGalatAkses } from "@/server/akses/galat";
import { wajibLingkup, wajibPeran } from "@/server/akses/peran";
import { alirkanPaket, isiPaketProdi, MIME_ZIP } from "@/server/laporan/paket-zip";

/*
 * GET /api/laporan/portofolio-prodi/[id]/zip — paket bukti ZIP Portofolio Program Studi (KF-LAP-05; SDD 10.3) untuk
 * Admin, Penjamin Mutu, dan Kaprodi dalam lingkup portofolio (SDD 9.3). Berkas milik Portofolio Mata Kuliah tidak
 * dimuat.
 */

const TIDAK_DITEMUKAN = "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/laporan/portofolio-prodi/[id]/zip">) {
  const { id } = await params;
  try {
    await wajibPeran(["ADMIN", "PENJAMIN_MUTU", "KAPRODI"]);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioProdiId = Number(id);
    await wajibLingkup({ jenis: "portofolioProdi", id: portofolioProdiId });

    const isi = await isiPaketProdi(portofolioProdiId);
    if (!isi) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    return new Response(alirkanPaket(isi), {
      headers: { "Content-Type": MIME_ZIP, "Content-Disposition": lampiran(isi.namaArsip), "Cache-Control": "private, no-store" },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
