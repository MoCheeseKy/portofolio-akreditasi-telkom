import { desimalWajib } from "@/lib/validation/form";
import type { BarisGagal } from "@/lib/imports/types";
import { normalkanNamaKolom, type TabelImpor } from "@/lib/imports/table";

/*
 * Impor nilai kelas dari berkas templat (KF-PMK-08, SRS 9.2): kolom `nim`, `nama`, lalu satu kolom per
 * komponen penilaian. Fungsi murni: berkas hanya dibaca dan divalidasi. Hasilnya mengisi tabel UI-10 sebagai
 * perubahan, lalu disimpan dosen lewat `simpanNilaiKelas` (keputusan pemilik produk, 6 Desember 2026).
 * Sel kosong tidak mengubah nilai tersimpan; berkas dengan baris bermasalah tidak dimuat sama sekali.
 */

export const KOLOM_NIM = "nim";
export const KOLOM_NAMA = "nama";

export interface KomponenImpor {
  id: number;
  nama: string;
}

export interface PesertaImpor {
  id: number;
  nim: string;
  aktif: boolean;
}

export interface SelImpor {
  kelasMahasiswaId: number;
  komponenPenilaianId: number;
  /** Teks desimal bertitik, misalnya "87.25". */
  nilai: string;
}

export interface HasilImporNilai {
  jumlahBaris: number;
  /** Sel terisi pada berkas; kosong bila ada baris gagal. */
  sel: SelImpor[];
  gagal: BarisGagal[];
}

export class GalatBerkasNilai extends Error {
  constructor(
    readonly kode: string,
    pesan: string,
  ) {
    super(pesan);
  }
}

const skemaNilai = desimalWajib("Nilai", 0, 100);

/** Judul kolom setiap komponen pada templat dan saat dibaca: nama komponen yang dinormalkan. */
export const judulKolomKomponen = (nama: string) => normalkanNamaKolom(nama);

/**
 * Memetakan kolom berkas ke komponen. Kolom `nim` wajib dan paling sedikit satu kolom komponen harus ada;
 * kolom komponen yang tidak ada berarti komponen itu tidak diubah. Kolom lain ditolak agar komponen yang
 * berganti nama tidak terlewat tanpa disadari.
 */
export function petakanKolomNilai(kolom: readonly string[], komponen: readonly KomponenImpor[]): Map<string, KomponenImpor> {
  if (!kolom.includes(KOLOM_NIM)) {
    throw new GalatBerkasNilai("KOLOM_TIDAK_LENGKAP", "Kolom nim tidak ditemukan. Gunakan templat nilai kelas ini tanpa mengubah judul kolom.");
  }
  const perJudul = new Map<string, KomponenImpor>();
  for (const k of komponen) {
    const judul = judulKolomKomponen(k.nama);
    if (perJudul.has(judul)) {
      throw new GalatBerkasNilai(
        "KOLOM_GANDA",
        `Nama komponen "${perJudul.get(judul)!.nama}" dan "${k.nama}" menjadi judul kolom yang sama. Minta Koordinator Mata Kuliah membedakan namanya.`,
      );
    }
    perJudul.set(judul, k);
  }

  const peta = new Map<string, KomponenImpor>();
  const asing: string[] = [];
  for (const nama of kolom) {
    if (nama === KOLOM_NIM || nama === KOLOM_NAMA) continue;
    const k = perJudul.get(nama);
    if (k) peta.set(nama, k);
    else asing.push(nama);
  }
  if (asing.length > 0) {
    throw new GalatBerkasNilai(
      "KOLOM_TIDAK_DIKENAL",
      `Kolom tidak dikenal: ${asing.join(", ")}. Judul kolom nilai harus sama dengan nama komponen pada rencana penilaian; unduh templat terbaru.`,
    );
  }
  if (peta.size === 0) {
    throw new GalatBerkasNilai("KOLOM_TIDAK_LENGKAP", "Berkas tidak memuat kolom nilai komponen mana pun. Unduh templat nilai kelas ini, lalu isi nilainya.");
  }
  return peta;
}

/** Membaca seluruh baris berkas menjadi sel nilai, atau daftar baris yang gagal beserta alasannya. */
export function bacaNilaiImpor(
  tabel: TabelImpor,
  komponen: readonly KomponenImpor[],
  peserta: readonly PesertaImpor[],
  kodeKelas: string,
): HasilImporNilai {
  const peta = petakanKolomNilai(tabel.kolom, komponen);
  const perNim = new Map(peserta.map((p) => [p.nim.toUpperCase(), p]));
  const barisNim = new Map<string, number>();
  const sel: SelImpor[] = [];
  const gagal: BarisGagal[] = [];

  for (const b of tabel.baris) {
    const nim = (b.isi[KOLOM_NIM] ?? "").trim();
    const alasan: string[] = [];
    const p = perNim.get(nim.toUpperCase());
    if (nim === "") alasan.push("NIM wajib diisi.");
    else if (barisNim.has(nim.toUpperCase())) alasan.push(`NIM yang sama sudah ada di baris ${barisNim.get(nim.toUpperCase())}. Hapus salah satunya.`);
    else if (!p) alasan.push(`NIM ${nim} bukan peserta kelas ${kodeKelas}. Periksa NIM atau tambahkan pesertanya lebih dulu.`);
    else if (!p.aktif) alasan.push("Mahasiswa ini mundur dari kelas sehingga tidak dinilai (AB-07). Hapus barisnya.");
    if (nim !== "" && !barisNim.has(nim.toUpperCase())) barisNim.set(nim.toUpperCase(), b.nomor);

    const selBaris: SelImpor[] = [];
    for (const [judul, k] of peta) {
      const teks = (b.isi[judul] ?? "").trim();
      if (teks === "") continue;
      const hasil = skemaNilai.safeParse(teks);
      if (!hasil.success) {
        alasan.push(`${k.nama}: ${hasil.error.issues[0]?.message ?? "nilai tidak valid."} Isian: ${teks}.`);
      } else if (p) {
        selBaris.push({ kelasMahasiswaId: p.id, komponenPenilaianId: k.id, nilai: hasil.data });
      }
    }

    if (alasan.length > 0) gagal.push({ baris: b.nomor, kunci: nim, alasan });
    else sel.push(...selBaris);
  }
  return { jumlahBaris: tabel.baris.length, sel: gagal.length > 0 ? [] : sel, gagal };
}
