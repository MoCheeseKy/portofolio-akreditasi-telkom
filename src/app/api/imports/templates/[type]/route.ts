import { apakahJenisImpor } from "@/lib/imports/types";
import { gagal } from "@/lib/action-result";
import { responsGalatAkses } from "@/server/shared/errors";
import { wajibPeran } from "@/server/security/access/roles";
import { buatTemplat } from "@/server/modules/imports/files";

/** GET /api/imports/templates/[type] — unduh templat impor XLSX data induk (SDD 10.3, KF-DI-03). */
export async function GET(_permintaan: Request, { params }: RouteContext<"/api/imports/templates/[type]">) {
  const { type: jenis } = await params;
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
