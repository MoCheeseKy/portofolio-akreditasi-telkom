import { PutObjectCommand } from "@aws-sdk/client-s3";

import { berhasil, gagal } from "@/lib/action-result";
import { BATAS_JUMLAH_BARIS, BATAS_UKURAN_BERKAS } from "@/lib/imports/types";
import { bacaNilaiImpor, GalatBerkasNilai } from "@/lib/imports/grades";
import { bucket, s3 } from "@/lib/s3";
import { AksesDitolak, responsGalatAkses } from "@/server/access/errors";
import { wajibAktor, wajibLingkup } from "@/server/access/roles";
import { GalatLayanan } from "@/server/errors";
import { bacaBerkas } from "@/server/imports/files";
import { alasanNilaiTerkunci, ambilTabelNilai } from "@/server/grades/class-grades";

/*
 * POST /api/classes/[id]/grades/import — membaca berkas nilai kelas (SDD 10.3, KF-PMK-08). Berkas asli disimpan
 * di bucket `temporary` (SDD 11.2), lalu isinya divalidasi dan dikembalikan sebagai sel nilai untuk tabel
 * UI-10. Tidak ada nilai yang disimpan di sini: dosen memeriksa perubahan di tabel lalu menyimpannya lewat
 * `simpanNilaiKelas` (keputusan pemilik produk, 6 Desember 2026), sehingga pemeriksaan konflik, log audit,
 * dan perhitungan ulang tetap satu jalur.
 */

const tolak = (status: number, kode: string, pesan: string, rincian?: Record<string, string[]>) => Response.json(gagal(kode, pesan, rincian), { status });

export async function POST(permintaan: Request, { params }: RouteContext<"/api/classes/[id]/grades/import">) {
  const { id } = await params;
  try {
    const aktor = await wajibAktor(["DOSEN"]);
    if (!/^\d{1,9}$/.test(id)) return tolak(404, "TIDAK_DITEMUKAN", "Kelas tidak ditemukan.");
    await wajibLingkup({ jenis: "kelas", id: Number(id) });

    const data = await ambilTabelNilai(Number(id));
    if (!data) return tolak(404, "TIDAK_DITEMUKAN", "Kelas atau Portofolio Mata Kuliahnya tidak ditemukan.");
    const terkunci = alasanNilaiTerkunci(data.keadaan);
    if (terkunci) return tolak(400, terkunci.kode, terkunci.message);
    if (data.komponen.length === 0) {
      return tolak(400, "RENCANA_KOSONG", "Rencana penilaian belum disusun Koordinator Mata Kuliah, sehingga belum ada kolom nilai.");
    }

    const formulir = await permintaan.formData().catch(() => null);
    const berkas = formulir?.get("berkas");
    if (!(berkas instanceof File) || berkas.size === 0) {
      return tolak(400, "VALIDASI", "Pilih berkas XLSX nilai kelas yang akan diimpor.", { berkas: ["Berkas wajib dipilih."] });
    }
    if (berkas.size > BATAS_UKURAN_BERKAS) {
      return tolak(400, "VALIDASI", "Ukuran berkas melebihi 5 MB. Gunakan templat nilai kelas ini.", { berkas: ["Berkas terlalu besar."] });
    }

    const isi = await berkas.arrayBuffer();
    const tabel = await bacaBerkas(berkas.name, isi);
    if (tabel.baris.length === 0) return tolak(400, "BERKAS_KOSONG", "Berkas tidak berisi data. Isi nilai mulai baris 2 pada lembar pertama.");
    if (tabel.baris.length > BATAS_JUMLAH_BARIS) {
      return tolak(400, "VALIDASI", `Berkas berisi ${tabel.baris.length} baris; paling banyak ${BATAS_JUMLAH_BARIS} baris per impor.`);
    }

    const ekstensi = berkas.name.toLowerCase().endsWith(".csv") ? "csv" : "xlsx";
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket.sementara,
        Key: `impor/${crypto.randomUUID()}.${ekstensi}`,
        Body: new Uint8Array(isi),
        ContentType: berkas.type || undefined,
        Metadata: { jenis: "nilai", kelas: id, pengguna: String(aktor.penggunaId) },
      }),
    );

    const peserta = data.kelasMahasiswa.map((p) => ({ id: p.id, nim: p.mahasiswa.nim, aktif: p.status === "AKTIF" }));
    return Response.json(berhasil(bacaNilaiImpor(tabel, data.komponen, peserta, data.kelas.kodeKelas)));
  } catch (galat) {
    if (galat instanceof AksesDitolak) return responsGalatAkses(galat);
    if (galat instanceof GalatLayanan || galat instanceof GalatBerkasNilai) return tolak(400, galat.kode, galat.message);
    throw galat;
  }
}
