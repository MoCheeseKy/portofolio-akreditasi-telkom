import { PutObjectCommand } from "@aws-sdk/client-s3";

import { apakahJenisImpor, BATAS_JUMLAH_BARIS, BATAS_UKURAN_BERKAS, kolomWajib, type JenisImpor } from "@/lib/imports/types";
import { kolomHilang, type BarisImpor } from "@/lib/imports/table";
import { berhasil, gagal } from "@/lib/action-result";
import { ambilBucket, ambilS3 } from "@/server/infra/s3";
import { AksesDitolak, responsGalatAkses } from "@/server/shared/errors";
import { wajibAktor, wajibPeran } from "@/server/security/access/roles";
import type { Aktor } from "@/server/shared/audit";
import { GalatLayanan } from "@/server/shared/errors";
import { bacaBerkas } from "@/server/modules/imports/files";
import { imporMahasiswa, imporMataKuliah } from "@/server/modules/imports/master-data";
import { imporDosenPengampu, imporKelas, imporPesertaKelas } from "@/server/modules/imports/classes";

/*
 * POST /api/imports/[type] — unggah dan proses berkas impor data induk (SDD 10.3, KF-DI-03 s.d. 05).
 * Berkas asli disimpan di bucket `temporary` (SDD 11.2), lalu setiap baris diproses dan laporan per
 * baris dikembalikan. Lingkup diperiksa per baris oleh modul impor karena satu berkas dapat memuat
 * data beberapa program studi.
 */

const PEMROSES: Record<JenisImpor, (aktor: Aktor, baris: readonly BarisImpor[], fakultasId: number | null) => ReturnType<typeof imporMahasiswa>> = {
  mahasiswa: imporMahasiswa,
  "mata-kuliah": imporMataKuliah,
  kelas: imporKelas,
  "dosen-pengampu": imporDosenPengampu,
  "peserta-kelas": imporPesertaKelas,
};

const tolak = (status: number, kode: string, pesan: string, rincian?: Record<string, string[]>) =>
  Response.json(gagal(kode, pesan, rincian), { status });

export async function POST(permintaan: Request, { params }: RouteContext<"/api/imports/[type]">) {
  const { type: jenis } = await params;
  try {
    const peran = await wajibPeran(["ADMIN"]);
    const aktor = await wajibAktor(["ADMIN"]);
    if (!apakahJenisImpor(jenis)) return tolak(404, "TIDAK_DITEMUKAN", "Jenis impor tidak dikenal.");

    const formulir = await permintaan.formData().catch(() => null);
    const berkas = formulir?.get("berkas");
    if (!(berkas instanceof File) || berkas.size === 0) {
      return tolak(400, "VALIDASI", "Pilih berkas XLSX atau CSV yang akan diimpor.", { berkas: ["Berkas wajib dipilih."] });
    }
    if (berkas.size > BATAS_UKURAN_BERKAS) {
      return tolak(400, "VALIDASI", "Ukuran berkas melebihi 5 MB. Pecah data menjadi beberapa berkas.", { berkas: ["Berkas terlalu besar."] });
    }

    const isi = await berkas.arrayBuffer();
    const tabel = await bacaBerkas(berkas.name, isi);
    const hilang = kolomHilang(tabel.kolom, kolomWajib(jenis));
    if (hilang.length > 0) {
      return tolak(400, "KOLOM_TIDAK_LENGKAP", `Kolom wajib tidak ditemukan: ${hilang.join(", ")}. Gunakan templat impor terbaru tanpa mengubah judul kolom.`);
    }
    if (tabel.baris.length === 0) return tolak(400, "BERKAS_KOSONG", "Berkas tidak berisi data. Isi data mulai baris 2.");
    if (tabel.baris.length > BATAS_JUMLAH_BARIS) {
      return tolak(400, "VALIDASI", `Berkas berisi ${tabel.baris.length} baris; paling banyak ${BATAS_JUMLAH_BARIS} baris per impor. Pecah data menjadi beberapa berkas.`);
    }

    const ekstensi = berkas.name.toLowerCase().endsWith(".csv") ? "csv" : "xlsx";
    await ambilS3().send(
      new PutObjectCommand({
        Bucket: ambilBucket().sementara,
        Key: `impor/${crypto.randomUUID()}.${ekstensi}`,
        Body: new Uint8Array(isi),
        ContentType: berkas.type || undefined,
        Metadata: { jenis, pengguna: String(aktor.penggunaId) },
      }),
    );

    const fakultasId = peran.lingkup.jenis === "ADMIN" ? peran.lingkup.fakultasId : null;
    const laporan = await PEMROSES[jenis](aktor, tabel.baris, fakultasId);
    return Response.json(berhasil(laporan));
  } catch (galat) {
    if (galat instanceof AksesDitolak) return responsGalatAkses(galat);
    if (galat instanceof GalatLayanan) return tolak(400, galat.kode, galat.message, galat.rincian);
    throw galat;
  }
}
