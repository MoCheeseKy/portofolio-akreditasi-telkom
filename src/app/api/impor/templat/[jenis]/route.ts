import { apakahJenisImpor } from "@/lib/impor/jenis";
import { gagal } from "@/lib/hasil-aksi";
import { responsGalatAkses } from "@/server/akses/galat";
import { wajibPeran } from "@/server/akses/peran";
import { buatTemplat } from "@/server/impor/berkas";

/** GET /api/impor/templat/[jenis] — unduh templat impor XLSX data induk (SDD 10.3, KF-DI-03). */
export async function GET(_permintaan: Request, { params }: RouteContext<"/api/impor/templat/[jenis]">) {
  const { jenis } = await params;
  try {
    await wajibPeran(["ADMIN"]);
  } catch (galat) {
    return responsGalatAkses(galat);
  }
  if (!apakahJenisImpor(jenis)) {
    return Response.json(gagal("TIDAK_DITEMUKAN", "Jenis impor tidak dikenal."), { status: 404 });
  }

  const isi = await buatTemplat(jenis);
  return new Response(isi, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="templat-impor-${jenis}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
