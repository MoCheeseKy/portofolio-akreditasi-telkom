import { timingSafeEqual } from "node:crypto";

import { prisma } from "@/server/infra/db";
import { env } from "@/server/infra/env";
import { berhasil, gagal } from "@/lib/action-result";
import { kirimSurelNotifikasi } from "@/server/modules/notifications/service";
import { catatPengingatTerjadwal } from "@/server/modules/notifications/scheduled";

/*
 * GET /api/cron/notifications — pengingat terjadwal KF-PDK-04 (tenggat input nilai H-7 dan H-1, CQI jatuh tempo),
 * dipanggil sekali sehari oleh Vercel Cron (`vercel.json`) atau cron server dengan
 * `Authorization: Bearer <CRON_SECRET>` (keputusan pemilik produk, 7 Desember 2026). Bukan rute pengguna:
 * tidak memakai sesi; tanpa `CRON_SECRET` di lingkungan, rute ini nonaktif.
 */

export const dynamic = "force-dynamic";

function sah(header: string | null, rahasia: string): boolean {
  const diharapkan = Buffer.from(`Bearer ${rahasia}`);
  const diterima = Buffer.from(header ?? "");
  return diterima.length === diharapkan.length && timingSafeEqual(diterima, diharapkan);
}

export async function GET(permintaan: Request) {
  const rahasia = env().CRON_SECRET;
  if (!rahasia) {
    return Response.json(gagal("TIDAK_AKTIF", "Pengingat terjadwal nonaktif karena CRON_SECRET belum diisi di lingkungan server."), { status: 503 });
  }
  if (!sah(permintaan.headers.get("authorization"), rahasia)) {
    return Response.json(gagal("TIDAK_BERWENANG", "Header Authorization tidak sesuai dengan CRON_SECRET."), { status: 401 });
  }

  const hasil = await prisma.$transaction((tx) => catatPengingatTerjadwal(tx), { timeout: 60_000 });
  const surelGagal = await kirimSurelNotifikasi(hasil.surel);
  return Response.json(berhasil({ tenggat: hasil.tenggat, cqi: hasil.cqi, surelTerkirim: hasil.surel.length - surelGagal, surelGagal }), {
    headers: { "Cache-Control": "no-store" },
  });
}
