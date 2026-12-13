import Link from "next/link";
import { FileDown, FileText } from "lucide-react";

import { DokumenPendukung } from "@/components/_shared/SupportingDocuments";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { labelUkuran } from "@/lib/validation/documents";
import { labelPeriode } from "@/lib/format/periods";
import { ZONA_WAKTU } from "@/lib/format/date";
import { daftarDokumenProdi } from "@/server/modules/portfolios/documents/program";
import { alasanPortofolioProdiTerkunci } from "@/server/shared/portfolio-guards";
import type { ambilPortofolioProdi } from "@/server/modules/portfolios/program/queries";
import { daftarRpsKontributor, JENIS_LAMPIRAN_PRODI, JUDUL_LAMPIRAN_PRODI, type JenisLampiranProdi } from "@/server/modules/portfolios/program/attachments";
import { Kartu } from "./CplRecap";

/*
 * Bagian 8 Portofolio Program Studi: Lampiran (KF-PPS-14, 15, 16). Rekap nilai CPMK dan matriks diunduh
 * sebagai XLSX bangkitan dari data terkini selama Draf dan disimpan beku saat finalisasi; RPS ditautkan dari
 * Portofolio Mata Kuliah Dikunci; bukti asesmen dan notulen rapat evaluasi CPL diunggah Kaprodi.
 */

type Data = NonNullable<Awaited<ReturnType<typeof ambilPortofolioProdi>>>;

const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA_WAKTU });

const KETERANGAN_LAMPIRAN: Record<JenisLampiranProdi, string> = {
  "rekap-nilai-cpmk": "Nilai setiap mahasiswa angkatan ini untuk setiap CPMK kontributor CPL, sama dengan yang dipakai rekapitulasi bagian 4.",
  matriks: "Matriks hubungan CPL–CPMK–mata kuliah beserta porsinya, sama dengan bagian 3.",
};

export async function Lampiran({ data, bolehUbah }: { data: Data; bolehUbah: boolean }) {
  const [rps, { jenis, dokumen }] = await Promise.all([daftarRpsKontributor(data.id), daftarDokumenProdi(data.id)]);
  const terkunci = alasanPortofolioProdiTerkunci({ status: data.status, periode: data.periodeAkademik }, "dokumennya");
  const final = data.status === "FINAL";

  return (
    <>
      <Kartu
        judul="Lampiran bangkitan Sistem"
        id="judul-lampiran-bangkitan"
        keterangan={
          final
            ? "Diunduh dari berkas yang disimpan saat portofolio difinalkan."
            : "Selama Draf, berkas dibangkitkan dari data terkini dan bertanda Draf. Salinan beku disimpan saat portofolio difinalkan."
        }
      >
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {(Object.keys(JENIS_LAMPIRAN_PRODI) as JenisLampiranProdi[]).map((j) => (
            <li key={j} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{JUDUL_LAMPIRAN_PRODI[j]}</span>
                <span className="text-xs text-muted-foreground">{KETERANGAN_LAMPIRAN[j]}</span>
              </div>
              <a
                href={`/api/reports/program-portfolios/${data.id}/attachments/${j}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
                aria-label={`Unduh ${JUDUL_LAMPIRAN_PRODI[j]} (XLSX)`}
              >
                <FileDown aria-hidden="true" />
                Unduh XLSX
              </a>
            </li>
          ))}
        </ul>
      </Kartu>

      <Kartu
        judul="RPS mata kuliah kontributor"
        id="judul-rps"
        keterangan={`Diambil dari Portofolio Mata Kuliah Dikunci terbaru hingga periode ${labelPeriode(data.periodeAkademik)} untuk setiap mata kuliah yang CPMK-nya berkontribusi pada CPL.`}
      >
        {rps.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada mata kuliah kontributor CPL pada kurikulum ini.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table aria-labelledby="judul-rps">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="px-4 py-3">Mata kuliah</TableHead>
                  <TableHead className="px-4 py-3">Portofolio</TableHead>
                  <TableHead className="px-4 py-3">Berkas RPS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rps.map((mk) => (
                  <TableRow key={mk.id}>
                    <TableCell className="px-4 py-3.5 align-top whitespace-normal">
                      <span className="font-mono text-xs">{mk.kode}</span> {mk.nama}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top">
                      {mk.portofolio ? (
                        <Link href={`/course-portfolios/${mk.portofolio.id}`} className="text-primary underline-offset-4 hover:underline">
                          {labelPeriode(mk.portofolio.periodeAkademik)}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">Belum ada yang dikunci</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3.5 align-top whitespace-normal">
                      {!mk.portofolio ? (
                        <span className="text-muted-foreground">Tidak tersedia</span>
                      ) : mk.portofolio.dokumen.length === 0 ? (
                        <span className="text-muted-foreground">RPS belum diunggah</span>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {mk.portofolio.dokumen.map((d) => (
                            <li key={d.id} className="flex items-center gap-2">
                              <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                              <a href={`/api/documents/${d.id}`} className="text-sm text-primary underline-offset-4 hover:underline">
                                {d.namaBerkas}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Kartu>

      <Kartu
        judul="Dokumen pendukung"
        id="judul-dokumen-prodi"
        keterangan="Bukti asesmen dan notulen rapat evaluasi CPL. Jenis wajib harus memiliki paling sedikit satu berkas sebelum portofolio difinalkan."
      >
        {bolehUbah && terkunci && <p className="text-sm text-muted-foreground">{terkunci.message}</p>}
        <DokumenPendukung
          pemilik={{ bidang: "portofolioProdiId", id: data.id }}
          jenis={jenis.map((j) => ({
            id: j.id,
            nama: j.nama,
            wajib: j.wajib,
            dibangkitkanSistem: j.dibangkitkanSistem,
            dokumen: dokumen
              .filter((d) => d.jenisDokumenId === j.id)
              .map((d) => ({
                id: d.id,
                namaBerkas: d.namaBerkas,
                ukuran: labelUkuran(d.ukuranBita),
                lokasi: null,
                pengunggah: d.pengunggah.name,
                diunggahPada: formatWaktu.format(d.dibuatPada),
                bolehHapus: bolehUbah && terkunci === null,
              })),
          }))}
          bolehUnggah={bolehUbah && terkunci === null}
        />
      </Kartu>
    </>
  );
}
