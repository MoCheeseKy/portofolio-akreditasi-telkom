import "server-only";
import { Document, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";

import type { RekapSatuCpl } from "@/server/modules/portfolios/program/recap";
import type { DataPdfPortofolioProdi } from "./program-portfolio-data";
import { angka, Bagian, BIRU, s, T, Tabel, teksAman, waktu } from "./base";

/*
 * PDF Portofolio Program Studi (KF-LAP-02, 03): A4 tegak, bagian 1–8 berurutan mengikuti templat, mengikuti
 * tata letak PDF Portofolio Mata Kuliah. Kepala setiap halaman memuat status dan waktu finalisasi; portofolio
 * Draf diberi tanda air "DRAF". Rekap memakai salinan beku bila portofolio Final.
 */

const HIJAU = "#1d7a3a";
const MERAH = "#c0392b";

const statusCpl = (tercapai: boolean | null) => (tercapai === null ? "Belum diukur" : tercapai ? "Tercapai" : "Belum tercapai");
const persen = (r: RekapSatuCpl) => (r.persen ? `${angka(r.persen)}%` : "–");

function Identitas({ data }: { data: DataPdfPortofolioProdi }) {
  const i = data.identitas;
  const baris: [string, string][] = [
    ["Program Studi", i.prodi],
    ["Fakultas", i.fakultas],
    ["Perguruan Tinggi", i.perguruanTinggi],
    ["Ketua Program Studi", i.kaprodi ?? "Belum ditetapkan"],
    ["Kurikulum", i.kurikulum],
    ["Tahun Penerapan Kurikulum", String(i.tahunPenerapan)],
    ["Angkatan", `${i.angkatan} · ${i.jumlahMahasiswa} mahasiswa`],
    ["Periode Pelaporan", i.periode],
  ];
  return (
    <Bagian nomor={1} judul="Identitas Program Studi">
      {baris.map(([label, isi]) => (
        <View key={label} style={s.barisIdentitas} wrap={false}>
          <T style={s.labelIdentitas}>{label}</T>
          <T style={{ flex: 1 }}>: {teksAman(isi)}</T>
        </View>
      ))}
    </Bagian>
  );
}

function DaftarCpl({ data }: { data: DataPdfPortofolioProdi }) {
  return (
    <Bagian nomor={2} judul="Daftar Capaian Pembelajaran Lulusan (CPL)">
      {data.cpl.length === 0 ? (
        <T style={s.miring}>Kurikulum ini belum memiliki CPL aktif.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "Kode CPL", lebar: 0.9 },
            { judul: "Rumusan CPL", lebar: 4 },
            { judul: "Aspek", lebar: 1.2 },
            { judul: "Profil Lulusan", lebar: 2 },
          ]}
          baris={data.cpl.map((c) => [c.kode, teksAman(c.rumusan), c.aspek, c.profilLulusan.length ? teksAman(c.profilLulusan.join(", ")) : "–"])}
        />
      )}
    </Bagian>
  );
}

function Matriks({ data }: { data: DataPdfPortofolioProdi }) {
  const { kolom, baris } = data.matriks;
  return (
    <Bagian nomor={3} judul="Matriks CPMK terhadap CPL">
      {baris.length === 0 ? (
        <T style={s.miring}>Belum ada mata kuliah dengan CPMK aktif.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "Mata Kuliah", lebar: 2.6 },
            { judul: "CPMK", lebar: 1.1 },
            ...kolom.map((k) => ({ judul: k.aktif ? k.kode : `${k.kode} (nonaktif)`, lebar: 0.9 })),
          ]}
          baris={baris.flatMap((mk) =>
            mk.cpmk.map((c) => [
              teksAman(`${mk.kode} ${mk.nama} (${mk.sks} SKS)`),
              c.kode,
              ...kolom.map((k) => (c.sel[k.id] === undefined ? "" : `${c.sel[k.id]!.replace(".", ",")}%`)),
            ]),
          )}
        />
      )}
      <View style={s.kotakCatatan} wrap={false}>
        <T style={s.redup}>Sel berisi porsi keterkaitan CPMK terhadap CPL yang sudah disetujui Kaprodi.</T>
      </View>
    </Bagian>
  );
}

function RekapCpl({ data }: { data: DataPdfPortofolioProdi }) {
  return (
    <Bagian nomor={4} judul="Rekapitulasi Capaian CPL">
      <T style={s.paragraf}>{teksAman(data.parameter)}</T>
      <T style={[s.redup, s.paragraf]}>
        {data.status === "FINAL"
          ? "Salinan beku saat portofolio difinalkan, dihitung dari Portofolio Mata Kuliah berstatus Dikunci hingga periode pelaporan."
          : "Dihitung dari Portofolio Mata Kuliah berstatus Dikunci hingga periode pelaporan."}
      </T>
      {data.status === "DRAF" && data.belumDikunci.length > 0 && (
        <View style={[s.kotakCatatan, { marginTop: 0, marginBottom: 8 }]} wrap={false}>
          <T style={s.tebal}>Portofolio Mata Kuliah kontributor yang belum dikunci (nilainya belum dihitung):</T>
          {data.belumDikunci.map((b) => (
            <T key={b}>• {teksAman(b)}</T>
          ))}
        </View>
      )}
      {data.status === "FINAL" && data.alasanPengecualian && (
        <View style={[s.kotakCatatan, { marginTop: 0, marginBottom: 8 }]} wrap={false}>
          <T style={s.tebal}>Difinalkan dengan pengecualian Portofolio Mata Kuliah yang belum dikunci. Alasan:</T>
          <T>{teksAman(data.alasanPengecualian)}</T>
        </View>
      )}
      {data.rekap.length === 0 ? (
        <T style={s.miring}>Kurikulum ini belum memiliki CPL aktif.</T>
      ) : (
        <>
          <Tabel
            kolom={[
              { judul: "CPL", lebar: 1 },
              { judul: "Kontributor berdata", lebar: 1.4 },
              { judul: "Total skor (maksimum)", lebar: 1.8 },
              { judul: "Capaian", lebar: 1 },
              { judul: "Status", lebar: 1.3 },
            ]}
            baris={data.rekap.map((r) => [
              r.cpl.kode,
              `${r.baris.filter((b) => b.rataRata !== null).length} dari ${r.baris.length}`,
              r.persen ? `${angka(r.totalSkor)} (${angka(r.totalMaks)})` : "–",
              persen(r),
              statusCpl(r.tercapai),
            ])}
          />
          {data.rekap.map((r) => (
            <View key={r.cpl.id} style={{ marginTop: 10 }}>
              <T style={[s.label, { color: BIRU }]} minPresenceAhead={40}>
                {r.cpl.kode} · Capaian {persen(r)} · {statusCpl(r.tercapai)}
              </T>
              {r.baris.length === 0 ? (
                <T style={s.miring}>Belum ada CPMK kontributor yang disetujui.</T>
              ) : (
                <Tabel
                  kolom={[
                    { judul: "Mata Kuliah", lebar: 2.8 },
                    { judul: "CPMK", lebar: 1.1 },
                    { judul: "M", lebar: 0.5 },
                    { judul: "Rata-rata angkatan", lebar: 1.2 },
                    { judul: "Skor (maksimum)", lebar: 1.4 },
                  ]}
                  baris={[
                    ...r.baris.map((b) => [
                      teksAman(`${b.mataKuliah.kode} ${b.mataKuliah.nama}`),
                      b.kodeCpmk,
                      String(b.jumlahMahasiswa),
                      angka(b.rataRata),
                      b.skor && b.bobotEfektif ? `${angka(b.skor)} (${angka(b.bobotEfektif)})` : "Belum ada data",
                    ]),
                    ["Total", "", "", "", r.persen ? `${angka(r.totalSkor)} (${angka(r.totalMaks)})` : "–"],
                  ]}
                />
              )}
            </View>
          ))}
        </>
      )}
      <View style={s.kotakCatatan} wrap={false}>
        <T style={s.redup}>
          M: jumlah mahasiswa angkatan yang memiliki nilai CPMK. Skor = rata-rata x bobot efektif / 100; skor maksimum sama dengan bobot efektif.
          Capaian CPL = total skor / total skor maksimum x 100%.
        </T>
      </View>
    </Bagian>
  );
}

function Analisis({ data }: { data: DataPdfPortofolioProdi }) {
  const kelompok = (t: boolean | null) =>
    data.rekap
      .filter((r) => r.tercapai === t)
      .map((r) => `${r.cpl.kode} (${persen(r)})`)
      .join(", ") || "–";
  const belumDiukur = data.rekap.filter((r) => r.tercapai === null);
  return (
    <Bagian nomor={5} judul="Analisis Pemenuhan CPL">
      <T style={s.paragraf}>
        <T style={[s.tebal, { color: HIJAU }]}>CPL Tercapai: </T>
        {kelompok(true)}
      </T>
      <T style={s.paragraf}>
        <T style={[s.tebal, { color: MERAH }]}>CPL Belum Tercapai: </T>
        {kelompok(false)}
      </T>
      {belumDiukur.length > 0 && (
        <T style={s.paragraf}>
          <T style={s.tebal}>CPL Belum Diukur: </T>
          {belumDiukur.map((r) => r.cpl.kode).join(", ")}
        </T>
      )}
      <T style={s.label}>Penyebab Utama Ketidaktercapaian</T>
      <T style={data.penyebabUtama ? undefined : s.miring}>{data.penyebabUtama ? teksAman(data.penyebabUtama) : "Belum diisi."}</T>
      <T style={s.label}>Keterangan Tambahan</T>
      <T style={data.keteranganTambahan ? undefined : s.miring}>{data.keteranganTambahan ? teksAman(data.keteranganTambahan) : "–"}</T>
    </Bagian>
  );
}

function TindakLanjut({ data }: { data: DataPdfPortofolioProdi }) {
  return (
    <Bagian nomor={6} judul="Tindak Lanjut dan Rencana Perbaikan">
      {data.cqi.length === 0 ? (
        <T style={s.miring}>Belum ada rencana perbaikan.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "CPL", lebar: 0.9 },
            { judul: "Masalah Utama", lebar: 2.2 },
            { judul: "Rencana Tindakan", lebar: 2.8 },
            { judul: "Penanggung Jawab", lebar: 1.4 },
            { judul: "Waktu Pelaksanaan", lebar: 1.3 },
          ]}
          baris={data.cqi.map((c) => [
            c.cpl,
            teksAman(c.masalahUtama),
            teksAman(c.rencanaTindakan),
            teksAman(c.penanggungJawab),
            teksAman(c.waktuPelaksanaan),
          ])}
        />
      )}
    </Bagian>
  );
}

function Kesimpulan({ data }: { data: DataPdfPortofolioProdi }) {
  return (
    <Bagian nomor={7} judul="Kesimpulan Umum">
      <T style={data.kesimpulan ? undefined : s.miring}>{data.kesimpulan ? teksAman(data.kesimpulan) : "Belum disimpan."}</T>
    </Bagian>
  );
}

function Lampiran({ data }: { data: DataPdfPortofolioProdi }) {
  return (
    <Bagian nomor={8} judul="Lampiran">
      <T style={s.label}>RPS Mata Kuliah Kontributor</T>
      {data.rps.length === 0 ? (
        <T style={s.miring}>Belum ada mata kuliah kontributor CPL.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "Mata Kuliah", lebar: 2.6 },
            { judul: "Portofolio Dikunci", lebar: 1.4 },
            { judul: "Berkas RPS", lebar: 2.6 },
          ]}
          baris={data.rps.map((r) => [
            teksAman(r.mataKuliah),
            r.portofolio ?? "Belum ada",
            !r.portofolio ? "Tidak tersedia" : r.berkas.length ? teksAman(r.berkas.join(", ")) : "RPS belum diunggah",
          ])}
        />
      )}
      <T style={s.label}>Dokumen Lampiran dan Pendukung</T>
      {data.dokumen.map((j) => (
        <View key={j.nama} style={[s.barisIdentitas, { flexDirection: "column" }]} wrap={false}>
          <T>
            <T style={s.tebal}>{teksAman(j.nama)}</T>
            <T style={s.redup}> · {j.dibangkitkanSistem ? "Dibangkitkan Sistem" : j.wajib ? "Wajib" : "Opsional"}</T>
          </T>
          {j.berkas.length === 0 ? (
            <T style={[s.miring, { marginLeft: 10 }]}>
              {j.dibangkitkanSistem ? "Disimpan saat portofolio difinalkan; selama Draf diunduh dari bagian 8 di Sistem." : "Belum ada berkas."}
            </T>
          ) : (
            j.berkas.map((b, i) => (
              <T key={i} style={{ marginLeft: 10 }}>
                • {teksAman(b)}
              </T>
            ))
          )}
        </View>
      ))}
      <T style={[s.redup, { marginTop: 6 }]}>Berkas lampiran dapat diunduh dari bagian 8 halaman portofolio di Sistem.</T>
    </Bagian>
  );
}

/** Keterangan status singkat untuk kepala setiap halaman (KF-LAP-03). */
function statusSingkat(data: Pick<DataPdfPortofolioProdi, "status" | "difinalkanPada">): string {
  if (data.status === "FINAL") return data.difinalkanPada ? `Final ${waktu(data.difinalkanPada)}` : "Final";
  return "Draf";
}

/** Keterangan status untuk sampul (KF-LAP-03). */
export function keteranganStatusProdi(data: Pick<DataPdfPortofolioProdi, "status" | "difinalkanPada" | "pemfinal">): string {
  if (data.status === "FINAL") {
    const kapan = data.difinalkanPada ? ` pada ${waktu(data.difinalkanPada)}` : "";
    return `Status: Final${kapan}${data.pemfinal ? ` oleh ${teksAman(data.pemfinal)}` : ""}`;
  }
  return "Status: Draf (belum difinalkan; isi dapat berubah)";
}

export function PortofolioProdiPdf({ data, dicetakPada }: { data: DataPdfPortofolioProdi; dicetakPada: Date }) {
  const i = data.identitas;
  const ringkas = teksAman(`${i.prodi} · Angkatan ${i.angkatan} · ${i.periode}`);
  return (
    <Document
      title={`Portofolio Program Studi ${i.prodi} Angkatan ${i.angkatan} ${i.periode}`}
      author="Portofolio Capaian Pembelajaran"
      language="id"
    >
      <Page size="A4" style={s.halaman}>
        {data.status === "DRAF" && (
          <T style={s.tandaAir} fixed>
            DRAF
          </T>
        )}
        <View style={s.kepala} fixed>
          <T style={{ flex: 1 }}>Portofolio Program Studi · {ringkas}</T>
          <T style={{ flex: 1, textAlign: "right" }}>Status: {statusSingkat(data)}</T>
        </View>
        <View style={s.kaki} fixed>
          <T>Dibangkitkan Sistem pada {waktu(dicetakPada)}</T>
          <Text render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
        </View>
        <T style={s.judul}>PORTOFOLIO PROGRAM STUDI</T>
        <T style={s.subjudul}>{teksAman(`${i.prodi} · Kurikulum ${i.kurikulum}`)}</T>
        <T style={s.subjudul}>{teksAman(`Angkatan ${i.angkatan} · Periode pelaporan ${i.periode}`)}</T>
        <T style={s.status}>{keteranganStatusProdi(data)}</T>
        <Identitas data={data} />
        <DaftarCpl data={data} />
        <Matriks data={data} />
        <RekapCpl data={data} />
        <Analisis data={data} />
        <TindakLanjut data={data} />
        <Kesimpulan data={data} />
        <Lampiran data={data} />
      </Page>
    </Document>
  );
}

export const JUDUL_PDF_PORTOFOLIO_PRODI = "Portofolio Program Studi";

/** Nama berkas unduhan, misalnya "Portofolio Program Studi S1 Informatika Angkatan 2024 2026-2027 Ganjil (Draf).pdf". */
export function namaBerkasPdfProdi(data: Pick<DataPdfPortofolioProdi, "status" | "identitas">): string {
  const i = data.identitas;
  const nama = `${JUDUL_PDF_PORTOFOLIO_PRODI} ${i.prodi} Angkatan ${i.angkatan} ${i.periode}${data.status === "DRAF" ? " (Draf)" : ""}.pdf`;
  return nama.replace(/[/\\:*?"<>|]+/g, "-");
}

/** Membangkitkan berkas PDF. */
export async function buatPdfPortofolioProdi(data: DataPdfPortofolioProdi, dicetakPada: Date): Promise<Uint8Array<ArrayBuffer>> {
  const hasil = await renderToBuffer(<PortofolioProdiPdf data={data} dicetakPada={dicetakPada} />);
  return new Uint8Array(hasil);
}
