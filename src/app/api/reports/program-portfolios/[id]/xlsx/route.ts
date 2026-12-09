import { lampiran } from "@/server/shared/http";
import { gagal } from "@/lib/action-result";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { eksporXlsxProdi, MIME_XLSX } from "@/server/reports/xlsx/export";

/*
 * GET /api/reports/program-portfolios/[id]/xlsx — ekspor XLSX Portofolio Program Studi (KF-LAP-04; SDD 10.3) untuk
 * Admin, Penjamin Mutu, dan Kaprodi dalam lingkup portofolio (SDD 9.3).
 */

const TIDAK_DITEMUKAN = "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/program-portfolios/[id]/xlsx">) {
  const { id } = await params;
  try {
    await wajibPeran(["ADMIN", "PENJAMIN_MUTU", "KAPRODI"]);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioProdiId = Number(id);
    await wajibLingkup({ jenis: "portofolioProdi", id: portofolioProdiId });

    const berkas = await eksporXlsxProdi(portofolioProdiId);
    if (!berkas) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    return new Response(berkas.isi, {
      headers: { "Content-Type": MIME_XLSX, "Content-Disposition": lampiran(berkas.nama), "Cache-Control": "private, no-store" },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
