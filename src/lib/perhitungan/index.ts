/**
 * Modul perhitungan capaian (SRS bagian 7, SDD bagian 8). Seluruh fungsi murni dan hanya
 * dijalankan di server (SRS 2.4). Konversi `Prisma.Decimal` → `Decimal` memakai `keDesimal`.
 */
export { Decimal, bulatkan, jumlahkan, keDesimal, type NilaiDesimal } from "./desimal";
export {
  hitungNilaiAkhir,
  hitungNilaiCpmk,
  hitungRekapCpmk,
  mencapaiCpmk,
  periksaBobotCpmk,
  periksaBobotKomponen,
  type MasalahBobotKomponen,
  type RekapCpmk,
} from "./mata-kuliah";
export {
  gabungRataRata,
  hitungBobotEfektif,
  hitungCapaianCpl,
  hitungSkorKontributor,
  type CapaianCpl,
  type KontributorCpl,
  type MetodeBobotCpl,
} from "./program-studi";
export { susunKesimpulan } from "./kesimpulan";
