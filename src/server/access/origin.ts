import "server-only";

import { env } from "@/lib/env";
import { gagal } from "@/lib/action-result";

/*
 * Pemeriksaan header `Origin` untuk Route Handler yang mengubah data (SDD 11.1, KNF-07). Server Action sudah
 * diperiksa Next.js; Route Handler tidak, sehingga permintaan lintas situs yang membawa cookie sesi harus ditolak
 * di sini. Asal sah: alamat aplikasi (`BETTER_AUTH_URL`) atau host yang menerima permintaan, seperti
 * pemeriksaan bawaan Server Action.
 */

/** Fungsi murni: apakah `origin` berasal dari aplikasi ini. Permintaan tanpa `Origin` ditolak. */
export function asalSah(origin: string | null, hostPermintaan: string | null, urlAplikasi: string): boolean {
  if (!origin || origin === "null") return false;
  let asal: URL;
  try {
    asal = new URL(origin);
  } catch {
    return false;
  }
  if (asal.origin === new URL(urlAplikasi).origin) return true;
  return hostPermintaan !== null && asal.host === hostPermintaan;
}

/** Respons 403 bila permintaan bukan dari halaman Sistem; `null` bila sah. */
export function tolakAsalAsing(permintaan: Request): Response | null {
  const kepala = permintaan.headers;
  const host = kepala.get("x-forwarded-host") ?? kepala.get("host");
  if (asalSah(kepala.get("origin"), host, env().BETTER_AUTH_URL)) return null;
  return Response.json(gagal("ASAL_DITOLAK", "Permintaan ditolak karena tidak dikirim dari halaman Sistem. Muat ulang halaman, lalu coba lagi."), {
    status: 403,
  });
}
