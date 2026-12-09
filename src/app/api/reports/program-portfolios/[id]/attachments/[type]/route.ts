import { lampiran } from "@/server/shared/http";
import { prisma } from "@/server/infra/db";
import { gagal } from "@/lib/action-result";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { buatMatriksProdi, buatRekapNilaiCpmkProdi } from "@/server/reports/xlsx/program-portfolio";
import {
  JENIS_LAMPIRAN_PRODI,
  muatMatriksProdi,
  muatRekapNilaiProdi,
  namaBerkasLampiran,
  type JenisLampiranProdi,
} from "@/server/modules/portfolios/program/attachments";

/*
 * GET /api/reports/program-portfolios/[id]/attachments/[type] — lampiran XLSX bangkitan Portofolio Program Studi
 * (KF-PPS-14; SDD 10.3): `rekap-nilai-cpmk` atau `matriks`. Portofolio Final yang sudah menyimpan lampirannya
 * dilayani dari berkas beku; selain itu dibangkitkan dari data terkini dengan nama berkas bertanda "(Draf)".
 */

const TIDAK_DITEMUKAN = "Lampiran Portofolio Program Studi tidak ditemukan. Buka dari bagian 8 portofolio.";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const jenisSah = (jenis: string): jenis is JenisLampiranProdi => Object.hasOwn(JENIS_LAMPIRAN_PRODI, jenis);

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/reports/program-portfolios/[id]/attachments/[type]">) {
  const { id, type: jenis } = await params;
  try {
    await wajibPeran(["ADMIN", "PENJAMIN_MUTU", "KAPRODI"]);
    if (!/^\d{1,9}$/.test(id) || !jenisSah(jenis)) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const portofolioProdiId = Number(id);
    await wajibLingkup({ jenis: "portofolioProdi", id: portofolioProdiId });

    const tersimpan = await prisma.dokumen.findFirst({
      where: { portofolioProdiId, portofolioProdi: { status: "FINAL" }, jenisDokumen: { kode: JENIS_LAMPIRAN_PRODI[jenis] } },
      orderBy: { id: "desc" },
      select: { id: true },
    });
    // Pengalihan relatif ke unduhan dokumen, yang memeriksa ulang peran dan lingkup.
    if (tersimpan) return new Response(null, { status: 302, headers: { Location: `/api/documents/${tersimpan.id}` } });

    const sekarang = new Date();
    const data = jenis === "matriks" ? await muatMatriksProdi(portofolioProdiId, sekarang) : await muatRekapNilaiProdi(portofolioProdiId, sekarang);
    if (!data) return Response.json(gagal("TIDAK_DITEMUKAN", TIDAK_DITEMUKAN), { status: 404 });
    const isi = "baris" in data ? await buatMatriksProdi(data) : await buatRekapNilaiCpmkProdi(data);
    return new Response(isi, {
      headers: {
        "Content-Type": XLSX,
        "Content-Disposition": lampiran(namaBerkasLampiran(jenis, data.kepala, data.draf)),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}
