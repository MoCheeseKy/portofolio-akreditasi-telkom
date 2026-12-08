/*
 * Aturan berkas dokumen pendukung (SRS 2.4, KF-PDK-06; SDD 11.1). Format dikenali dari isi berkas
 * (*magic bytes*), bukan dari nama atau tipe yang dikirim peramban. Fungsi murni, dapat dipakai klien
 * untuk pemeriksaan awal; server selalu memeriksa ulang.
 */

/** 20 MB (SRS 2.4). */
export const BATAS_UKURAN_DOKUMEN = 20 * 1024 * 1024;

export const FORMAT_DOKUMEN = {
  pdf: { mime: "application/pdf", label: "PDF" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", label: "DOCX" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", label: "XLSX" },
  jpg: { mime: "image/jpeg", label: "JPG" },
  png: { mime: "image/png", label: "PNG" },
} as const;
export type EkstensiDokumen = keyof typeof FORMAT_DOKUMEN;

/** Nilai atribut `accept` pada isian berkas. */
export const TERIMA_DOKUMEN = ".pdf,.docx,.xlsx,.jpg,.jpeg,.png";

const awalan = (isi: Uint8Array, tanda: readonly number[]) => tanda.every((b, i) => isi[i] === b);

/** Apakah `isi` memuat teks ASCII `teks` (dipakai untuk mencari nama entri di dalam berkas ZIP). */
function memuat(isi: Uint8Array, teks: string): boolean {
  const cari = Array.from(teks, (c) => c.charCodeAt(0));
  outer: for (let i = 0; i <= isi.length - cari.length; i++) {
    for (let j = 0; j < cari.length; j++) if (isi[i + j] !== cari[j]) continue outer;
    return true;
  }
  return false;
}

/**
 * Mengenali format berkas dari isinya, lalu memastikan cocok dengan ekstensi nama berkas. `null` bila
 * format tidak didukung, isi tidak sesuai ekstensi, atau berkas rusak.
 */
export function kenaliFormatDokumen(namaBerkas: string, isi: Uint8Array): EkstensiDokumen | null {
  const ekstensi = namaBerkas.toLowerCase().split(".").pop() ?? "";
  if (awalan(isi, [0x25, 0x50, 0x44, 0x46, 0x2d])) return ekstensi === "pdf" ? "pdf" : null; // %PDF-
  if (awalan(isi, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return ekstensi === "png" ? "png" : null;
  if (awalan(isi, [0xff, 0xd8, 0xff])) return ekstensi === "jpg" || ekstensi === "jpeg" ? "jpg" : null;
  if (awalan(isi, [0x50, 0x4b, 0x03, 0x04])) {
    // DOCX dan XLSX sama-sama ZIP; dibedakan dari entri utamanya.
    if (ekstensi === "docx" && memuat(isi, "word/")) return "docx";
    if (ekstensi === "xlsx" && memuat(isi, "xl/")) return "xlsx";
  }
  return null;
}

/** Ukuran berkas untuk tampilan, misalnya "1,2 MB" atau "350 KB". */
export function labelUkuran(bita: number): string {
  if (bita >= 1024 * 1024) return `${(bita / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bita / 1024)).toLocaleString("id-ID")} KB`;
}

/** Nilai `kelasId` formulir unggah untuk dokumen tingkat mata kuliah (kolom `kelas_id` kosong). */
export const TINGKAT_MK = "mk";

/** Nilai `Content-Disposition` dengan nama asli berkas (RFC 6266), aman untuk nama non-ASCII. */
export function lampiran(namaBerkas: string): string {
  const ascii = namaBerkas.replace(/[^\x20-\x7E]|["\\]/g, "_");
  const utf8 = encodeURIComponent(namaBerkas).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}
