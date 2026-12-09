"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { objekFormulir, PESAN_VALIDASI, rincianZod } from "@/lib/validation/form";
import { berhasil, gagal, type HasilAksi } from "@/lib/action-result";
import { wajibAktor, wajibLingkup } from "@/server/security/access/roles";
import * as akademik from "@/server/modules/master-data/academic/academic";
import * as organisasi from "@/server/modules/master-data/academic/organization";
import * as kelas from "@/server/modules/master-data/academic/classes";
import * as periode from "@/server/modules/master-data/academic/periods";
import * as referensi from "@/server/modules/master-data/config/reference";
import * as sivitas from "@/server/modules/master-data/academic/members";
import type { Aktor } from "@/server/shared/audit";
import { hasilGalat } from "@/server/shared/errors";

/*
 * Server Action data induk (SDD 10.2, KF-DI-01, 02, 06). Urutan setiap aksi: peran Admin, validasi
 * Zod, lingkup objek, lalu modul layanan (SDD 9.2). Perguruan tinggi, fakultas baru, dan periode
 * lintas fakultas sehingga hanya Admin seluruh data yang boleh mengubahnya.
 */

type Hasil = HasilAksi<null>;
const SELURUH_DATA = { jenis: "seluruhData" } as const;
const skemaId = z.number().int().positive();

function segarkan(jalur: "data-induk" | "semua") {
  revalidatePath(jalur === "semua" ? "/" : "/admin/master-data", "layout");
}

const galatValidasi = (galat: z.ZodError) => gagal("VALIDASI", PESAN_VALIDASI, rincianZod(galat));
const galatId = () => gagal("VALIDASI", "Data yang dipilih tidak valid. Muat ulang halaman, lalu coba lagi.");

// --- Perguruan tinggi ---------------------------------------------------------------------------

export async function simpanPerguruanTinggi(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    const masukan = organisasi.skemaPerguruanTinggi.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await organisasi.simpanPerguruanTinggi(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

async function aturStatusPerguruanTinggi(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    await organisasi.aturStatusPerguruanTinggi(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanPerguruanTinggi(id: number): Promise<Hasil> {
  return aturStatusPerguruanTinggi(id, false);
}

export async function aktifkanPerguruanTinggi(id: number): Promise<Hasil> {
  return aturStatusPerguruanTinggi(id, true);
}

// --- Fakultas -----------------------------------------------------------------------------------

export async function simpanFakultas(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = organisasi.skemaFakultas.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    // Menambah fakultas hanya untuk Admin seluruh data; Admin fakultas boleh mengubah fakultasnya.
    await wajibLingkup(masukan.data.id === null ? SELURUH_DATA : { jenis: "fakultas", id: masukan.data.id });
    await organisasi.simpanFakultas(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

async function aturStatusFakultas(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "fakultas", id });
    await organisasi.aturStatusFakultas(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanFakultas(id: number): Promise<Hasil> {
  return aturStatusFakultas(id, false);
}

export async function aktifkanFakultas(id: number): Promise<Hasil> {
  return aturStatusFakultas(id, true);
}

// --- Program studi ------------------------------------------------------------------------------

export async function simpanProdi(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = organisasi.skemaProdi.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    // Fakultas tujuan dan, saat mengubah, program studi asalnya harus berada di lingkup Admin.
    await wajibLingkup({ jenis: "fakultas", id: masukan.data.fakultasId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "prodi", id: masukan.data.id });
    await organisasi.simpanProdi(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

async function aturStatusProdi(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "prodi", id });
    await organisasi.aturStatusProdi(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanProdi(id: number): Promise<Hasil> {
  return aturStatusProdi(id, false);
}

export async function aktifkanProdi(id: number): Promise<Hasil> {
  return aturStatusProdi(id, true);
}

// --- Kurikulum ---------------------------------------------------------------------------------

export async function simpanKurikulum(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = akademik.skemaKurikulum.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    // Program studi tujuan dan, saat mengubah, kurikulum asalnya harus berada di lingkup Admin.
    await wajibLingkup({ jenis: "prodi", id: masukan.data.prodiId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "kurikulum", id: masukan.data.id });
    await akademik.simpanKurikulum(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

async function aturStatusKurikulum(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "kurikulum", id });
    await akademik.aturStatusKurikulum(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanKurikulum(id: number): Promise<Hasil> {
  return aturStatusKurikulum(id, false);
}

export async function aktifkanKurikulum(id: number): Promise<Hasil> {
  return aturStatusKurikulum(id, true);
}

// --- Mata kuliah ------------------------------------------------------------------------------

export async function simpanMataKuliah(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = akademik.skemaMataKuliah.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "mataKuliah", id: masukan.data.id });
    await akademik.simpanMataKuliah(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

async function aturStatusMataKuliah(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "mataKuliah", id });
    await akademik.aturStatusMataKuliah(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanMataKuliah(id: number): Promise<Hasil> {
  return aturStatusMataKuliah(id, false);
}

export async function aktifkanMataKuliah(id: number): Promise<Hasil> {
  return aturStatusMataKuliah(id, true);
}

// --- Dosen ------------------------------------------------------------------------------------

export async function simpanDosen(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = sivitas.skemaDosen.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    // Dosen tanpa homebase bersifat lintas fakultas sehingga hanya untuk Admin seluruh data.
    const { id, prodiId } = masukan.data;
    await wajibLingkup(prodiId === null ? SELURUH_DATA : { jenis: "prodi", id: prodiId });
    if (id !== null) await wajibLingkup({ jenis: "dosen", id });
    await sivitas.simpanDosen(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

/** KF-AUT-03 v1.2: Admin menetapkan kata sandi baru dosen. */
export async function aturKataSandiDosen(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = sivitas.skemaKataSandiDosen.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "dosen", id: masukan.data.id });
    await sivitas.aturKataSandiDosen(aktor, masukan.data.id, masukan.data.kataSandi);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

async function aturStatusDosen(id: number, aktif: boolean): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "dosen", id });
    await sivitas.aturStatusDosen(aktor, id, aktif);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function nonaktifkanDosen(id: number): Promise<Hasil> {
  return aturStatusDosen(id, false);
}

export async function aktifkanDosen(id: number): Promise<Hasil> {
  return aturStatusDosen(id, true);
}

// --- Mahasiswa --------------------------------------------------------------------------------

export async function simpanMahasiswa(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = sivitas.skemaMahasiswa.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "kurikulum", id: masukan.data.kurikulumId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "mahasiswa", id: masukan.data.id });
    await sivitas.simpanMahasiswa(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

// --- Kelas, pengampu, dan peserta ------------------------------------------------------------

export async function simpanKelas(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = kelas.skemaKelas.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "mataKuliah", id: masukan.data.mataKuliahId });
    if (masukan.data.id !== null) await wajibLingkup({ jenis: "kelas", id: masukan.data.id });
    await kelas.simpanKelas(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function hapusKelas(id: number): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "kelas", id });
    await kelas.hapusKelas(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

/** Menambah dosen pengampu atau mengubah perannya (UTAMA/ANGGOTA). */
export async function aturDosenPengampu(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = kelas.skemaPengampu.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "kelas", id: masukan.data.kelasId });
    await kelas.aturDosenPengampu(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

export async function hapusDosenPengampu(kelasId: number, dosenId: number): Promise<Hasil> {
  if (!skemaId.safeParse(kelasId).success || !skemaId.safeParse(dosenId).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], { jenis: "kelas", id: kelasId });
    await kelas.hapusDosenPengampu(aktor, kelasId, dosenId);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

/** Menambah peserta kelas dari daftar NIM. */
export async function aturPesertaKelas(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    const masukan = kelas.skemaPeserta.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await wajibLingkup({ jenis: "kelas", id: masukan.data.kelasId });
    await kelas.tambahPesertaKelas(aktor, masukan.data.kelasId, masukan.data.daftarNim);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

export async function aturStatusPeserta(pesertaId: number, status: string): Promise<Hasil> {
  const statusValid = kelas.skemaStatusPeserta.safeParse(status);
  if (!skemaId.safeParse(pesertaId).success || !statusValid.success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"]);
    await wajibLingkup({ jenis: "kelas", id: await kelas.kelasPeserta(pesertaId) });
    await kelas.aturStatusPeserta(aktor, pesertaId, statusValid.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

// --- Periode akademik ---------------------------------------------------------------------------

export async function simpanPeriode(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    const masukan = periode.skemaPeriode.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await periode.simpanPeriode(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

/** KF-DI-06 "membuka" periode: menjadikannya periode aktif. */
export async function aktifkanPeriode(id: number): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    await periode.aktifkanPeriode(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

/** KF-DI-06: menutup periode secara permanen. */
export async function tutupPeriode(id: number): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    await periode.tutupPeriode(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("semua");
  return berhasil(null);
}

// --- Data referensi (KF-DI-07) ------------------------------------------------------------------
// Data referensi berlaku lintas fakultas sehingga hanya Admin seluruh data yang boleh mengubahnya.

async function simpanDenganSkema<T>(skema: z.ZodType<T>, formData: FormData, simpan: (aktor: Aktor, data: T) => Promise<unknown>): Promise<Hasil> {
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    const masukan = skema.safeParse(objekFormulir(formData));
    if (!masukan.success) return galatValidasi(masukan.error);
    await simpan(aktor, masukan.data);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

async function ubahReferensi(id: number, ubah: (aktor: Aktor, id: number) => Promise<unknown>): Promise<Hasil> {
  if (!skemaId.safeParse(id).success) return galatId();
  try {
    const aktor = await wajibAktor(["ADMIN"], SELURUH_DATA);
    await ubah(aktor, id);
  } catch (galat) {
    return hasilGalat(galat);
  }
  segarkan("data-induk");
  return berhasil(null);
}

export async function simpanMetodePembelajaran(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  return simpanDenganSkema(referensi.skemaReferensi, formData, referensi.simpanMetodePembelajaran);
}

export async function nonaktifkanMetodePembelajaran(id: number): Promise<Hasil> {
  return ubahReferensi(id, (aktor, id) => referensi.aturStatusMetodePembelajaran(aktor, id, false));
}

export async function aktifkanMetodePembelajaran(id: number): Promise<Hasil> {
  return ubahReferensi(id, (aktor, id) => referensi.aturStatusMetodePembelajaran(aktor, id, true));
}

export async function simpanTeknikAsesmen(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  return simpanDenganSkema(referensi.skemaReferensi, formData, referensi.simpanTeknikAsesmen);
}

export async function nonaktifkanTeknikAsesmen(id: number): Promise<Hasil> {
  return ubahReferensi(id, (aktor, id) => referensi.aturStatusTeknikAsesmen(aktor, id, false));
}

export async function aktifkanTeknikAsesmen(id: number): Promise<Hasil> {
  return ubahReferensi(id, (aktor, id) => referensi.aturStatusTeknikAsesmen(aktor, id, true));
}

export async function simpanJenisDokumen(_sebelumnya: unknown, formData: FormData): Promise<Hasil> {
  return simpanDenganSkema(referensi.skemaJenisDokumen, formData, referensi.simpanJenisDokumen);
}

export async function hapusJenisDokumen(id: number): Promise<Hasil> {
  return ubahReferensi(id, referensi.hapusJenisDokumen);
}
