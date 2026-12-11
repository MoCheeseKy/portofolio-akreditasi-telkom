import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";

import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { BilahPenyaringAudit, TombolRincianPerubahan, type ChipPenyaringAktif, type NilaiPenyaringAudit } from "@/components/_views/Audit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AksiAudit } from "@/generated/prisma/enums";
import { LABEL_AKSI, labelKunciPeran, labelTabel } from "@/lib/constants/audit";
import { ZONA_WAKTU } from "@/lib/format/date";
import { cekPeran } from "@/server/security/access/roles";
import {
  bacaPenyaringLog,
  daftarLogAudit,
  opsiPenyaringLog,
  rincianPerubahan,
  syaratLingkupLog,
  UKURAN_HALAMAN,
  type PenyaringLog,
} from "@/server/modules/audit/log";

export const metadata: Metadata = { title: "Log Audit" };

const FORMAT_WAKTU = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium", timeZone: ZONA_WAKTU });

/** UI-13: daftar aktivitas dengan penyaring pelaku, tanggal, dan objek dalam dialog, menurut lingkup peran (KF-PDK-01, 02). */
export default async function HalamanAudit({ searchParams }: PageProps<"/audit">) {
  const akses = await cekPeran(["ADMIN", "PENJAMIN_MUTU", "KAPRODI"]);
  const syarat = akses.ok ? syaratLingkupLog(akses.data.lingkup) : null;
  return (
    <Halaman judul="Log Audit" subjudul="Riwayat perubahan data menurut lingkup peran aktif Anda; log hanya dapat ditambah oleh Sistem" varian="polos">
      {syarat ? (
        <Isi syarat={syarat} parameter={await searchParams} />
      ) : (
        <AksesDitolak pesan={akses.ok ? "Halaman ini hanya untuk Admin, Penjamin Mutu, dan Kaprodi." : akses.pesan} />
      )}
    </Halaman>
  );
}

type Syarat = NonNullable<ReturnType<typeof syaratLingkupLog>>;

async function Isi({ syarat, parameter }: { syarat: Syarat; parameter: Record<string, string | string[] | undefined> }) {
  const { penyaring, tidakValid } = bacaPenyaringLog(parameter);
  const [{ jumlah, baris }, opsi] = await Promise.all([daftarLogAudit(syarat, penyaring), opsiPenyaringLog(syarat)]);
  const jumlahHalaman = Math.max(1, Math.ceil(jumlah / UKURAN_HALAMAN));
  const awal = jumlah === 0 ? 0 : (penyaring.halaman - 1) * UKURAN_HALAMAN + 1;
  const akhir = Math.min(jumlah, penyaring.halaman * UKURAN_HALAMAN);

  const nilaiAwal: NilaiPenyaringAudit = {
    pelaku: penyaring.pelaku === undefined ? "" : String(penyaring.pelaku),
    objek: penyaring.objek ?? "",
    aksi: penyaring.aksi ?? "",
    idRekaman: penyaring.idRekaman === undefined ? "" : String(penyaring.idRekaman),
    dari: penyaring.dari ?? "",
    sampai: penyaring.sampai ?? "",
  };

  const opsiModal = {
    pelaku: [{ nilai: "", label: "Semua pelaku" }, ...opsi.pelaku.map((p) => ({ nilai: String(p.id), label: p.name }))],
    objek: [{ nilai: "", label: "Semua objek" }, ...opsi.objek.map((o) => ({ nilai: o, label: labelTabel(o) }))],
    aksi: [{ nilai: "", label: "Semua aksi" }, ...Object.values(AksiAudit).map((a) => ({ nilai: a, label: LABEL_AKSI[a] }))],
  };

  const chipAktif: ChipPenyaringAktif[] = [];
  if (penyaring.pelaku !== undefined) {
    const namaPelaku = opsi.pelaku.find((p) => p.id === penyaring.pelaku)?.name ?? `ID ${penyaring.pelaku}`;
    chipAktif.push({ kunci: "pelaku", label: "Pelaku", nilaiTampil: namaPelaku });
  }
  if (penyaring.objek) {
    chipAktif.push({ kunci: "objek", label: "Objek", nilaiTampil: labelTabel(penyaring.objek) });
  }
  if (penyaring.aksi) {
    chipAktif.push({ kunci: "aksi", label: "Aksi", nilaiTampil: LABEL_AKSI[penyaring.aksi] });
  }
  if (penyaring.idRekaman !== undefined) {
    chipAktif.push({ kunci: "idRekaman", label: "ID rekaman", nilaiTampil: `#${penyaring.idRekaman}` });
  }
  if (penyaring.dari) {
    chipAktif.push({ kunci: "dari", label: "Dari", nilaiTampil: penyaring.dari });
  }
  if (penyaring.sampai) {
    chipAktif.push({ kunci: "sampai", label: "Sampai", nilaiTampil: penyaring.sampai });
  }

  const ringkasanEntri = jumlah === 0 ? "Tidak ada entri" : `Menampilkan ${awal}–${akhir} dari ${jumlah} entri`;

  return (
    <div className="flex flex-col gap-4">
      {tidakValid.length > 0 && (
        <Alert>
          <AlertDescription>
            Penyaring berikut tidak valid sehingga diabaikan: {tidakValid.join(", ")}. Periksa isiannya, lalu terapkan lagi.
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="judul-log" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <BilahPenyaringAudit
          judulId="judul-log"
          ringkasanEntri={ringkasanEntri}
          nilaiAwal={nilaiAwal}
          opsi={opsiModal}
          chipAktif={chipAktif}
        />

        {baris.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border px-6 py-14 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList aria-hidden="true" className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Tidak ada aktivitas yang cocok</p>
              <p className="text-xs text-muted-foreground">
                {chipAktif.length > 0
                  ? "Coba ubah atau hapus sebagian penyaring untuk melihat riwayat perubahan lainnya."
                  : "Belum ada catatan perubahan data dalam lingkup peran aktif Anda."}
              </p>
            </div>
            {chipAktif.length > 0 && (
              <Link href="/audit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Atur ulang penyaring
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table aria-label="Log audit">
              <TableHeader className="bg-muted/45">
                <TableRow>
                  <TableHead className="px-4 py-3">Waktu (WIB)</TableHead>
                  <TableHead className="px-4 py-3">Pelaku</TableHead>
                  <TableHead className="px-4 py-3">Aksi</TableHead>
                  <TableHead className="px-4 py-3">Objek</TableHead>
                  <TableHead className="px-4 py-3">Rincian</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {baris.map((b) => {
                  const rincian = rincianPerubahan(b.dataSebelum, b.dataSesudah);
                  const waktu = FORMAT_WAKTU.format(b.dibuatPada);
                  const pelaku = b.pengguna?.name ?? "Sistem";
                  const peran = labelKunciPeran(b.peranAktif);
                  const aksiVarian = b.aksi === "HAPUS" ? "destructive" : b.aksi === "TAMBAH" ? "success" : "secondary";
                  const objekLabel = labelTabel(b.namaTabel);

                  return (
                    <TableRow key={b.id.toString()} className="transition-colors hover:bg-muted/35">
                      <TableCell className="px-4 py-3.5 align-top text-xs whitespace-nowrap text-muted-foreground">{waktu}</TableCell>
                      <TableCell className="min-w-44 px-4 py-3.5 align-top whitespace-normal">
                        <span className="text-sm font-medium text-foreground">{pelaku}</span>
                        {peran && (
                          <span className="mt-0.5 block text-xs text-muted-foreground" title={b.peranAktif ?? undefined}>
                            {peran}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 align-top">
                        <Badge variant={aksiVarian}>{LABEL_AKSI[b.aksi]}</Badge>
                      </TableCell>
                      <TableCell className="min-w-40 px-4 py-3.5 align-top whitespace-normal">
                        <span className="text-sm text-foreground">{objekLabel}</span>
                        <span className="mt-0.5 block font-mono text-xs text-muted-foreground">ID {b.idRekaman}</span>
                      </TableCell>
                      <TableCell className="min-w-52 px-4 py-3.5 align-top whitespace-normal">
                        <div className="flex flex-col items-start gap-1.5">
                          {b.alasan && (
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              <span className="font-medium text-foreground">Alasan:</span> {b.alasan}
                            </p>
                          )}
                          {rincian.length === 0 ? (
                            <span className="text-xs text-muted-foreground">
                              Tanpa rincian data{b.alamatIp ? ` · IP ${b.alamatIp}` : ""}
                            </span>
                          ) : (
                            <TombolRincianPerubahan
                              entri={{
                                waktu,
                                pelaku,
                                peran,
                                aksiLabel: LABEL_AKSI[b.aksi],
                                aksiVarian,
                                objekLabel,
                                idRekaman: String(b.idRekaman),
                                alasan: b.alasan,
                                alamatIp: b.alamatIp,
                                adaSebelumDanSesudah: Boolean(b.dataSebelum && b.dataSesudah),
                              }}
                              rincian={rincian}
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {jumlahHalaman > 1 && (
          <nav aria-label="Halaman log audit" className="flex items-center justify-between gap-2 border-t border-border pt-4">
            <TautanHalaman penyaring={penyaring} halaman={penyaring.halaman - 1} aktif={penyaring.halaman > 1}>
              <ChevronLeft aria-hidden="true" /> Sebelumnya
            </TautanHalaman>
            <span className="text-xs text-muted-foreground sm:text-sm">
              Halaman {Math.min(penyaring.halaman, jumlahHalaman)} dari {jumlahHalaman}
            </span>
            <TautanHalaman penyaring={penyaring} halaman={penyaring.halaman + 1} aktif={penyaring.halaman < jumlahHalaman}>
              Berikutnya <ChevronRight aria-hidden="true" />
            </TautanHalaman>
          </nav>
        )}
      </section>
    </div>
  );
}

function TautanHalaman({ penyaring, halaman, aktif, children }: { penyaring: PenyaringLog; halaman: number; aktif: boolean; children: ReactNode }) {
  const kelas = buttonVariants({ variant: "outline", size: "sm" });
  if (!aktif) {
    return (
      <span aria-disabled="true" className={`${kelas} pointer-events-none opacity-50`}>
        {children}
      </span>
    );
  }
  const parameter = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...penyaring, halaman })) {
    if (v !== undefined) parameter.set(k, String(v));
  }
  return (
    <Link href={`/audit?${parameter.toString()}`} className={kelas}>
      {children}
    </Link>
  );
}
