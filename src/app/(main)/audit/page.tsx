import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { BidangPilihan } from "@/components/_shared/FormFields/SelectField";
import { AksesDitolak } from "@/components/_shared/AccessDenied";
import { Halaman } from "@/components/_shared/PageContainer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

/** UI-13: daftar aktivitas dengan penyaring pelaku, tanggal, dan objek, menurut lingkup peran (KF-PDK-01, 02). */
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

  return (
    <div className="flex flex-col gap-6">
      <form method="get" action="/audit" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm" aria-label="Penyaring log audit">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <BidangPilihan
            name="pelaku"
            label="Pelaku"
            nilaiAwal={penyaring.pelaku === undefined ? "" : String(penyaring.pelaku)}
            opsi={[{ nilai: "", label: "Semua pelaku" }, ...opsi.pelaku.map((p) => ({ nilai: String(p.id), label: p.name }))]}
          />
          <BidangPilihan
            name="objek"
            label="Objek"
            nilaiAwal={penyaring.objek ?? ""}
            opsi={[{ nilai: "", label: "Semua objek" }, ...opsi.objek.map((o) => ({ nilai: o, label: labelTabel(o) }))]}
          />
          <BidangPilihan
            name="aksi"
            label="Aksi"
            nilaiAwal={penyaring.aksi ?? ""}
            opsi={[{ nilai: "", label: "Semua aksi" }, ...Object.values(AksiAudit).map((a) => ({ nilai: a, label: LABEL_AKSI[a] }))]}
          />
          <Bidang id="penyaring-id" label="ID rekaman">
            <Input id="penyaring-id" name="idRekaman" inputMode="numeric" defaultValue={penyaring.idRekaman ?? ""} placeholder="Misalnya 12" />
          </Bidang>
          <Bidang id="penyaring-dari" label="Tanggal dari">
            <Input id="penyaring-dari" name="dari" type="date" defaultValue={penyaring.dari ?? ""} />
          </Bidang>
          <Bidang id="penyaring-sampai" label="Tanggal sampai">
            <Input id="penyaring-sampai" name="sampai" type="date" defaultValue={penyaring.sampai ?? ""} />
          </Bidang>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link href="/audit" className={buttonVariants({ variant: "outline" })}>
            Atur ulang
          </Link>
          <Button type="submit" iconStart={<Search aria-hidden="true" />}>
            Terapkan penyaring
          </Button>
        </div>
      </form>

      {tidakValid.length > 0 && (
        <Alert>
          <AlertDescription>
            Penyaring berikut tidak valid sehingga diabaikan: {tidakValid.join(", ")}. Periksa isiannya, lalu terapkan lagi.
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="judul-log" className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="judul-log" className="type-subtitle-2-semibold">
            Aktivitas
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {jumlah === 0 ? "Tidak ada entri" : `Entri ${awal}–${akhir} dari ${jumlah}`}
          </p>
        </div>
        {baris.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Tidak ada aktivitas yang cocok dengan penyaring.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table aria-label="Log audit">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Waktu (WIB)</TableHead>
                  <TableHead>Pelaku</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>Objek</TableHead>
                  <TableHead>Rincian</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {baris.map((b) => {
                  const rincian = rincianPerubahan(b.dataSebelum, b.dataSesudah);
                  return (
                    <TableRow key={b.id.toString()}>
                      <TableCell className="align-top text-xs whitespace-nowrap">{FORMAT_WAKTU.format(b.dibuatPada)}</TableCell>
                      <TableCell className="min-w-40 align-top whitespace-normal">
                        <span className="text-sm">{b.pengguna?.name ?? "Sistem"}</span>
                        {b.peranAktif && (
                          <span className="block text-xs text-muted-foreground" title={b.peranAktif}>
                            {labelKunciPeran(b.peranAktif)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <Badge variant={b.aksi === "HAPUS" ? "destructive" : b.aksi === "TAMBAH" ? "success" : "secondary"}>{LABEL_AKSI[b.aksi]}</Badge>
                      </TableCell>
                      <TableCell className="min-w-36 align-top whitespace-normal">
                        <span className="text-sm">{labelTabel(b.namaTabel)}</span>
                        <span className="block font-mono text-xs text-muted-foreground">ID {b.idRekaman}</span>
                      </TableCell>
                      <TableCell className="min-w-72 align-top whitespace-normal">
                        {b.alasan && (
                          <p className="mb-1 text-xs">
                            <span className="font-medium">Alasan:</span> {b.alasan}
                          </p>
                        )}
                        {rincian.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Tanpa rincian data</span>
                        ) : (
                          <details className="text-xs">
                            <summary className="cursor-pointer text-primary">
                              {rincian.length} bidang{b.dataSebelum && b.dataSesudah ? " berubah" : ""}
                            </summary>
                            <table className="mt-2 w-full border-collapse">
                              <thead>
                                <tr className="text-left text-muted-foreground">
                                  <th scope="col" className="py-1 pr-2 font-medium">
                                    Bidang
                                  </th>
                                  <th scope="col" className="py-1 pr-2 font-medium">
                                    Sebelum
                                  </th>
                                  <th scope="col" className="py-1 font-medium">
                                    Sesudah
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {rincian.map((r) => (
                                  <tr key={r.bidang} className="border-t border-border align-top">
                                    <th scope="row" className="py-1 pr-2 text-left font-mono font-normal">
                                      {r.bidang}
                                    </th>
                                    <td className="py-1 pr-2 break-all">{r.sebelum}</td>
                                    <td className="py-1 break-all">{r.sesudah}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {b.alamatIp && <p className="mt-1 text-muted-foreground">Alamat IP: {b.alamatIp}</p>}
                          </details>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {jumlahHalaman > 1 && (
          <nav aria-label="Halaman log audit" className="flex items-center justify-between gap-2">
            <TautanHalaman penyaring={penyaring} halaman={penyaring.halaman - 1} aktif={penyaring.halaman > 1}>
              <ChevronLeft aria-hidden="true" /> Sebelumnya
            </TautanHalaman>
            <span className="text-sm text-muted-foreground">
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

function Bidang({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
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
