import { gagal } from "@/lib/action-result";
import { AksesDitolak, responsGalatAkses } from "@/server/shared/errors";
import { wajibLingkup, wajibPeran } from "@/server/security/access/roles";
import { buatTemplatNilai, namaBerkasTemplatNilai } from "@/server/modules/imports/grades";
import { ambilTabelNilai } from "@/server/modules/portfolios/grades/class-grades";

/** GET /api/classes/[id]/grades/template — templat impor nilai kelas berisi peserta aktif dan nilai tersimpan (SDD 10.3, KF-PMK-08). */
export async function GET(_permintaan: Request, { params }: RouteContext<"/api/classes/[id]/grades/template">) {
  const { id } = await params;
  try {
    await wajibPeran(["DOSEN"]);
    if (!/^\d{1,9}$/.test(id)) return Response.json(gagal("TIDAK_DITEMUKAN", "Kelas tidak ditemukan."), { status: 404 });
    await wajibLingkup({ jenis: "kelas", id: Number(id) });
  } catch (galat) {
    if (galat instanceof AksesDitolak) return responsGalatAkses(galat);
    throw galat;
  }

  const data = await ambilTabelNilai(Number(id));
  if (!data) return Response.json(gagal("TIDAK_DITEMUKAN", "Kelas atau Portofolio Mata Kuliahnya tidak ditemukan."), { status: 404 });
  if (data.komponen.length === 0) {
    return Response.json(gagal("RENCANA_KOSONG", "Rencana penilaian belum disusun Koordinator Mata Kuliah, sehingga templat nilai belum dapat dibuat."), { status: 400 });
  }

  const isi = await buatTemplatNilai(data);
  return new Response(isi, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${namaBerkasTemplatNilai(data)}"`,
      "Cache-Control": "no-store",
    },
  });
}
