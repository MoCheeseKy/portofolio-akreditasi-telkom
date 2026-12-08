/*
 * Kemajuan input nilai per kelas (KF-LAP-07) sebagai fungsi murni. Hanya peserta AKTIF yang dihitung (AB-07);
 * sel yang dibutuhkan = peserta aktif × komponen rencana penilaian. Persentase memakai bilangan bulat karena
 * hanya untuk tampilan kemajuan, bukan nilai akademik.
 */

export interface KemajuanKelas {
  pesertaAktif: number;
  jumlahKomponen: number;
  /** Sel nilai peserta aktif yang sudah terisi. */
  terisi: number;
  dibutuhkan: number;
  /** Peserta aktif yang memiliki nilai pada semua komponen. */
  pesertaLengkap: number;
  /** 0–100, dibulatkan ke bawah agar 100 hanya tampil bila semua sel terisi; `null` bila tidak ada sel yang dibutuhkan. */
  persen: number | null;
}

export function susunKemajuan(
  kelasIds: readonly number[],
  peserta: readonly { id: number; kelasId: number }[],
  komponenIds: readonly number[],
  nilai: readonly { kelasMahasiswaId: number; komponenId: number }[],
): Map<number, KemajuanKelas> {
  const komponen = new Set(komponenIds);
  const terisiPeserta = new Map<number, number>();
  for (const n of nilai) {
    if (komponen.has(n.komponenId)) terisiPeserta.set(n.kelasMahasiswaId, (terisiPeserta.get(n.kelasMahasiswaId) ?? 0) + 1);
  }

  const hasil = new Map<number, KemajuanKelas>();
  for (const kelasId of kelasIds) {
    const milik = peserta.filter((p) => p.kelasId === kelasId);
    const terisi = milik.reduce((jumlah, p) => jumlah + (terisiPeserta.get(p.id) ?? 0), 0);
    const dibutuhkan = milik.length * komponen.size;
    hasil.set(kelasId, {
      pesertaAktif: milik.length,
      jumlahKomponen: komponen.size,
      terisi,
      dibutuhkan,
      pesertaLengkap: komponen.size === 0 ? 0 : milik.filter((p) => (terisiPeserta.get(p.id) ?? 0) >= komponen.size).length,
      persen: dibutuhkan === 0 ? null : Math.floor((terisi * 100) / dibutuhkan),
    });
  }
  return hasil;
}
