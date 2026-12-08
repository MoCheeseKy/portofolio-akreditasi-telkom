import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { catatAudit, lingkupMataKuliah, type Aktor } from "@/server/audit/record";
import { keJson } from "@/server/errors";

/*
 * Pembuatan otomatis Portofolio Mata Kuliah (KF-PMK-01, SDD 9.2). Satu portofolio untuk setiap
 * pasangan mata kuliah dan periode yang memiliki kelas; dibuat dalam transaksi yang sama ketika
 * kelas pertamanya dibuat lewat formulir atau impor, pada periode yang belum ditutup, termasuk
 * periode mendatang (keputusan pemilik produk, 6 Desember 2026).
 */

type Klien = Prisma.TransactionClient;

/** Membuat portofolio bila belum ada; dicatat sebagai TAMBAH atas nama pelaku yang membuat kelas. */
export async function pastikanPortofolioMk(tx: Klien, aktor: Aktor, mataKuliahId: number, periodeId: number) {
  const ada = await tx.portofolioMk.findUnique({
    where: { mataKuliahId_periodeAkademikId: { mataKuliahId, periodeAkademikId: periodeId } },
    select: { id: true },
  });
  if (ada) return ada.id;
  const baru = await tx.portofolioMk.create({ data: { mataKuliahId, periodeAkademikId: periodeId } });
  await catatAudit(tx, {
    ...aktor,
    aksi: "TAMBAH",
    namaTabel: "portofolio_mk",
    lingkup: await lingkupMataKuliah(tx, mataKuliahId),
    idRekaman: baru.id,
    dataSesudah: keJson(baru),
  });
  return baru.id;
}

/**
 * Dipanggil setelah kelas dihapus atau dipindah: portofolio yang tidak lagi memiliki kelas ikut
 * dihapus selama masih DRAF dan belum berisi apa pun (komponen, nilai, rekap, CQI, dokumen,
 * catatan tinjauan). Portofolio yang sudah berisi dibiarkan agar isinya tidak hilang.
 */
export async function rapikanPortofolioMk(tx: Klien, aktor: Aktor, mataKuliahId: number, periodeId: number) {
  const portofolio = await tx.portofolioMk.findUnique({
    where: { mataKuliahId_periodeAkademikId: { mataKuliahId, periodeAkademikId: periodeId } },
    include: {
      _count: { select: { komponenPenilaian: true, nilaiCpmkMahasiswa: true, rekapCpmkMk: true, cqiMk: true, dokumen: true, catatanTinjauan: true } },
    },
  });
  if (!portofolio || portofolio.status !== "DRAF") return;
  const { _count: jumlah, ...data } = portofolio;
  if (Object.values(jumlah).some((n) => n > 0)) return;
  const sisaKelas = await tx.kelas.count({ where: { mataKuliahId, periodeAkademikId: periodeId } });
  if (sisaKelas > 0) return;
  await tx.portofolioMk.delete({ where: { id: portofolio.id } });
  await catatAudit(tx, {
    ...aktor,
    aksi: "HAPUS",
    namaTabel: "portofolio_mk",
    lingkup: await lingkupMataKuliah(tx, mataKuliahId),
    idRekaman: portofolio.id,
    dataSebelum: keJson(data),
  });
}
