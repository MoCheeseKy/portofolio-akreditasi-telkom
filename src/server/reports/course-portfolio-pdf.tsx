import "server-only";
import { Document, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";

import type { RekapCpmk } from "@/lib/calculations";
import type { CpmkPdf, DataPdfPortofolioMk } from "./course-portfolio-data";
import { aman, angka, Bagian, BIRU, GARIS, LATAR, s, T, Tabel, teksAman, waktu } from "./pdf-base";

export { teksAman };

/*
 * PDF Portofolio Mata Kuliah (KF-LAP-01, 03): A4 tegak, bagian 1–6 berurutan mengikuti templat (keputusan
 * pemilik produk, 6 Desember 2026). Kepala setiap halaman memuat status portofolio dan waktu penguncian;
 * portofolio Draf diberi tanda air "DRAF". Gaya dan komponen bersama di `pdf-dasar.tsx`.
 */

function Identitas({ data }: { data: DataPdfPortofolioMk }) {
  const i = data.identitas;
  const pengampu = [...new Set(i.kelas.flatMap((k) => k.pengampu))];
  const baris: [string, string][] = [
    ["Nama Mata Kuliah", i.nama],
    ["Kode Mata Kuliah", i.kode],
    ["Program Studi", `${i.prodi} · ${i.fakultas}`],
    ["Kurikulum", i.kurikulum],
    ["Semester", `${i.semesterKe === null ? "–" : `Semester ${i.semesterKe}`} · ${i.periode}`],
    ["Jumlah SKS", `${i.sks} SKS · ${i.sifat}`],
    ["Koordinator Mata Kuliah", i.koordinator ?? "Belum ditetapkan"],
    ["Dosen Pengampu", pengampu.length ? pengampu.join(", ") : "–"],
    ["Kelas", i.kelas.length ? i.kelas.map((k) => k.kodeKelas).join(", ") : "–"],
  ];
  return (
    <Bagian nomor={1} judul="Identitas Mata Kuliah">
      {baris.map(([label, isi]) => (
        <View key={label} style={s.barisIdentitas} wrap={false}>
          <T style={s.labelIdentitas}>{label}</T>
          <T style={{ flex: 1 }}>: {teksAman(isi)}</T>
        </View>
      ))}
    </Bagian>
  );
}

function Cpmk({ data }: { data: DataPdfPortofolioMk }) {
  return (
    <Bagian nomor={2} judul="Capaian Pembelajaran Mata Kuliah (CPMK)">
      {data.cpmk.length === 0 ? (
        <T style={s.miring}>Belum ada CPMK.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "Kode CPMK", lebar: 1.1 },
            { judul: "Rumusan CPMK", lebar: 3.4 },
            { judul: "Keterkaitan dengan CPL", lebar: 1.4 },
            { judul: "Metode Pembelajaran", lebar: 1.6 },
            { judul: "Metode Asesmen", lebar: 1.5 },
          ]}
          baris={data.cpmk.map((c) => [
            c.kode,
            teksAman(c.rumusan),
            c.cpl.length ? c.cpl.join(", ") : "Belum disetujui",
            c.metodePembelajaran.length ? teksAman(c.metodePembelajaran.join(", ")) : "–",
            c.metodeAsesmen.length ? teksAman(c.metodeAsesmen.join(", ")) : "–",
          ])}
        />
      )}
      <View style={s.kotakCatatan} wrap={false}>
        <T style={s.redup}>Catatan: CPL = Capaian Pembelajaran Lulusan. Keterkaitan yang dicantumkan hanya yang sudah disetujui Kaprodi.</T>
      </View>
    </Bagian>
  );
}

const LEBAR_PENILAIAN = { kode: 1, bobot: 0.75, komponen: 2, bobotKomponen: 0.85, indikator: 2.6, rata: 1, capaian: 1 };

/** Satu CPMK dengan komponennya bertumpuk di tengah, menyerupai sel gabungan pada templat. */
function BarisPenilaian({ c, ganjil }: { c: CpmkPdf; ganjil: boolean }) {
  const warna = c.gabungan.tercapai === null ? "#55606e" : c.gabungan.tercapai ? "#1d7a3a" : "#c0392b";
  const komponen = c.komponen.length ? c.komponen : [null];
  return (
    <View style={[s.barisTabel, ganjil ? { backgroundColor: LATAR } : {}]} wrap={false}>
      <T style={[s.sel, s.tebal, { flex: LEBAR_PENILAIAN.kode, color: BIRU }]}>{c.kode}</T>
      <T style={[s.sel, { flex: LEBAR_PENILAIAN.bobot }]}>{angka(c.bobot)}</T>
      <View style={{ flex: LEBAR_PENILAIAN.komponen + LEBAR_PENILAIAN.bobotKomponen + LEBAR_PENILAIAN.indikator }}>
        {komponen.map((k, i) => (
          <View key={i} style={[{ flexDirection: "row" }, i > 0 ? { borderTopWidth: 0.5, borderTopColor: GARIS } : {}]}>
            {k ? (
              <>
                <T style={[s.sel, { flex: LEBAR_PENILAIAN.komponen }]}>
                  {teksAman(k.nama)}
                  {"\n"}
                  <T style={s.redup}>{teksAman(k.teknik)}</T>
                </T>
                <T style={[s.sel, { flex: LEBAR_PENILAIAN.bobotKomponen }]}>{angka(k.bobot)}</T>
                <T style={[s.sel, { flex: LEBAR_PENILAIAN.indikator }]}>{aman(k.indikator)}</T>
              </>
            ) : (
              <T style={[s.sel, s.miring, { flex: 1 }]}>Belum ada komponen penilaian.</T>
            )}
          </View>
        ))}
      </View>
      <T style={[s.sel, { flex: LEBAR_PENILAIAN.rata }]}>{angka(c.gabungan.rataRata)}</T>
      <T style={[s.sel, s.tebal, { flex: LEBAR_PENILAIAN.capaian, color: warna }]}>
        {c.gabungan.persenCapaian === null ? "–" : `${angka(c.gabungan.persenCapaian)}%`}
        {"\n"}
        <T style={{ fontSize: 7, fontFamily: "Helvetica" }}>{`M = ${c.gabungan.jumlahMahasiswa}`}</T>
      </T>
    </View>
  );
}

function Penilaian({ data }: { data: DataPdfPortofolioMk }) {
  const kolom: [string, number][] = [
    ["Kode CPMK", LEBAR_PENILAIAN.kode],
    ["Bobot (%)", LEBAR_PENILAIAN.bobot],
    ["Komponen / Teknik Penilaian", LEBAR_PENILAIAN.komponen],
    ["Bobot (%)", LEBAR_PENILAIAN.bobotKomponen],
    ["Indikator Penilaian", LEBAR_PENILAIAN.indikator],
    ["Nilai Rata-rata", LEBAR_PENILAIAN.rata],
    ["Persentase Capaian", LEBAR_PENILAIAN.capaian],
  ];
  return (
    <Bagian nomor={3} judul="Rencana dan Realisasi Penilaian CPMK">
      {data.cpmk.length === 0 ? (
        <T style={s.miring}>Belum ada CPMK.</T>
      ) : (
        <View style={s.tabel}>
          <View style={s.judulTabel} fixed>
            {kolom.map(([judul, lebar], i) => (
              <T key={i} style={[s.sel, { flex: lebar }]}>
                {judul}
              </T>
            ))}
          </View>
          {data.cpmk.map((c, i) => (
            <BarisPenilaian key={c.kode} c={c} ganjil={i % 2 === 1} />
          ))}
        </View>
      )}
      <View style={s.kotakCatatan} wrap={false}>
        <T style={s.redup}>
          Nilai rata-rata dan persentase capaian adalah gabungan seluruh kelas paralel. Persentase capaian: persentase mahasiswa aktif dengan nilai
          CPMK paling rendah T = {angka(data.batasNilai)}. M: jumlah mahasiswa aktif yang memiliki nilai CPMK.
        </T>
      </View>
    </Bagian>
  );
}

function Analisis({ data }: { data: DataPdfPortofolioMk }) {
  const kelompok = (syarat: (r: RekapCpmk) => boolean) => data.cpmk.filter((c) => syarat(c.gabungan)).map((c) => c.kode);
  const tercapai = kelompok((r) => r.tercapai === true);
  const tidak = kelompok((r) => r.tercapai === false);
  const belum = kelompok((r) => r.tercapai === null);
  const daftar = (kode: string[]) => (kode.length ? kode.join(", ") : "–");
  return (
    <Bagian nomor={4} judul="Analisis Pencapaian CPMK">
      <T style={s.paragraf}>
        <T style={s.tebal}>Standar Minimal Capaian (S): </T>
        {angka(data.standar)}% · <T style={s.tebal}>Batas nilai CPMK (T): </T>
        {angka(data.batasNilai)}
      </T>
      <T style={s.paragraf}>
        <T style={[s.tebal, { color: "#1d7a3a" }]}>CPMK Tercapai: </T>
        {daftar(tercapai)}
      </T>
      <T style={s.paragraf}>
        <T style={[s.tebal, { color: "#c0392b" }]}>CPMK Tidak Tercapai: </T>
        {daftar(tidak)}
      </T>
      {belum.length > 0 && (
        <T style={s.paragraf}>
          <T style={s.tebal}>Belum ada nilai: </T>
          {daftar(belum)}
        </T>
      )}
      <T style={s.label}>Analisis Singkat</T>
      <T style={data.analisisSingkat ? undefined : s.miring}>{data.analisisSingkat ? teksAman(data.analisisSingkat) : "Belum diisi."}</T>
      {data.catatanKelas.length > 0 && (
        <>
          <T style={s.label}>Catatan Analisis per Kelas</T>
          {data.catatanKelas.map((k) => (
            <T key={k.kodeKelas} style={s.paragraf}>
              <T style={s.tebal}>{k.kodeKelas}: </T>
              {teksAman(k.catatan)}
            </T>
          ))}
        </>
      )}
    </Bagian>
  );
}

function Cqi({ data }: { data: DataPdfPortofolioMk }) {
  return (
    <Bagian nomor={5} judul="Tindak Lanjut dan CQI (Continuous Quality Improvement)">
      {data.cqiSebelumnya && (
        <>
          <T style={s.label}>Tindak lanjut rencana CQI periode {data.cqiSebelumnya.periode}</T>
          {data.cqiSebelumnya.baris.length === 0 ? (
            <T style={s.miring}>Portofolio periode {data.cqiSebelumnya.periode} tidak memiliki rencana CQI.</T>
          ) : (
            <Tabel
              kolom={[
                { judul: "CPMK", lebar: 0.9 },
                { judul: "Masalah", lebar: 2.6 },
                { judul: "Status", lebar: 1.1 },
                { judul: "Catatan Tindak Lanjut", lebar: 4 },
              ]}
              baris={data.cqiSebelumnya.baris.map((c) => [c.cpmk ?? "Umum", teksAman(c.masalah), c.status, teksAman(c.catatan ?? "–")])}
            />
          )}
          <T style={s.label}>Rencana CQI periode ini</T>
        </>
      )}
      {data.cqi.length === 0 ? (
        <T style={s.miring}>Belum ada rencana CQI.</T>
      ) : (
        <Tabel
          kolom={[
            { judul: "CPMK", lebar: 0.9 },
            { judul: "Masalah", lebar: 2.2 },
            { judul: "Rencana Perbaikan", lebar: 2.8 },
            { judul: "Penanggung Jawab", lebar: 1.4 },
            { judul: "Jadwal Implementasi", lebar: 1.3 },
          ]}
          baris={data.cqi.map((c) => [
            c.cpmk ?? "Umum",
            teksAman(c.masalah),
            teksAman(c.rencanaPerbaikan),
            teksAman(c.penanggungJawab),
            teksAman(c.jadwalImplementasi),
          ])}
        />
      )}
    </Bagian>
  );
}

function Dokumen({ data }: { data: DataPdfPortofolioMk }) {
  return (
    <Bagian nomor={6} judul="Dokumen Pendukung">
      {data.dokumen.map((j) => (
        <View key={j.nama} style={[s.barisIdentitas, { flexDirection: "column" }]} wrap={false}>
          <T>
            <T style={s.tebal}>{teksAman(j.nama)}</T>
            <T style={s.redup}> · {j.dibangkitkanSistem ? "Dibangkitkan Sistem" : j.wajib ? "Wajib" : "Opsional"}</T>
          </T>
          {j.berkas.length === 0 ? (
            <T style={[s.miring, { marginLeft: 10 }]}>Belum ada berkas.</T>
          ) : (
            j.berkas.map((b, i) => (
              <T key={i} style={{ marginLeft: 10 }}>
                • {teksAman(b.namaBerkas)}
                <T style={s.redup}> ({b.kelas ?? "tingkat mata kuliah"})</T>
              </T>
            ))
          )}
        </View>
      ))}
      <T style={[s.redup, { marginTop: 6 }]}>Berkas dokumen pendukung dapat diunduh dari bagian 6 halaman portofolio di Sistem.</T>
    </Bagian>
  );
}

/** Keterangan status singkat untuk kepala setiap halaman (KF-LAP-03). */
function statusSingkat(data: Pick<DataPdfPortofolioMk, "status" | "dikunciPada">): string {
  if (data.status === "DIKUNCI") return data.dikunciPada ? `Dikunci ${waktu(data.dikunciPada)}` : "Dikunci";
  return "Draf";
}

/** Keterangan status untuk sampul (KF-LAP-03). */
export function keteranganStatus(data: Pick<DataPdfPortofolioMk, "status" | "dikunciPada" | "pengunci">): string {
  if (data.status === "DIKUNCI") {
    const kapan = data.dikunciPada ? ` pada ${waktu(data.dikunciPada)}` : "";
    return `Status: Dikunci${kapan}${data.pengunci ? ` oleh ${teksAman(data.pengunci)}` : ""}`;
  }
  return "Status: Draf (belum dikunci; isi dapat berubah)";
}

export function PortofolioMkPdf({ data, dicetakPada }: { data: DataPdfPortofolioMk; dicetakPada: Date }) {
  const i = data.identitas;
  const identitas = teksAman(`${i.kode} ${i.nama} · ${i.periode}`);
  return (
    <Document title={`Portofolio Mata Kuliah ${i.kode} ${i.periode}`} author="Portofolio Capaian Pembelajaran" language="id">
      <Page size="A4" style={s.halaman}>
        {data.status === "DRAF" && (
          <T style={s.tandaAir} fixed>
            DRAF
          </T>
        )}
        <View style={s.kepala} fixed>
          <T style={{ flex: 1 }}>Portofolio Mata Kuliah · {teksAman(`${i.kode} · ${i.periode}`)}</T>
          <T style={{ flex: 1, textAlign: "right" }}>Status: {statusSingkat(data)}</T>
        </View>
        <View style={s.kaki} fixed>
          <T>Dibangkitkan Sistem pada {waktu(dicetakPada)}</T>
          <Text render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
        </View>
        <T style={s.judul}>PORTOFOLIO MATA KULIAH</T>
        <T style={s.subjudul}>{identitas}</T>
        <T style={s.status}>{keteranganStatus(data)}</T>
        <T style={[s.redup, { textAlign: "center", fontSize: 8, marginTop: -8, marginBottom: 14 }]}>
          Portofolio ini digunakan sebagai bukti siklus evaluasi dan peningkatan berkelanjutan (CQI) untuk menjamin kualitas pembelajaran.
        </T>
        <Identitas data={data} />
        <Cpmk data={data} />
        <Penilaian data={data} />
        <Analisis data={data} />
        <Cqi data={data} />
        <Dokumen data={data} />
      </Page>
    </Document>
  );
}

export const JUDUL_PDF_PORTOFOLIO_MK = "Portofolio Mata Kuliah";

/** Membangkitkan berkas PDF. */
export async function buatPdfPortofolioMk(data: DataPdfPortofolioMk, dicetakPada: Date): Promise<Uint8Array<ArrayBuffer>> {
  const hasil = await renderToBuffer(<PortofolioMkPdf data={data} dicetakPada={dicetakPada} />);
  return new Uint8Array(hasil);
}
