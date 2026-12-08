/** AB-13 — Kalimat kesimpulan umum Portofolio Program Studi. */
import { Decimal } from "./desimal";

/** Menulis angka dengan koma desimal dan tanpa nol berlebih, misalnya 75 → "75", 72.5 → "72,5". */
function formatAngka(nilai: Decimal): string {
  return nilai.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed().replace(".", ",");
}

/**
 * "Secara umum, dari [diukur] CPL yang diukur, sebanyak [tercapai] CPL telah tercapai dengan
 * persentase capaian minimal [S]%. [diukur − tercapai] CPL belum tercapai dan akan
 * ditindaklanjuti pada tahun ajaran berikutnya melalui rencana perbaikan."
 *
 * CPL berstatus belum diukur tidak termasuk dalam `jumlahDiukur`.
 */
export function susunKesimpulan(jumlahDiukur: number, jumlahTercapai: number, standar: Decimal): string {
  if (!Number.isInteger(jumlahDiukur) || !Number.isInteger(jumlahTercapai)) {
    throw new RangeError("Jumlah CPL harus berupa bilangan bulat.");
  }
  if (jumlahDiukur < 0 || jumlahTercapai < 0 || jumlahTercapai > jumlahDiukur) {
    throw new RangeError(
      `Jumlah CPL tercapai (${jumlahTercapai}) harus di antara 0 dan jumlah CPL diukur (${jumlahDiukur}).`,
    );
  }

  const jumlahBelum = jumlahDiukur - jumlahTercapai;
  return (
    `Secara umum, dari ${jumlahDiukur} CPL yang diukur, sebanyak ${jumlahTercapai} CPL telah tercapai ` +
    `dengan persentase capaian minimal ${formatAngka(standar)}%. ${jumlahBelum} CPL belum tercapai ` +
    `dan akan ditindaklanjuti pada tahun ajaran berikutnya melalui rencana perbaikan.`
  );
}
