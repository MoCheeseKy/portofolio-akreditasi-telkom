import { lampiran } from "@/server/shared/http";
import { gagal } from "@/lib/action-result";
import { JENIS_PERAN } from "@/lib/constants/roles";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { alirkanPaket, isiPaketMk, MIME_ZIP } from "@/server/reports/zip/zip-package";

/*
 * GET /api/reports/course-portfolios/[id]/zip — paket bukti ZIP Portofolio Mata Kuliah (KF-LAP-05; SDD 10.3) untuk
 * semua peran dalam lingkup portofolio (SDD 9.3): PDF portofolio dan seluruh dokumennya per jenis.
 */

const TIDAK_DITEMUKAN = "Portofolio Mata Kuliah tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/course-portfolios/[id]/zip">) {
  const { id } = await params;
  try {
    await wajibPeran(JENIS_PERAN);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioMkId = Number(id);
    await wajibLingkup({ jenis: "portofolioMk", id: portofolioMkId });

    const isi = await isiPaketMk(portofolioMkId);
    if (!isi) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    return new Response(alirkanPaket(isi), {
      headers: { "Content-Type": MIME_ZIP, "Content-Disposition": lampiran(isi.namaArsip), "Cache-Control": "private, no-store" },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
