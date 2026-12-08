import { lampiran } from "@/lib/dokumen";
import { prisma } from "@/lib/db";
import { gagal } from "@/lib/hasil-aksi";
import { JENIS_PERAN } from "@/lib/peran";
import { responsGalatAkses } from "@/server/akses/galat";
import { wajibLingkup, wajibPeran } from "@/server/akses/peran";
import { namaBerkasBangkitan } from "@/server/dokumen/xlsx-mk";
import { JENIS_PDF_PORTOFOLIO_MK, muatDataPdfPortofolioMk } from "@/server/laporan/data-portofolio-mk";
import { buatPdfPortofolioMk, JUDUL_PDF_PORTOFOLIO_MK } from "@/server/laporan/pdf-portofolio-mk";

/*
 * GET /api/laporan/portofolio-mk/[id]/pdf — PDF Portofolio Mata Kuliah (KF-LAP-01, 03; SDD 10.3) untuk semua
 * peran dalam lingkup portofolio (SDD 9.3). Portofolio Dikunci dilayani dari berkas yang disimpan saat
 * penguncian (KNF-10); portofolio Draf, atau Dikunci sebelum fitur ini ada, dibangkitkan saat diminta.
 */

const TIDAK_DITEMUKAN = "Portofolio Mata Kuliah tidak ditemukan. Buka dari daftar portofolio.";

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/laporan/portofolio-mk/[id]/pdf">) {
  const { id } = await params;
  try {
    await wajibPeran(JENIS_PERAN);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioMkId = Number(id);
    await wajibLingkup({ jenis: "portofolioMk", id: portofolioMkId });

    const tersimpan = await prisma.dokumen.findFirst({
      where: { portofolioMkId, portofolioMk: { status: "DIKUNCI" }, jenisDokumen: { kode: JENIS_PDF_PORTOFOLIO_MK } },
      orderBy: { id: "desc" },
      select: { id: true },
    });
    // Pengalihan relatif ke unduhan dokumen, yang memeriksa ulang peran dan lingkup.
    if (tersimpan) return new Response(null, { status: 302, headers: { Location: `/api/dokumen/${tersimpan.id}` } });

    const data = await muatDataPdfPortofolioMk(prisma, portofolioMkId);
    if (!data) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const isi = await buatPdfPortofolioMk(data, new Date());
    const nama = namaBerkasBangkitan(JUDUL_PDF_PORTOFOLIO_MK, data.identitas.kode, data.identitas.periode, "pdf");
    return new Response(isi, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": lampiran(data.status === "DRAF" ? nama.replace(/\.pdf$/, " (Draf).pdf") : nama),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
