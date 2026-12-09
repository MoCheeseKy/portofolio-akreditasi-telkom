import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { BATAS_UKURAN_DOKUMEN, FORMAT_DOKUMEN, kenaliFormatDokumen, labelUkuran, TINGKAT_MK } from "@/lib/validation/documents";
import { idWajib, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal } from "@/lib/action-result";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { tolakAsalAsing } from "@/server/shared/http";
import { AksesDitolak, responsGalatAkses } from "@/server/shared/errors";
import { wajibAktor, wajibPeran } from "@/server/security/access/roles";
import { alasanTidakDapatUnggah, catatDokumenMk, periksaUnggahDokumen } from "@/server/modules/portfolios/documents/course";
import { catatDokumenProdi, periksaUnggahDokumenProdi } from "@/server/modules/portfolios/documents/program";
import { ambilPeranDokumen } from "@/server/modules/portfolios/documents/roles";
import { prisma } from "@/server/infra/db";
import { GalatLayanan } from "@/server/shared/errors";

/*
 * POST /api/documents — unggah dokumen pendukung Portofolio Mata Kuliah (SDD 10.3, 11.2; KF-PMK-15, KF-PDK-06)
 * atau, bila formulir membawa `portofolioProdiId`, Portofolio Program Studi oleh Kaprodi (KF-PPS-16).
 * Berkas paling besar 20 MB, format PDF, DOCX, XLSX, JPG, atau PNG yang dikenali dari isinya, bukan hanya dari
 * ekstensi. Berkas disimpan dulu ke bucket `document`, lalu dicatat; bila pencatatan gagal, objeknya dihapus.
 */

const tolak = (status: number, kode: string, pesan: string, rincian?: Record<string, string[]>) =>
  Response.json(gagal(kode, pesan, rincian), { status });

const skemaUnggah = z.object({
  portofolioMkId: idWajib("Portofolio Mata Kuliah"),
  jenisDokumenId: idWajib("Jenis dokumen"),
  /** Kelas pemilik dokumen, atau `TINGKAT_MK` untuk dokumen tingkat mata kuliah. */
  kelasId: z
    .union([z.literal(TINGKAT_MK), idWajib("Kelas")], "Pilih kelas, atau Tingkat mata kuliah.")
    .transform((nilai) => (nilai === TINGKAT_MK ? null : nilai)),
});

const skemaUnggahProdi = z.object({
  portofolioProdiId: idWajib("Portofolio Program Studi"),
  jenisDokumenId: idWajib("Jenis dokumen"),
});

type BerkasSah = { namaBerkas: string; isi: Uint8Array; format: keyof typeof FORMAT_DOKUMEN; ukuranBita: number };

/** Memeriksa berkas unggahan: ada, ukuran, nama, dan format yang dikenali dari isinya. */
async function periksaBerkas(formulir: FormData): Promise<BerkasSah | Response> {
  const berkas = formulir.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) return tolak(400, "VALIDASI", PESAN_VALIDASI, { berkas: ["Pilih berkas yang akan diunggah."] });
  if (berkas.size > BATAS_UKURAN_DOKUMEN) {
    return tolak(400, "VALIDASI", PESAN_VALIDASI, {
      berkas: [`Ukuran berkas ${labelUkuran(berkas.size)}; paling besar ${labelUkuran(BATAS_UKURAN_DOKUMEN)}. Perkecil atau pisahkan berkasnya.`],
    });
  }
  const namaBerkas = berkas.name.split(/[\\/]/).pop()!.trim();
  if (namaBerkas.length === 0 || namaBerkas.length > 255) {
    return tolak(400, "VALIDASI", PESAN_VALIDASI, { berkas: ["Nama berkas harus 1–255 karakter. Ganti nama berkasnya, lalu unggah ulang."] });
  }
  const isi = new Uint8Array(await berkas.arrayBuffer());
  const format = kenaliFormatDokumen(namaBerkas, isi);
  if (!format) {
    return tolak(400, "VALIDASI", PESAN_VALIDASI, {
      berkas: ["Format berkas tidak didukung atau isinya tidak sesuai ekstensinya. Unggah berkas PDF, DOCX, XLSX, JPG, atau PNG."],
    });
  }
  return { namaBerkas, isi, format, ukuranBita: berkas.size };
}

/** Menyimpan objek, lalu mencatatnya; bila pencatatan gagal (misalnya portofolio baru saja dikunci), objek yatim dihapus sebisanya. */
async function simpanLaluCatat(kunci: string, berkas: BerkasSah, catat: (tipeMime: string) => Promise<{ id: number }>) {
  const tipeMime = FORMAT_DOKUMEN[berkas.format].mime;
  await ambilS3().send(new PutObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci, Body: berkas.isi, ContentType: tipeMime }));
  try {
    return await catat(tipeMime);
  } catch (galat) {
    await ambilS3().send(new DeleteObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunci })).catch(() => undefined);
    throw galat;
  }
}

/** KF-PPS-16: Kaprodi mengunggah dokumen pendukung Portofolio Program Studi. */
async function unggahProdi(formulir: FormData) {
  const masukan = skemaUnggahProdi.safeParse({
    portofolioProdiId: formulir.get("portofolioProdiId"),
    jenisDokumenId: formulir.get("jenisDokumenId"),
  });
  if (!masukan.success) return tolak(400, "VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
  const data = masukan.data;
  const aktor = await wajibAktor(["KAPRODI"], { jenis: "portofolioProdi", id: data.portofolioProdiId });
  const berkas = await periksaBerkas(formulir);
  if (berkas instanceof Response) return berkas;

  const { kodeJenis } = await periksaUnggahDokumenProdi(prisma, data);
  const kunci = `portofolio-prodi/${data.portofolioProdiId}/${kodeJenis}/${crypto.randomUUID()}.${berkas.format}`;
  const dokumen = await simpanLaluCatat(kunci, berkas, (tipeMime) =>
    catatDokumenProdi(aktor, { ...data, namaBerkas: berkas.namaBerkas, kunciPenyimpanan: kunci, tipeMime, ukuranBita: berkas.ukuranBita }),
  );
  revalidatePath("/program-portfolios", "layout");
  return Response.json(berhasil({ id: dokumen.id }));
}

export async function POST(permintaan: Request) {
  const asing = tolakAsalAsing(permintaan);
  if (asing) return asing;
  try {
    await wajibPeran(["DOSEN", "KOORDINATOR", "KAPRODI"]);
    const formulir = await permintaan.formData().catch(() => null);
    if (!formulir) return tolak(400, "VALIDASI", "Permintaan unggah tidak dapat dibaca. Muat ulang halaman, lalu coba lagi.");
    if (formulir.has("portofolioProdiId")) return await unggahProdi(formulir);

    const masukan = skemaUnggah.safeParse({
      portofolioMkId: formulir.get("portofolioMkId"),
      jenisDokumenId: formulir.get("jenisDokumenId"),
      kelasId: formulir.get("kelasId") ?? "",
    });
    if (!masukan.success) return tolak(400, "VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    const data = masukan.data;
    const aktor = await wajibAktor(["DOSEN", "KOORDINATOR"], { jenis: "portofolioMk", id: data.portofolioMkId });

    const peran = await ambilPeranDokumen(data.portofolioMkId);
    if (!peran) throw new AksesDitolak("Hanya Koordinator Mata Kuliah dan dosen pengampu yang dapat mengunggah dokumen.");
    const alasan = alasanTidakDapatUnggah(peran, data.kelasId);
    if (alasan) return tolak(400, "VALIDASI", PESAN_VALIDASI, { kelasId: [alasan] });

    const berkas = await periksaBerkas(formulir);
    if (berkas instanceof Response) return berkas;

    const { kodeJenis } = await periksaUnggahDokumen(prisma, data);
    const kunci = `portofolio-mk/${data.portofolioMkId}/${kodeJenis}/${crypto.randomUUID()}.${berkas.format}`;
    const dokumen = await simpanLaluCatat(kunci, berkas, (tipeMime) =>
      catatDokumenMk(aktor, { ...data, namaBerkas: berkas.namaBerkas, kunciPenyimpanan: kunci, tipeMime, ukuranBita: berkas.ukuranBita }),
    );

    revalidatePath("/course-portfolios", "layout");
    return Response.json(berhasil({ id: dokumen.id }));
  } catch (galat) {
    if (galat instanceof AksesDitolak) return responsGalatAkses(galat);
    if (galat instanceof GalatLayanan) return tolak(galat.kode === "TIDAK_DITEMUKAN" ? 404 : 400, galat.kode, galat.message, galat.rincian);
    throw galat;
  }
}
