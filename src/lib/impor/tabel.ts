/*
 * Fungsi murni untuk membaca isi berkas impor (KF-DI-03, 04): mengurai CSV, menyusun baris berkolom
 * dari sel mentah, dan memeriksa kolom wajib. Tidak bergantung pada Prisma atau exceljs agar dapat diuji.
 */

/** Satu baris data impor; `nomor` adalah nomor baris pada lembar kerja (baris 1 = judul kolom). */
export interface BarisImpor {
  nomor: number;
  isi: Record<string, string>;
}

export interface TabelImpor {
  kolom: string[];
  baris: BarisImpor[];
}

/** Pemisah CSV: koma, atau titik koma bila lebih banyak dipakai pada baris judul (Excel berlokal Indonesia). */
function tebakPemisah(teks: string): "," | ";" {
  let koma = 0;
  let titikKoma = 0;
  let dalamKutip = false;
  for (const huruf of teks) {
    if (huruf === '"') dalamKutip = !dalamKutip;
    else if (!dalamKutip && (huruf === "\n" || huruf === "\r")) break;
    else if (!dalamKutip && huruf === ",") koma++;
    else if (!dalamKutip && huruf === ";") titikKoma++;
  }
  return titikKoma > koma ? ";" : ",";
}

/** Mengurai CSV (RFC 4180: kutip ganda, `""` sebagai kutip, CRLF atau LF) menjadi sel mentah. */
export function uraiCsv(teksAsli: string): string[][] {
  const teks = teksAsli.replace(/^﻿/, "");
  const pemisah = tebakPemisah(teks);
  const hasil: string[][] = [];
  let baris: string[] = [];
  let sel = "";
  let dalamKutip = false;

  for (let i = 0; i < teks.length; i++) {
    const huruf = teks[i]!;
    if (dalamKutip) {
      if (huruf === '"' && teks[i + 1] === '"') {
        sel += '"';
        i++;
      } else if (huruf === '"') {
        dalamKutip = false;
      } else {
        sel += huruf;
      }
    } else if (huruf === '"') {
      dalamKutip = true;
    } else if (huruf === pemisah) {
      baris.push(sel);
      sel = "";
    } else if (huruf === "\n" || huruf === "\r") {
      if (huruf === "\r" && teks[i + 1] === "\n") i++;
      baris.push(sel);
      hasil.push(baris);
      baris = [];
      sel = "";
    } else {
      sel += huruf;
    }
  }
  if (sel !== "" || baris.length > 0) {
    baris.push(sel);
    hasil.push(baris);
  }
  return hasil;
}

/** Nama kolom dinormalkan: dipangkas, huruf kecil, spasi menjadi garis bawah ("Kode MK" → "kode_mk"). */
export const normalkanNamaKolom = (nama: string) => nama.trim().toLowerCase().replace(/\s+/g, "_");

/**
 * Baris pertama menjadi judul kolom; baris berikutnya menjadi data. Baris yang seluruh selnya kosong
 * dilewati, tetapi nomor barisnya tetap mengikuti lembar kerja agar mudah dicari pengguna.
 */
export function susunTabel(sel: string[][]): TabelImpor {
  const [judul = [], ...isi] = sel;
  const kolom = judul.map(normalkanNamaKolom);
  const baris: BarisImpor[] = [];
  isi.forEach((nilai, indeks) => {
    if (nilai.every((s) => s.trim() === "")) return;
    const data: Record<string, string> = {};
    kolom.forEach((nama, k) => {
      if (nama) data[nama] = (nilai[k] ?? "").trim();
    });
    baris.push({ nomor: indeks + 2, isi: data });
  });
  return { kolom: kolom.filter(Boolean), baris };
}

/** Kolom wajib yang tidak ada pada baris judul. */
export function kolomHilang(kolom: readonly string[], wajib: readonly string[]): string[] {
  return wajib.filter((nama) => !kolom.includes(nama));
}
