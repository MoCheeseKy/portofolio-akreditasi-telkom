"use client";

import { useEffect, useRef, useState, useTransition, type ClipboardEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Download, Save, Undo2, Upload } from "lucide-react";
import { cn } from "cn";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { HasilAksi } from "@/lib/action-result";
import type { BarisGagal } from "@/lib/imports/types";
import type { HasilImporNilai } from "@/lib/imports/grades";
import { simpanNilaiKelas } from "@/app/(main)/course-portfolios/[id]/classes/[classId]/grades/actions";
import { usePerubahanNilai } from "./UnsavedChangesContext";

/** Angka desimal dengan koma sebagai pemisah, sesuai penulisan bahasa Indonesia. */
const angka = (teks: string) => teks.replace(".", ",");
const kunciSel = (pesertaId: number, komponenId: number) => `${pesertaId}:${komponenId}`;
/** Bentuk pembanding isian: koma menjadi titik, spasi dipangkas. Kesamaan angka diperiksa lagi di server. */
const normal = (teks: string) => teks.trim().replace(",", ".");

export interface KomponenTabel {
  id: number;
  nama: string;
  cpmk: string;
  bobot: string;
}

export interface PesertaTabel {
  id: number;
  nim: string;
  nama: string;
  mundur: boolean;
}

interface TabelNilaiProps {
  kelasId: number;
  /** Ringkasan isi tabel untuk `key`: tabel dipasang ulang ketika data tersimpan berubah. */
  versi: string;
  bolehUbah: boolean;
  komponen: KomponenTabel[];
  peserta: PesertaTabel[];
  /** Nilai tersimpan per sel `pesertaId:komponenId`, teks desimal dari kolom numeric. */
  tersimpan: Record<string, string>;
}

/** UI-10: tabel mahasiswa × komponen. Pesan berhasil bertahan saat tabel dipasang ulang. */
export function TabelNilai(props: TabelNilaiProps) {
  const [pesan, setPesan] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      {pesan && (
        <Alert>
          <AlertDescription>{pesan}</AlertDescription>
        </Alert>
      )}
      <IsiTabel key={props.versi} {...props} onPesan={setPesan} />
    </div>
  );
}

function IsiTabel({ kelasId, bolehUbah, komponen, peserta, tersimpan, onPesan }: TabelNilaiProps & { onPesan: (pesan: string | null) => void }) {
  const router = useRouter();
  const awal = Object.fromEntries(Object.entries(tersimpan).map(([k, v]) => [k, angka(v)]));
  const [isian, setIsian] = useState<Record<string, string>>(awal);
  const [galat, setGalat] = useState<{
    pesan: string;
    perSel: Record<string, string[]>;
  } | null>(null);
  const [menyimpan, mulai] = useTransition();
  // Setelah tersimpan, tabel menunggu data baru (tabel dipasang ulang lewat `key`).
  const [menunggu, setMenunggu] = useState(false);
  const [mengimpor, setMengimpor] = useState(false);
  const [hasilImpor, setHasilImpor] = useState<{
    berhasil: boolean;
    pesan: string;
    baris: BarisGagal[];
  } | null>(null);
  const masukanBerkas = useRef<HTMLInputElement>(null);
  const sibuk = menyimpan || menunggu || mengimpor;

  const berubah = Object.keys({ ...awal, ...isian }).filter((k) => normal(isian[k] ?? "") !== normal(awal[k] ?? ""));
  const adaPerubahan = berubah.length > 0;

  // Peringatkan sebelum meninggalkan halaman dengan perubahan yang belum disimpan.
  useEffect(() => {
    if (!adaPerubahan) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [adaPerubahan]);

  // Pengajuan nilai menunggu sampai perubahan disimpan atau dibatalkan.
  const { atur: aturAdaPerubahan } = usePerubahanNilai();
  useEffect(() => {
    aturAdaPerubahan(adaPerubahan);
    return () => aturAdaPerubahan(false);
  }, [adaPerubahan, aturAdaPerubahan]);

  const idSel = (baris: number, kolom: number) => `nilai-${baris}-${kolom}`;
  const fokus = (baris: number, kolom: number) => document.getElementById(idSel(baris, kolom))?.focus();

  /** KF-PMK-07: blok dari lembar kerja (kolom dipisah tab, baris dipisah baris baru) mulai dari sel ini. */
  function tempel(e: ClipboardEvent<HTMLInputElement>, baris: number, kolom: number) {
    const teks = e.clipboardData.getData("text/plain").replace(/\r/g, "").replace(/\n+$/, "");
    if (!teks.includes("\t") && !teks.includes("\n")) return;
    e.preventDefault();
    const blok = teks.split("\n").map((b) => b.split("\t"));
    setIsian((lama) => {
      const baru = { ...lama };
      blok.forEach((nilaiBaris, i) => {
        const p = peserta[baris + i];
        if (!p || p.mundur) return;
        nilaiBaris.forEach((nilai, j) => {
          const k = komponen[kolom + j];
          if (k) baru[kunciSel(p.id, k.id)] = nilai.trim();
        });
      });
      return baru;
    });
  }

  function tombol(e: KeyboardEvent<HTMLInputElement>, baris: number, kolom: number) {
    // Enter dan panah atas/bawah berpindah baris seperti lembar kerja.
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      fokus(baris + 1, kolom);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      fokus(baris - 1, kolom);
    }
  }

  /** KF-PMK-08: berkas dibaca server; nilainya mengisi tabel sebagai perubahan dan baru tersimpan lewat Simpan. */
  async function impor(berkas: File) {
    setGalat(null);
    setHasilImpor(null);
    onPesan(null);
    setMengimpor(true);
    try {
      const formulir = new FormData();
      formulir.append("berkas", berkas);
      const respons = await fetch(`/api/classes/${kelasId}/grades/import`, {
        method: "POST",
        body: formulir,
      });
      const hasil = (await respons.json()) as HasilAksi<HasilImporNilai>;
      if (!hasil.ok) {
        setHasilImpor({ berhasil: false, pesan: hasil.pesan, baris: [] });
        return;
      }
      const { sel, gagal, jumlahBaris } = hasil.data;
      if (gagal.length > 0) {
        setHasilImpor({
          berhasil: false,
          pesan: `Tidak ada nilai yang dimuat karena ${gagal.length} dari ${jumlahBaris} baris bermasalah. Perbaiki baris berikut pada berkas, lalu impor ulang.`,
          baris: gagal,
        });
        return;
      }
      const baru = { ...isian };
      let berbeda = 0;
      for (const s of sel) {
        const k = kunciSel(s.kelasMahasiswaId, s.komponenPenilaianId);
        const nilai = angka(s.nilai);
        if (normal(nilai) !== normal(awal[k] ?? "")) berbeda++;
        baru[k] = nilai;
      }
      setIsian(baru);
      setHasilImpor({
        berhasil: true,
        pesan:
          sel.length === 0
            ? "Berkas tidak berisi nilai; tidak ada yang berubah. Isi nilai pada kolom komponen, lalu impor ulang."
            : berbeda === 0
              ? `${sel.length} nilai dari berkas sama dengan nilai tersimpan; tidak ada yang berubah.`
              : `${sel.length} nilai dari ${jumlahBaris} baris dimuat; ${berbeda} berbeda dari nilai tersimpan dan ditandai. Periksa, lalu tekan Simpan.`,
        baris: [],
      });
    } catch {
      setHasilImpor({
        berhasil: false,
        pesan: "Berkas tidak dapat dikirim. Periksa koneksi Anda, lalu coba lagi.",
        baris: [],
      });
    } finally {
      setMengimpor(false);
    }
  }

  function simpan() {
    setGalat(null);
    setHasilImpor(null);
    onPesan(null);
    const kunci = [...berubah];
    mulai(async () => {
      const hasil = await simpanNilaiKelas({
        kelasId,
        perubahan: kunci.map((k) => {
          const [pesertaId, komponenId] = k.split(":").map(Number) as [number, number];
          return {
            kelasMahasiswaId: pesertaId,
            komponenPenilaianId: komponenId,
            nilai: isian[k] ?? "",
            nilaiSebelum: tersimpan[k] ?? null,
          };
        }),
      });
      if (!hasil.ok) {
        const perSel: Record<string, string[]> = {};
        for (const [jalur, pesan] of Object.entries(hasil.rincian ?? {})) {
          const cocok = /^perubahan\.(\d+)\.nilai$/.exec(jalur);
          const k = cocok ? kunci[Number(cocok[1])] : undefined;
          if (k) perSel[k] = pesan;
        }
        setGalat({ pesan: hasil.pesan, perSel });
        return;
      }
      if (hasil.data.jumlahBerubah === 0) {
        onPesan("Tidak ada nilai yang berubah.");
        return;
      }
      onPesan(`${hasil.data.jumlahBerubah} perubahan nilai tersimpan. Nilai CPMK dan rekap portofolio sudah dihitung ulang.`);
      setMenunggu(true);
      router.refresh();
    });
  }

  const daftarGalat = galat
    ? Object.entries(galat.perSel).map(([k, pesan]) => {
        const [pesertaId, komponenId] = k.split(":").map(Number);
        const p = peserta.find((x) => x.id === pesertaId);
        const c = komponen.find((x) => x.id === komponenId);
        return `${p?.nim ?? "?"} (${c?.nama ?? "?"}): ${pesan.join(" ")}`;
      })
    : [];

  return (
    <div className="flex flex-col gap-4">
      {galat && (
        <Alert variant="destructive">
          <AlertDescription>
            {galat.pesan}
            {daftarGalat.length > 0 && (
              <ul className="mt-2 list-disc pl-5">
                {daftarGalat.slice(0, 10).map((g) => (
                  <li key={g}>{g}</li>
                ))}
                {daftarGalat.length > 10 && <li>dan {daftarGalat.length - 10} sel lain yang ditandai.</li>}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}

      {hasilImpor && (
        <Alert variant={hasilImpor.berhasil ? "default" : "destructive"}>
          <AlertDescription>
            {hasilImpor.pesan}
            {hasilImpor.baris.length > 0 && (
              <ul className="mt-2 list-disc pl-5">
                {hasilImpor.baris.slice(0, 20).map((b) => (
                  <li key={b.baris}>
                    Baris {b.baris}
                    {b.kunci && ` (NIM ${b.kunci})`}: {b.alasan.join(" ")}
                  </li>
                ))}
                {hasilImpor.baris.length > 20 && <li>dan {hasilImpor.baris.length - 20} baris lain.</li>}
              </ul>
            )}
          </AlertDescription>
        </Alert>
      )}

      {bolehUbah && (
        <div className="flex flex-col gap-4">
          <p className="max-w-prose text-xs leading-relaxed text-muted-foreground">
            Nilai 0–100, paling banyak dua angka di belakang koma; kosongkan sel untuk menghapus nilai. Blok nilai dari lembar kerja dapat ditempel
            mulai dari sel yang dipilih. Enter berpindah ke baris berikutnya. Nilai juga dapat diisi dari templat XLSX kelas ini; sel kosong pada
            berkas tidak mengubah nilai tersimpan.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <a href={`/api/classes/${kelasId}/grades/template`} download className={buttonVariants({ variant: "outline-primary" })}>
                <Download aria-hidden="true" /> Unduh templat
              </a>
              <input
                ref={masukanBerkas}
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const berkas = e.target.files?.[0];
                  e.target.value = "";
                  if (berkas) void impor(berkas);
                }}
              />
              <Button
                type="button"
                variant="outline"
                iconStart={<Upload aria-hidden="true" />}
                isLoading={mengimpor}
                disabled={menyimpan || menunggu}
                onClick={() => masukanBerkas.current?.click()}
              >
                Impor XLSX
              </Button>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                variant="outline"
                iconStart={<Undo2 aria-hidden="true" />}
                disabled={!adaPerubahan || sibuk}
                onClick={() => {
                  setIsian(awal);
                  setGalat(null);
                  setHasilImpor(null);
                }}
              >
                Batalkan perubahan
              </Button>
              <Button
                type="button"
                iconStart={<Save aria-hidden="true" />}
                onClick={simpan}
                disabled={!adaPerubahan || mengimpor}
                isLoading={menyimpan || menunggu}
              >
                {adaPerubahan ? `Simpan ${berubah.length} perubahan` : "Simpan nilai"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="max-h-[70vh] overflow-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-sm" aria-label="Nilai mahasiswa per komponen">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              <th scope="col" className="sticky left-0 z-20 min-w-56 bg-muted px-3.5 py-2.5 text-left font-medium">
                Mahasiswa
              </th>
              {komponen.map((k) => (
                <th key={k.id} scope="col" className="min-w-28 px-3 py-2.5 text-right align-bottom font-medium">
                  <span className="block whitespace-normal">{k.nama}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {k.cpmk} ({angka(k.bobot)}%)
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {peserta.map((p, baris) => (
              <tr key={p.id} className={cn("border-t border-border", p.mundur && "text-muted-foreground")}>
                <th scope="row" className="sticky left-0 z-[1] bg-card px-3.5 py-2 text-left font-normal">
                  <span className="font-mono text-xs">{p.nim}</span>
                  <span className="block">{p.nama}</span>
                  {p.mundur && (
                    <Badge variant="secondary" className="mt-0.5">
                      Mundur, tidak dihitung
                    </Badge>
                  )}
                </th>
                {komponen.map((k, kolom) => {
                  const kunci = kunciSel(p.id, k.id);
                  const nilai = isian[kunci] ?? "";
                  const salah = galat?.perSel[kunci];
                  const diubah = normal(nilai) !== normal(awal[kunci] ?? "");
                  if (!bolehUbah || p.mundur) {
                    return (
                      <td key={k.id} className="px-2 py-1.5 text-right tabular-nums">
                        {nilai || <span className="text-muted-foreground">–</span>}
                      </td>
                    );
                  }
                  return (
                    <td key={k.id} className="px-1 py-1">
                      <input
                        id={idSel(baris, kolom)}
                        value={nilai}
                        inputMode="decimal"
                        maxLength={6}
                        autoComplete="off"
                        aria-label={`Nilai ${k.nama} untuk ${p.nama} (${p.nim})`}
                        aria-invalid={salah ? true : undefined}
                        title={salah?.join(" ")}
                        disabled={sibuk}
                        className={cn(
                          "h-8 w-full min-w-20 rounded-md border border-input bg-background px-2 text-right tabular-nums outline-none",
                          "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50",
                          diubah && "bg-warning/10",
                          salah && "border-destructive ring-1 ring-destructive",
                        )}
                        onChange={(e) =>
                          setIsian((lama) => ({
                            ...lama,
                            [kunci]: e.target.value,
                          }))
                        }
                        onPaste={(e) => tempel(e, baris, kolom)}
                        onKeyDown={(e) => tombol(e, baris, kolom)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
