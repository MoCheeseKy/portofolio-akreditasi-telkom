import { DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { revalidatePath } from "next/cache";

import { lampiran } from "@/server/shared/http";
import { berhasil, gagal } from "@/lib/action-result";
import { JENIS_PERAN } from "@/lib/constants/roles";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { tolakAsalAsing } from "@/server/shared/http";
import { AksesDitolak, responsGalatAkses } from "@/server/shared/errors";
import { wajibAktor, wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { ambilDokumen, hapusDokumenMk } from "@/server/modules/portfolios/documents/course";
import { hapusDokumenProdi } from "@/server/modules/portfolios/documents/program";
import { ambilPeranDokumen } from "@/server/modules/portfolios/documents/roles";
import { GalatLayanan } from "@/server/shared/errors";

/*
 * GET /api/documents/[id] — mengalihkan ke presigned URL berumur 5 menit (SDD 10.3, 11.2), untuk semua peran
 * dalam lingkup portofolio pemilik dokumen (SDD 9.3). DELETE — menghapus dokumen selama portofolio Draf
 * (KF-PDK-07): Koordinator semua dokumen, dosen hanya unggahannya sendiri. Dokumen Portofolio Program Studi
 * diunduh dalam lingkup portofolionya dan dihapus Kaprodi selama Draf (KF-PPS-16).
 */

const UMUR_TAUTAN_DETIK = 300;
const TIDAK_DITEMUKAN = "Dokumen tidak ditemukan; mungkin sudah dihapus. Muat ulang halaman.";

const tolak = (status: number, kode: string, pesan: string, rincian?: Record<string, string[]>) =>
  Response.json(gagal(kode, pesan, rincian), { status });

/** Dokumen yang portofolio pemiliknya berada di lingkup peran aktif, atau `null` bila tidak ada. */
async function dokumenDalamLingkup(id: string) {
  if (!/^\d{1,9}$/.test(id)) return null;
  const dokumen = await ambilDokumen(Number(id));
  if (dokumen?.portofolioMkId) await wajibLingkup({ jenis: "portofolioMk", id: dokumen.portofolioMkId });
  else if (dokumen?.portofolioProdiId) await wajibLingkup({ jenis: "portofolioProdi", id: dokumen.portofolioProdiId });
  else return null;
  return dokumen;
}

export async function GET(_permintaan: Request, { params }: RouteContext<"/api/documents/[id]">) {
  const { id } = await params;
  try {
    await wajibPeran(JENIS_PERAN);
    const dokumen = await dokumenDalamLingkup(id);
    if (!dokumen) return tolak(404, "TIDAK_DITEMUKAN", TIDAK_DITEMUKAN);
    const url = await getSignedUrl(
      ambilS3(),
      new GetObjectCommand({
        Bucket: ambilBucket().dokumen,
        Key: dokumen.kunciPenyimpanan,
        ResponseContentDisposition: lampiran(dokumen.namaBerkas),
        ResponseContentType: dokumen.tipeMime,
      }),
      { expiresIn: UMUR_TAUTAN_DETIK },
    );
    return Response.redirect(url, 302);
  } catch (galat) {
    return responsGalatAkses(galat);
  }
}

/** Catatan sudah terhapus dan tercatat di log audit; objek yang gagal dihapus hanya menjadi berkas yatim. */
async function hapusObjek(kunci: string, dokumenId: number) {
  await ambilS3().send(new DeleteObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci })).catch((galat: unknown) => {
    console.error("Gagal menghapus objek dokumen dari penyimpanan.", { dokumenId, galat });
  });
}

export async function DELETE(permintaan: Request, { params }: RouteContext<"/api/documents/[id]">) {
  const asing = tolakAsalAsing(permintaan);
  if (asing) return asing;
  const { id } = await params;
  try {
    await wajibPeran(["DOSEN", "KOORDINATOR", "KAPRODI"]);
    const dokumen = await dokumenDalamLingkup(id);
    if (!dokumen) return tolak(404, "TIDAK_DITEMUKAN", TIDAK_DITEMUKAN);
    if (dokumen.portofolioProdiId) {
      const kunci = await hapusDokumenProdi(await wajibAktor(["KAPRODI"]), dokumen.id);
      await hapusObjek(kunci, dokumen.id);
      revalidatePath("/program-portfolios", "layout");
      return Response.json(berhasil(null));
    }
    if (!dokumen.portofolioMkId) return tolak(404, "TIDAK_DITEMUKAN", TIDAK_DITEMUKAN);
    const aktor = await wajibAktor(["DOSEN", "KOORDINATOR"]);
    const peran = await ambilPeranDokumen(dokumen.portofolioMkId);
    if (!peran) throw new AksesDitolak("Hanya Koordinator Mata Kuliah dan dosen pengampu yang dapat menghapus dokumen.");

    await hapusObjek(await hapusDokumenMk(aktor, peran, dokumen.id), dokumen.id);
    revalidatePath("/course-portfolios", "layout");
    return Response.json(berhasil(null));
  } catch (galat) {
    if (galat instanceof GalatLayanan) {
      const status = galat.kode === "TIDAK_DITEMUKAN" ? 404 : galat.kode === "AKSES_DITOLAK" ? 403 : 400;
      return tolak(status, galat.kode, galat.message, galat.rincian);
    }
    return responsGalatAkses(galat);
  }
}
