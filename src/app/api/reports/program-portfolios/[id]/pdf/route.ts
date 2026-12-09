import { lampiran } from "@/server/shared/http";
import { prisma } from "@/server/infra/db";
import { gagal } from "@/lib/action-result";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { JENIS_PDF_PORTOFOLIO_PRODI, muatDataPdfPortofolioProdi } from "@/server/reports/pdf/program-portfolio-data";
import { buatPdfPortofolioProdi, namaBerkasPdfProdi } from "@/server/reports/pdf/program-portfolio";

/*
 * GET /api/reports/program-portfolios/[id]/pdf — PDF Portofolio Program Studi (KF-LAP-02, 03; SDD 10.3) untuk Admin,
 * Penjamin Mutu, dan Kaprodi dalam lingkup portofolio (SDD 9.3). Portofolio Final dilayani dari berkas yang disimpan
 * saat finalisasi (KNF-10); portofolio Draf, atau Final sebelum fitur ini ada, dibangkitkan saat diminta.
 */

const TIDAK_DITEMUKAN = "Portofolio Program Studi tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/program-portfolios/[id]/pdf">) {
  const { id } = await params;
  try {
    await wajibPeran(["ADMIN", "PENJAMIN_MUTU", "KAPRODI"]);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioProdiId = Number(id);
    await wajibLingkup({ jenis: "portofolioProdi", id: portofolioProdiId });

    const tersimpan = await prisma.dokumen.findFirst({
      where: { portofolioProdiId, portofolioProdi: { status: "FINAL" }, jenisDokumen: { kode: JENIS_PDF_PORTOFOLIO_PRODI } },
      orderBy: { id: "desc" },
      select: { id: true },
    });
    // Pengalihan relatif ke unduhan dokumen, yang memeriksa ulang peran dan lingkup.
    if (tersimpan) return new Response(null, { status: 302, headers: { Location: `/api/documents/${tersimpan.id}` } });

    const data = await muatDataPdfPortofolioProdi(prisma, portofolioProdiId);
    if (!data) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const isi = await buatPdfPortofolioProdi(data, new Date());
    return new Response(isi, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": lampiran(namaBerkasPdfProdi(data)),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
