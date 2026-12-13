"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, Trash2, Upload } from "lucide-react";

import { KonfirmasiAksi } from "@/components/_shared/ConfirmAction";
import { BidangIsian } from "@/components/_shared/FormFields/InputField";
import { BidangPilihan, type OpsiPilihan } from "@/components/_shared/FormFields/SelectField";
import { DialogFormulir } from "@/components/_shared/FormDialog";
import { AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { BATAS_UKURAN_DOKUMEN, labelUkuran, TERIMA_DOKUMEN } from "@/lib/validation/documents";
import { gagal, type HasilAksi } from "@/lib/action-result";

export interface BarisDokumen {
  id: number;
  namaBerkas: string;
  ukuran: string;
  /** Keterangan pemilik berkas, misalnya "Kelas IF-47-01" atau "Tingkat mata kuliah"; `null` bila tidak perlu. */
  lokasi: string | null;
  pengunggah: string;
  diunggahPada: string;
  bolehHapus: boolean;
}

export interface JenisDokumen {
  id: number;
  nama: string;
  wajib: boolean;
  dibangkitkanSistem: boolean;
  dokumen: BarisDokumen[];
}

/** Portofolio pemilik dokumen, dikirim sebagai isian tersembunyi formulir unggah `POST /api/documents`. */
export type PemilikDokumen = { bidang: "portofolioMkId" | "portofolioProdiId"; id: number };

interface DokumenPendukungProps {
  pemilik: PemilikDokumen;
  jenis: JenisDokumen[];
  /**
   * Pilihan kelas formulir unggah Portofolio Mata Kuliah; `TINGKAT_MK` (`@/lib/dokumen`) untuk dokumen tingkat
   * mata kuliah, hanya Koordinator. Tanpa pilihan ini formulir tidak menanyakan kelas.
   */
  opsiKelas?: OpsiPilihan[];
  bolehUnggah: boolean;
  /** Keterangan jenis bangkitan Sistem yang belum memiliki berkas. */
  keteranganBangkitan?: string;
}

/**
 * Daftar periksa, unggah, unduh, dan hapus dokumen pendukung: bagian 6 Portofolio Mata Kuliah (KF-PMK-15,
 * KF-PDK-06, 07) dan bagian 8 Portofolio Program Studi (KF-PPS-16).
 */
export function DokumenPendukung({ pemilik, jenis, opsiKelas, bolehUnggah, keteranganBangkitan }: DokumenPendukungProps) {
  const router = useRouter();
  const opsiJenis = jenis.filter((j) => !j.dibangkitkanSistem).map((j) => ({ nilai: String(j.id), label: j.nama }));
  const formulir = { pemilik, opsiJenis, opsiKelas, segarkan: () => router.refresh() };

  const hapus = async (id: number): Promise<HasilAksi<unknown>> => {
    const hasil = await kirim(`/api/documents/${id}`, { method: "DELETE" });
    if (hasil.ok) router.refresh();
    return hasil;
  };

  return (
    <div className="flex flex-col gap-4">
      {bolehUnggah && (
        <div>
          <FormulirUnggah
            {...formulir}
            pemicu={<DialogTrigger render={<Button variant="outline" iconStart={<Upload aria-hidden="true" />} />}>Unggah dokumen</DialogTrigger>}
          />
        </div>
      )}
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Daftar periksa dokumen">
        {jenis.map((j) => (
          <li key={j.id} className="flex flex-col gap-2.5 p-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{j.nama}</span>
                {j.dibangkitkanSistem ? (
                  <Badge variant="secondary">Dibangkitkan Sistem</Badge>
                ) : j.wajib ? (
                  <Badge variant="outline">Wajib</Badge>
                ) : (
                  <Badge variant="secondary">Opsional</Badge>
                )}
                <StatusJenis jenis={j} />
              </div>
              {bolehUnggah && !j.dibangkitkanSistem && (
                <FormulirUnggah
                  {...formulir}
                  jenisAwal={String(j.id)}
                  pemicu={
                    <DialogTrigger
                      render={<Button variant="ghost" size="sm" iconStart={<Upload aria-hidden="true" />} aria-label={`Unggah ${j.nama}`} />}
                    >
                      Unggah
                    </DialogTrigger>
                  }
                />
              )}
            </div>
            {j.dibangkitkanSistem && j.dokumen.length === 0 && keteranganBangkitan && (
              <p className="text-xs text-muted-foreground">{keteranganBangkitan}</p>
            )}
            {j.dokumen.length > 0 && (
              <ul className="flex flex-col gap-1">
                {j.dokumen.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <a
                          href={`/api/documents/${d.id}`}
                          className="block truncate text-sm font-medium text-primary underline-offset-4 hover:underline"
                          title={`Unduh ${d.namaBerkas}`}
                        >
                          {d.namaBerkas}
                        </a>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          {[d.lokasi, d.ukuran, d.pengunggah, d.diunggahPada]
                            .filter((item): item is string => Boolean(item))
                            .map((item, idx) => (
                              <span key={`${idx}-${item}`}>{item}</span>
                            ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={`/api/documents/${d.id}`}
                        aria-label={`Unduh ${d.namaBerkas}`}
                        title="Unduh"
                        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <Download aria-hidden="true" className="size-4" />
                      </a>
                      {d.bolehHapus && (
                        <KonfirmasiAksi
                          pemicu={
                            <AlertDialogTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Hapus ${d.namaBerkas}`}
                                  title="Hapus"
                                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                />
                              }
                            >
                              <Trash2 aria-hidden="true" />
                            </AlertDialogTrigger>
                          }
                          judul="Hapus dokumen?"
                          deskripsi={`Berkas "${d.namaBerkas}" akan dihapus dari portofolio dan penyimpanan. Penghapusan tercatat di log audit.`}
                          labelKonfirmasi="Hapus"
                          varian="destructive"
                          aksi={() => hapus(d.id)}
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusJenis({ jenis }: { jenis: JenisDokumen }) {
  const jumlah = jenis.dokumen.length;
  if (jumlah > 0) return <span className="text-xs text-muted-foreground">{jumlah} berkas</span>;
  if (jenis.dibangkitkanSistem) return null;
  return <span className={jenis.wajib ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>Belum ada</span>;
}

/** Permintaan ke Route Handler dokumen; respons yang bukan `HasilAksi` diubah menjadi pesan yang dapat dipahami. */
async function kirim(url: string, init: RequestInit): Promise<HasilAksi<unknown>> {
  try {
    const respons = await fetch(url, init);
    const isi: unknown = await respons.json().catch(() => null);
    if (isi && typeof isi === "object" && "ok" in isi) return isi as HasilAksi<unknown>;
    return gagal("GALAT_SERVER", `Server menolak permintaan (HTTP ${respons.status}). Muat ulang halaman, lalu coba lagi.`);
  } catch {
    return gagal("JARINGAN", "Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.");
  }
}

interface FormulirUnggahProps {
  pemilik: PemilikDokumen;
  opsiJenis: OpsiPilihan[];
  opsiKelas?: OpsiPilihan[];
  jenisAwal?: string;
  pemicu: ReactNode;
  segarkan: () => void;
}

function FormulirUnggah({ pemilik, opsiJenis, opsiKelas, jenisAwal, pemicu, segarkan }: FormulirUnggahProps) {
  const unggah = async (_sebelumnya: HasilAksi<unknown> | null, formData: FormData): Promise<HasilAksi<unknown>> => {
    const berkas = formData.get("berkas");
    // Pemeriksaan awal agar berkas besar tidak dikirim percuma; server tetap memeriksa ulang.
    if (berkas instanceof File && berkas.size > BATAS_UKURAN_DOKUMEN) {
      return gagal("VALIDASI", "Periksa kembali isian yang ditandai.", {
        berkas: [`Ukuran berkas ${labelUkuran(berkas.size)}; paling besar ${labelUkuran(BATAS_UKURAN_DOKUMEN)}. Perkecil atau pisahkan berkasnya.`],
      });
    }
    const hasil = await kirim("/api/documents", { method: "POST", body: formData });
    if (hasil.ok) segarkan();
    return hasil;
  };

  return (
    <DialogFormulir
      pemicu={pemicu}
      judul="Unggah dokumen pendukung"
      deskripsi={`Format PDF, DOCX, XLSX, JPG, atau PNG, paling besar ${labelUkuran(BATAS_UKURAN_DOKUMEN)}.`}
      aksi={unggah}
      labelSimpan="Unggah"
    >
      {({ galat, nilai }) => (
        <>
          <input type="hidden" name={pemilik.bidang} value={pemilik.id} />
          <BidangPilihan
            name="jenisDokumenId"
            label="Jenis dokumen"
            opsi={opsiJenis}
            nilaiAwal={nilai("jenisDokumenId", jenisAwal)}
            placeholder="Pilih jenis dokumen"
            galat={galat.jenisDokumenId}
          />
          {opsiKelas && (
            <BidangPilihan
              name="kelasId"
              label="Kelas"
              opsi={opsiKelas}
              nilaiAwal={nilai("kelasId", opsiKelas.length === 1 ? opsiKelas[0]!.nilai : undefined)}
              placeholder="Pilih kelas"
              galat={galat.kelasId}
              pesanKosong="Anda tidak mengampu kelas pada portofolio ini."
            />
          )}
          <BidangIsian
            name="berkas"
            label="Berkas"
            type="file"
            accept={TERIMA_DOKUMEN}
            galat={galat.berkas}
            keterangan={galat.berkas ? "Pilih ulang berkasnya." : undefined}
            required
          />
        </>
      )}
    </DialogFormulir>
  );
}
