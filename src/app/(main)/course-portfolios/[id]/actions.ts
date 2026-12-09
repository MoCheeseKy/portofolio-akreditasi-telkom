"use server";

import { revalidatePath } from "next/cache";

import { objekFormulir, PESAN_VALIDASI, rincianZod, rincianZodBersarang } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import * as bukaKunci from "@/server/workflows/course-portfolio-lock";
import * as tinjauan from "@/server/modules/audit/review";
import { hasilGalat } from "@/server/shared/errors";
import * as analisis from "@/server/modules/portfolios/course/evaluation/analysis";
import * as cqi from "@/server/modules/portfolios/course/evaluation/cqi";
import * as kunci from "@/server/workflows/course-portfolio-lock";
import * as rencana from "@/server/modules/portfolios/course/assessment/assessment-plan";
import * as statusKelas from "@/server/modules/portfolios/course/assessment/class-status";
import * as tindakLanjut from "@/server/modules/portfolios/course/evaluation/cqi-follow-up";

/*
 * Server Action Portofolio Mata Kuliah (SDD 10.2). Rencana penilaian hanya untuk Koordinator Mata
 * Kuliah pada mata kuliah dan periode penugasannya (SDD 9.2, 9.3). Masukan berupa objek terstruktur;
 * galat per baris memakai kunci `komponen.<indeks>.<bidang>`, galat bobot per CPMK `cpmk.<id>`.
 */

export async function simpanRencanaPenilaian(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = rencana.skemaRencanaPenilaian.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await rencana.simpanRencanaPenilaian(aktor, hasil.data);
    revalidatePath(`/course-portfolios/${hasil.data.portofolioMkId}`);
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-18: Koordinator memverifikasi nilai kelas berstatus Diajukan pada mata kuliah dan periode penugasannya. */
export async function verifikasiKelas(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = statusKelas.skemaKelasId.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "kelas", id: hasil.data.kelasId });
    await statusKelas.verifikasiKelas(aktor, hasil.data.kelasId);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-18: Koordinator mengembalikan nilai kelas berstatus Diajukan dengan catatan wajib. */
export async function kembalikanKelas(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = statusKelas.skemaKembalikanKelas.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "kelas", id: hasil.data.kelasId });
    await statusKelas.kembalikanKelas(aktor, hasil.data.kelasId, hasil.data.catatan);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-11: dosen pengampu menyimpan catatan analisis kelas yang diampunya (SDD 9.2: kelas di `kelas_dosen` miliknya). */
export async function simpanCatatanKelas(masukan: unknown): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["DOSEN"]);
    const hasil = analisis.skemaCatatanKelas.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "kelas", id: hasil.data.kelasId });
    const data = await analisis.simpanCatatanKelas(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
    return berhasil(data);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PMK-11: Koordinator Mata Kuliah menyimpan analisis singkat tingkat mata kuliah. */
export async function simpanAnalisisMk(masukan: unknown): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = analisis.skemaAnalisisMk.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    const data = await analisis.simpanAnalisisMk(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
    return berhasil(data);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PMK-12, 13: Koordinator menambah atau mengubah satu baris rencana CQI (formulir dialog). */
export async function simpanCqiMk(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = cqi.skemaCqiMk.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await cqi.simpanCqiMk(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-12: Koordinator menghapus satu baris rencana CQI. */
export async function hapusCqiMk(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = cqi.skemaHapusCqiMk.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await cqi.hapusCqiMk(aktor, hasil.data.portofolioMkId, hasil.data.id);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-14: Koordinator memperbarui status dan catatan tindak lanjut satu rencana CQI periode sebelumnya. */
export async function perbaruiTindakLanjutCqi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = tindakLanjut.skemaTindakLanjutCqi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    const keluaran = await tindakLanjut.perbaruiTindakLanjutCqi(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
    revalidatePath("/home");
    return berhasil(keluaran);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PMK-14: Koordinator melanjutkan satu rencana CQI periode sebelumnya sebagai baris CQI portofolio ini. */
export async function lanjutkanCqi(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = tindakLanjut.skemaLanjutkanCqi.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await tindakLanjut.lanjutkanCqi(aktor, hasil.data.portofolioMkId, hasil.data.id);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PMK-19: Koordinator mengunci portofolio bila syarat SRS 8 terpenuhi, lalu hasil perhitungan dibekukan. */
export async function kunciPortofolioMk(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR"]);
    const hasil = kunci.skemaKunciPortofolio.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await kunci.kunciPortofolioMk(aktor, hasil.data.portofolioMkId);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PDK-03: Admin membuka kunci portofolio dalam lingkupnya dengan alasan tertulis. */
export async function bukaKunciPortofolioMk(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const hasil = bukaKunci.skemaBukaKunciPortofolioMk.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    await bukaKunci.bukaKunciPortofolioMk(aktor, hasil.data);
    revalidatePath("/course-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PDK-05: Koordinator MK, Kaprodi, atau Penjamin Mutu menambah catatan tinjauan pada status portofolio apa pun. */
export async function tulisCatatanTinjauanMk(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<{ id: number }>> {
  try {
    const aktor = await wajibAktor(["KOORDINATOR", "KAPRODI", "PENJAMIN_MUTU"]);
    const hasil = tinjauan.skemaCatatanTinjauanMk.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioMk", id: hasil.data.portofolioMkId });
    const keluaran = await tinjauan.tulisCatatanTinjauanMk(aktor, hasil.data);
    revalidatePath(`/course-portfolios/${hasil.data.portofolioMkId}`);
    return berhasil(keluaran);
  } catch (galat) {
    return hasilGalat(galat);
  }
}
