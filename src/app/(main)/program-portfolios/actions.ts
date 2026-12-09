"use server";

import { revalidatePath } from "next/cache";

import { objekFormulir, PESAN_VALIDASI, rincianZod, rincianZodBersarang } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { hasilGalat } from "@/server/shared/errors";
import * as bukaKunci from "@/server/workflows/program-portfolio-finalize";
import * as tinjauan from "@/server/modules/audit/review";
import * as analisis from "@/server/modules/portfolios/program/analysis";
import * as cqi from "@/server/modules/portfolios/program/cqi";
import * as finalisasi from "@/server/workflows/program-portfolio-finalize";
import { buatPortofolioProdi as buat, skemaBuatPortofolioProdi } from "@/server/modules/portfolios/program/lifecycle";

/*
 * Server Action Portofolio Program Studi (SDD 10.2). Pembuatan hanya oleh Kaprodi pada program studi peran
 * aktifnya (KF-PPS-01); program studi diambil dari lingkup peran, bukan dari masukan.
 */

export async function buatPortofolioProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<{ id: number }>> {
  let id: number;
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const peran = await wajibPeran(["KAPRODI"]);
    if (peran.lingkup.jenis !== "KAPRODI") return gagal("AKSES_DITOLAK", "Hanya Kaprodi yang dapat membuat Portofolio Program Studi.");
    const masukan = skemaBuatPortofolioProdi.safeParse(objekFormulir(formData));
    if (!masukan.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(masukan.error));
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    ({ id } = await buat(aktor, peran.lingkup.prodiId, masukan.data));
  } catch (galat) {
    return hasilGalat(galat);
  }
  revalidatePath("/program-portfolios");
  return berhasil({ id });
}

/** KF-PPS-10: Kaprodi menyimpan penyebab utama atau keterangan tambahan bagian 5. */
export async function simpanAnalisisProdi(masukan: unknown): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = analisis.skemaAnalisisProdi.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    const data = await analisis.simpanAnalisisProdi(aktor, hasil.data);
    revalidatePath("/program-portfolios", "layout");
    return berhasil(data);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PPS-11, 12: Kaprodi menambah atau mengubah satu baris rencana perbaikan (formulir dialog). */
export async function simpanCqiProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = cqi.skemaCqiProdi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    await cqi.simpanCqiProdi(aktor, hasil.data);
    revalidatePath("/program-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PPS-11: Kaprodi menghapus satu baris rencana perbaikan. */
export async function hapusCqiProdi(masukan: unknown): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = cqi.skemaHapusCqiProdi.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    await cqi.hapusCqiProdi(aktor, hasil.data.portofolioProdiId, hasil.data.id);
    revalidatePath("/program-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PPS-13: Kaprodi menyimpan kesimpulan umum bagian 7. */
export async function simpanKesimpulanProdi(masukan: unknown): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = analisis.skemaKesimpulanProdi.safeParse(masukan);
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZodBersarang(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    const data = await analisis.simpanKesimpulanProdi(aktor, hasil.data);
    revalidatePath("/program-portfolios", "layout");
    return berhasil(data);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** KF-PPS-17, 18: Kaprodi memfinalkan portofolio, dengan alasan pengecualian bila masih ada Portofolio Mata Kuliah belum dikunci. */
export async function finalkanPortofolioProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = finalisasi.skemaFinalkanPortofolioProdi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    await finalisasi.finalkanPortofolioProdi(aktor, hasil.data);
    revalidatePath("/program-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PDK-03: Admin membuka Portofolio Program Studi Final dalam lingkupnya dengan alasan tertulis. */
export async function bukaFinalPortofolioProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<null>> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const hasil = bukaKunci.skemaBukaFinalPortofolioProdi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    await bukaKunci.bukaFinalPortofolioProdi(aktor, hasil.data);
    revalidatePath("/program-portfolios", "layout");
  } catch (galat) {
    return hasilGalat(galat);
  }
  return berhasil(null);
}

/** KF-PDK-05: Kaprodi atau Penjamin Mutu menambah catatan tinjauan pada status portofolio apa pun. */
export async function tulisCatatanTinjauanProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<{ id: number }>> {
  try {
    const aktor = await wajibAktor(["KAPRODI", "PENJAMIN_MUTU"]);
    const hasil = tinjauan.skemaCatatanTinjauanProdi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    const keluaran = await tinjauan.tulisCatatanTinjauanProdi(aktor, hasil.data);
    revalidatePath(`/program-portfolios/${hasil.data.portofolioProdiId}`);
    return berhasil(keluaran);
  } catch (galat) {
    return hasilGalat(galat);
  }
}

/** Kaprodi memperbarui status dan catatan tindak lanjut satu rencana perbaikan, termasuk setelah portofolio Final. */
export async function perbaruiTindakLanjutCqiProdi(_sebelumnya: unknown, formData: FormData): Promise<HasilAksi<{ berubah: boolean }>> {
  try {
    const aktor = await wajibAktor(["KAPRODI"]);
    const hasil = cqi.skemaTindakLanjutCqiProdi.safeParse(objekFormulir(formData));
    if (!hasil.success) return gagal("VALIDASI", PESAN_VALIDASI, rincianZod(hasil.error));
    await wajibLingkup({ jenis: "portofolioProdi", id: hasil.data.portofolioProdiId });
    const keluaran = await cqi.perbaruiTindakLanjutCqiProdi(aktor, hasil.data);
    revalidatePath(`/program-portfolios/${hasil.data.portofolioProdiId}`);
    revalidatePath("/home");
    return berhasil(keluaran);
  } catch (galat) {
    return hasilGalat(galat);
  }
}
