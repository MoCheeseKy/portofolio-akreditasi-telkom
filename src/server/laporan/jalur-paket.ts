/*
 * Susunan berkas paket bukti ZIP (KF-LAP-05). Keputusan pemilik produk (7 Desember 2026): PDF portofolio di akar
 * arsip, dokumen milik portofolio itu dalam satu folder per jenis dokumen. Fungsi murni agar dapat diuji.
 */

export interface DokumenPaket {
  namaBerkas: string;
  /** Nama jenis dokumen (`ref_jenis_dokumen.nama`), menjadi nama folder. */
  jenis: string;
  /** Kode kelas untuk dokumen tingkat kelas; menjadi awalan nama berkas. */
  kelas: string | null;
}

/** Bagian jalur tanpa karakter yang bermasalah di sistem berkas dan tanpa titik atau spasi di ujung. */
export function amankanBagian(teks: string): string {
  const bersih = teks
    .replace(/[/\:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^[\s.]+|[\s.]+$/g, "")
    .slice(0, 150);
  return bersih || "berkas";
}

/** Menambahkan " (2)", " (3)", dan seterusnya sebelum ekstensi bila jalur sudah dipakai (tanpa membedakan huruf besar). */
function unik(jalur: string, terpakai: Set<string>): string {
  let hasil = jalur;
  const titik = jalur.lastIndexOf(".");
  const garis = jalur.lastIndexOf("/");
  const [dasar, ekstensi] = titik > garis + 1 ? [jalur.slice(0, titik), jalur.slice(titik)] : [jalur, ""];
  for (let n = 2; terpakai.has(hasil.toLowerCase()); n++) hasil = `${dasar} (${n})${ekstensi}`;
  terpakai.add(hasil.toLowerCase());
  return hasil;
}

/** Jalur di dalam arsip: berkas PDF di akar, lalu setiap dokumen dengan urutan yang sama dengan masukan. */
export function susunJalurPaket(namaPdf: string, dokumen: readonly DokumenPaket[]): { pdf: string; dokumen: string[] } {
  const terpakai = new Set<string>();
  const pdf = unik(amankanBagian(namaPdf), terpakai);
  return {
    pdf,
    dokumen: dokumen.map((d) => {
      const nama = d.kelas ? `${d.kelas} - ${d.namaBerkas}` : d.namaBerkas;
      return unik(`${amankanBagian(d.jenis)}/${amankanBagian(nama)}`, terpakai);
    }),
  };
}
