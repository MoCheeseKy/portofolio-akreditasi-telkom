import { lampiran } from "@/lib/documents";
import { gagal } from "@/lib/action-result";
import { JENIS_PERAN } from "@/lib/roles";
import { responsGalatAkses } from "@/server/access/errors";
import { wajibLingkup, wajibPeran } from "@/server/access/roles";
import { eksporXlsxMk, MIME_XLSX } from "@/server/reports/export-xlsx";

/*
 * GET /api/reports/course-portfolios/[id]/xlsx — ekspor XLSX Portofolio Mata Kuliah (KF-LAP-04; SDD 10.3) untuk semua
 * peran dalam lingkup portofolio (SDD 9.3). Selalu disusun saat diminta: dari salinan beku bila Dikunci, dari
 * data terkini bila Draf.
 */

const TIDAK_DITEMUKAN = "Portofolio Mata Kuliah tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/course-portfolios/[id]/xlsx">) {
  const { id } = await params;
  try {
    await wajibPeran(JENIS_PERAN);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioMkId = Number(id);
    await wajibLingkup({ jenis: "portofolioMk", id: portofolioMkId });

    const berkas = await eksporXlsxMk(portofolioMkId);
    if (!berkas) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    return new Response(berkas.isi, {
      headers: { "Content-Type": MIME_XLSX, "Content-Disposition": lampiran(berkas.nama), "Cache-Control": "private, no-store" },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
