import { lampiran } from "@/server/shared/http";
import { gagal } from "@/lib/action-result";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { alirkanPaket, isiPaketProdi, MIME_ZIP } from "@/server/reports/zip/zip-package";

/*
 * GET /api/reports/program-portfolios/[id]/zip — paket bukti ZIP Portofolio Program Studi (KF-LAP-05; SDD 10.3) untuk
 * Admin, Penjamin Mutu, dan Kaprodi dalam lingkup portofolio (SDD 9.3). Berkas milik Portofolio Mata Kuliah tidak
 * dimuat.
 */

const TIDAK_DITEMUKAN = "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/program-portfolios/[id]/zip">) {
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
