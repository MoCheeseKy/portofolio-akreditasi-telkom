/*
 * Skenario demo ujung ke ujung (jalankan: `npm run demo:scenario`). Mengisi data pengembangan agar seluruh bagian
 * templat Portofolio Mata Kuliah (1–6) dan Portofolio Program Studi (1–8) tampil dengan angka nyata:
 *   1. setiap Portofolio Mata Kuliah Draf pada periode aktif: nilai semua peserta aktif, catatan analisis kelas,
 *      ajukan (dosen pengampu), verifikasi (Koordinator), analisis singkat, CQI untuk setiap CPMK tidak tercapai,
 *      dokumen wajib, lalu kunci;
 *   2. satu Portofolio Program Studi untuk kurikulum aktif dan angkatan pertama yang memiliki mahasiswa aktif:
 *      buat, analisis, rencana perbaikan untuk setiap CPL belum tercapai, kesimpulan AB-13, dokumen wajib, lalu
 *      finalkan.
 * Semua langkah memanggil modul layanan yang sama dengan Server Action, sehingga aturan bisnis, perhitungan,
 * salinan beku, PDF bangkitan, notifikasi aplikasi, dan log audit ikut berjalan. Langkah yang sudah selesai
 * dilewati sehingga skenario aman dijalankan ulang. Surel notifikasi tidak dikirim.
 *
 * PERINGATAN: mengubah data secara permanen (log audit tidak dapat dihapus). Hanya untuk basis data pengembangan.
 */
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { describe, expect, it, vi } from "vitest";

// `after()` hanya berlaku di dalam permintaan Next.js; surel notifikasi tidak dikirim dari skenario.
vi.mock("next/server", async (asli) => ({ ...(await asli<typeof import("next/server")>()), after: () => undefined }));

const { prisma } = await import("@/server/infra/db");
const { ambilBucket, ambilS3 } = await import("@/server/infra/s3");
const { kunciPeran } = await import("@/lib/constants/roles");
const { bulatkan, susunKesimpulan } = await import("@/lib/calculations");
const nilai = await import("@/server/modules/portfolios/grades/class-grades");
const statusKelas = await import("@/server/modules/portfolios/course/assessment/class-status");
const analisisMk = await import("@/server/modules/portfolios/course/evaluation/analysis");
const cqiMk = await import("@/server/modules/portfolios/course/evaluation/cqi");
const kunci = await import("@/server/workflows/course-portfolio-lock");
const dokumenMk = await import("@/server/modules/portfolios/documents/course");
const dokumenProdi = await import("@/server/modules/portfolios/documents/program");
const pembuatan = await import("@/server/modules/portfolios/program/lifecycle");
const analisisProdi = await import("@/server/modules/portfolios/program/analysis");
const cqiProdi = await import("@/server/modules/portfolios/program/cqi");
const finalisasi = await import("@/server/workflows/program-portfolio-finalize");

type Aktor = { penggunaId: number; peranAktif: string; alamatIp: null };

const catat = (pesan: string) => console.log(`[demo] ${pesan}`);

/** Berkas PDF satu halaman yang sah, untuk dokumen pendukung contoh. */
function pdfContoh(judul: string): Uint8Array {
  const teks = judul.replace(/[()\\]/g, "");
  const objek = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    null,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const isi = `BT /F1 16 Tf 72 760 Td (${teks}) Tj 0 -24 Td /F1 11 Tf (Dokumen contoh skenario demo) Tj ET`;
  objek[3] = `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`;
  let keluaran = "%PDF-1.4\n";
  const posisi: number[] = [];
  objek.forEach((o, i) => {
    posisi.push(keluaran.length);
    keluaran += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = keluaran.length;
  keluaran += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`;
  for (const p of posisi) keluaran += `${String(p).padStart(10, "0")} 00000 n \n`;
  keluaran += `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(keluaran);
}

async function unggahContoh(kunciObjek: string, judul: string) {
  const isi = pdfContoh(judul);
  await ambilS3().send(new PutObjectCommand({ Bucket: ambilBucket().dokumen, Key: kunciObjek, Body: isi, ContentType: "application/pdf" }));
  return { tipeMime: "application/pdf", ukuranBita: isi.length };
}

/**
 * Nilai contoh 0–100 yang deterministik. Komponen "sulit" menghasilkan sekitar 45% mahasiswa di bawah 60 sehingga
 * CPMK-nya tidak tercapai; komponen lain sekitar 12%.
 */
function nilaiContoh(i: number, j: number, sulit: boolean): string {
  const sebar = (i * 37 + j * 11) % (sulit ? 45 : 40);
  const angka = (sulit ? 40 : 56) + sebar + (i % 2 === 0 ? 0.5 : 0);
  return Math.min(angka, 100).toFixed(2);
}

async function penggunaDosen(dosenId: number) {
  const d = await prisma.dosen.findUniqueOrThrow({ where: { id: dosenId }, select: { penggunaId: true, nama: true } });
  if (!d.penggunaId) throw new Error(`Dosen ${d.nama} belum memiliki akun.`);
  return d.penggunaId;
}

async function skenarioMataKuliah(periodeId: number) {
  const daftar = await prisma.portofolioMk.findMany({
    where: { periodeAkademikId: periodeId },
    orderBy: { mataKuliah: { kode: "asc" } },
    select: { id: true, status: true, mataKuliahId: true, analisisSingkat: true, mataKuliah: { select: { kode: true, nama: true } } },
  });
  const jenisWajib = await prisma.refJenisDokumen.findMany({
    where: { level: "MATA_KULIAH", wajib: true, dibangkitkanSistem: false },
    select: { id: true, kode: true, nama: true },
  });

  for (const p of daftar) {
    const label = `${p.mataKuliah.kode} ${p.mataKuliah.nama}`;
    if (p.status === "DIKUNCI") {
      catat(`${label}: sudah Dikunci, dilewati.`);
      continue;
    }
    const koordinator = await prisma.penugasanKoordinator.findFirstOrThrow({
      where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: periodeId },
      select: { dosenId: true },
    });
    const aktorK: Aktor = {
      penggunaId: await penggunaDosen(koordinator.dosenId),
      peranAktif: kunciPeran({ jenis: "KOORDINATOR", mataKuliahId: p.mataKuliahId, periodeId }),
      alamatIp: null,
    };
    const komponen = await prisma.komponenPenilaian.findMany({
      where: { portofolioMkId: p.id },
      orderBy: [{ urutan: { sort: "asc", nulls: "last" } }, { id: "asc" }],
      select: { id: true, nama: true, cpmk: { select: { kode: true, urutan: true } } },
    });
    // Satu CPMK terakhir setiap mata kuliah dibuat sulit agar alur CQI dan analisis ikut teruji;
    // untuk mata kuliah semester lanjut seluruh komponennya sulit agar ada CPL yang belum tercapai.
    const kodeSulit = new Set(komponen.length > 0 ? [komponen[komponen.length - 1]!.cpmk.kode] : []);
    const semuaSulit = p.mataKuliah.kode.startsWith("IF2");

    const kelas = await prisma.kelas.findMany({
      where: { mataKuliahId: p.mataKuliahId, periodeAkademikId: periodeId },
      orderBy: { kodeKelas: "asc" },
      select: { id: true, kodeKelas: true, statusNilai: true, catatanAnalisis: true, kelasDosen: { select: { dosenId: true }, take: 1 } },
    });
    for (const k of kelas) {
      if (k.statusNilai === "DIVERIFIKASI") continue;
      const aktorD: Aktor = {
        penggunaId: await penggunaDosen(k.kelasDosen[0]!.dosenId),
        peranAktif: kunciPeran({ jenis: "DOSEN", periodeId }),
        alamatIp: null,
      };
      if (k.statusNilai !== "DIAJUKAN") {
        const peserta = await prisma.kelasMahasiswa.findMany({
          where: { kelasId: k.id, status: "AKTIF" },
          orderBy: { id: "asc" },
          select: { id: true },
        });
        const ada = await prisma.nilaiKomponen.findMany({
          where: { kelasMahasiswaId: { in: peserta.map((x) => x.id) } },
          select: { kelasMahasiswaId: true, komponenPenilaianId: true },
        });
        const sudah = new Set(ada.map((n) => `${n.kelasMahasiswaId}:${n.komponenPenilaianId}`));
        const perubahan = peserta.flatMap((m, i) =>
          komponen
            .filter((c) => !sudah.has(`${m.id}:${c.id}`))
            .map((c, j) => ({
              kelasMahasiswaId: m.id,
              komponenPenilaianId: c.id,
              nilai: nilaiContoh(i, j, semuaSulit || kodeSulit.has(c.cpmk.kode)),
              nilaiSebelum: null,
            })),
        );
        if (perubahan.length > 0) await nilai.simpanNilaiKelas(aktorD, nilai.skemaNilaiKelas.parse({ kelasId: k.id, perubahan }));
        if (!k.catatanAnalisis) {
          await analisisMk.simpanCatatanKelas(aktorD, {
            kelasId: k.id,
            catatan: `Kelas ${k.kodeKelas}: sebagian mahasiswa masih kesulitan pada soal penerapan; latihan studi kasus perlu ditambah.`,
            catatanSebelum: null,
          });
        }
        await statusKelas.ajukanKelas(aktorD, k.id);
      }
      await statusKelas.verifikasiKelas(aktorK, k.id);
      catat(`${label} ${k.kodeKelas}: nilai disimpan, diajukan, dan diverifikasi.`);
    }

    const syarat = await kunci.muatSyaratKunci(prisma, p.id);
    if (!syarat) throw new Error(`Syarat kunci ${label} tidak dapat dimuat.`);
    if (syarat.cpmkTidakTercapai.length > 0 && !p.analisisSingkat) {
      const kode = syarat.cpmkTidakTercapai.map((c) => c.kode).join(", ");
      await analisisMk.simpanAnalisisMk(aktorK, {
        portofolioMkId: p.id,
        analisis: `${kode} tidak tercapai. Mahasiswa mengalami kesulitan mengintegrasikan teori dengan studi kasus nyata; diduga metode pengajaran belum cukup kontekstual.`,
        analisisSebelum: null,
      });
    }
    const adaCqi = new Set(syarat.cqiCpmkId);
    for (const c of syarat.cpmkTidakTercapai.filter((x) => !adaCqi.has(x.id))) {
      await cqiMk.simpanCqiMk(aktorK, {
        portofolioMkId: p.id,
        id: null,
        cpmkId: c.id,
        masalah: `${c.kode} tidak tercapai`,
        rencanaPerbaikan: "Revisi metode pengajaran dengan pendekatan studi kasus dan tambahan sesi tutorial berbasis proyek.",
        penanggungJawab: "Koordinator Mata Kuliah",
        jadwalImplementasi: "Semester depan",
      });
    }
    const terunggah = new Set(
      (await prisma.dokumen.findMany({ where: { portofolioMkId: p.id }, select: { jenisDokumenId: true } })).map((d) => d.jenisDokumenId),
    );
    for (const j of jenisWajib.filter((x) => !terunggah.has(x.id))) {
      const kunciObjek = `portofolio-mk/${p.id}/${j.kode}/${crypto.randomUUID()}.pdf`;
      const berkas = await unggahContoh(kunciObjek, `${j.nama} ${label}`);
      await dokumenMk.catatDokumenMk(aktorK, {
        portofolioMkId: p.id,
        jenisDokumenId: j.id,
        kelasId: null,
        namaBerkas: `${j.nama} ${p.mataKuliah.kode}.pdf`,
        kunciPenyimpanan: kunciObjek,
        ...berkas,
      });
    }

    const sisa = await kunci.daftarSyaratKunci(p.id);
    expect(sisa, `Syarat kunci ${label}`).toEqual([]);
    await kunci.kunciPortofolioMk(aktorK, p.id);
    catat(`${label}: Dikunci (${syarat.cpmkTidakTercapai.length} CPMK tidak tercapai).`);
  }
}

async function skenarioProgramStudi(periodeId: number) {
  const kelompok = await prisma.mahasiswa.groupBy({
    by: ["kurikulumId", "angkatan"],
    where: { status: { in: ["AKTIF", "CUTI"] }, kurikulum: { aktif: true } },
    orderBy: [{ kurikulumId: "asc" }, { angkatan: "desc" }],
  });
  const sasaran = kelompok[0];
  if (!sasaran) throw new Error("Tidak ada angkatan bermahasiswa aktif.");
  const kurikulum = await prisma.kurikulum.findUniqueOrThrow({ where: { id: sasaran.kurikulumId }, select: { kode: true, prodiId: true } });
  const kaprodi = await prisma.penugasanKaprodi.findFirstOrThrow({
    where: { prodiId: kurikulum.prodiId, tanggalSelesai: null },
    select: { dosenId: true },
  });
  const aktorP: Aktor = {
    penggunaId: await penggunaDosen(kaprodi.dosenId),
    peranAktif: kunciPeran({ jenis: "KAPRODI", prodiId: kurikulum.prodiId }),
    alamatIp: null,
  };
  const label = `${kurikulum.kode} angkatan ${sasaran.angkatan}`;

  let portofolio = await prisma.portofolioProdi.findFirst({
    where: { kurikulumId: sasaran.kurikulumId, angkatan: sasaran.angkatan, periodeAkademikId: periodeId },
    select: { id: true, status: true, penyebabUtama: true, keteranganTambahan: true, kesimpulan: true },
  });
  if (portofolio?.status === "FINAL") {
    catat(`Portofolio Program Studi ${label}: sudah Final, dilewati.`);
    return portofolio.id;
  }
  if (!portofolio) {
    const { id } = await pembuatan.buatPortofolioProdi(aktorP, kurikulum.prodiId, {
      kurikulumId: sasaran.kurikulumId,
      angkatan: sasaran.angkatan,
      periodeAkademikId: periodeId,
    });
    portofolio = { id, status: "DRAF", penyebabUtama: null, keteranganTambahan: null, kesimpulan: null };
    catat(`Portofolio Program Studi ${label}: dibuat (id ${id}).`);
  }
  const id = portofolio.id;

  const rekap = await finalisasi.dataKesiapanFinal(id);
  if (!rekap) throw new Error("Rekap CPL tidak dapat dihitung.");
  const belum = rekap.data.cplBelumTercapai;
  if (belum.length > 0 && !portofolio.penyebabUtama) {
    await analisisProdi.simpanAnalisisProdi(aktorP, {
      portofolioProdiId: id,
      bidang: "penyebabUtama",
      teks: "Kurangnya latihan studi kasus dalam proses pembelajaran untuk memahami persoalan riil yang dihadapi perusahaan; materi tidak terserap dengan baik di beberapa mata kuliah kontributor.",
      teksSebelum: null,
    });
  }
  if (!portofolio.keteranganTambahan) {
    await analisisProdi.simpanAnalisisProdi(aktorP, {
      portofolioProdiId: id,
      bidang: "keteranganTambahan",
      teks: "Mahasiswa lebih fokus pada aspek teknis dibanding soft skill.",
      teksSebelum: null,
    });
  }
  const adaCqi = new Set(rekap.data.cqiCplId);
  const standar = (
    await prisma.portofolioProdi.findUniqueOrThrow({
      where: { id },
      select: { kurikulum: { select: { parameterPenilaian: { select: { standarCapaian: true } } } } },
    })
  ).kurikulum.parameterPenilaian?.standarCapaian;
  for (const c of belum.filter((x) => !adaCqi.has(x.id))) {
    await cqiProdi.simpanCqiProdi(aktorP, {
      portofolioProdiId: id,
      id: null,
      cplId: c.id,
      masalahUtama: standar ? cqiProdi.masalahBawaan(standar) : "Capaian CPL di bawah standar",
      rencanaTindakan: "Tambahan sesi latihan studi kasus dan perbaikan rubrik asesmen pada mata kuliah kontributor.",
      penanggungJawab: "Tim Kurikulum",
      waktuPelaksanaan: "Semester Ganjil 2027/2028",
    });
  }
  if (!portofolio.kesimpulan) {
    const hasil = await (await import("@/server/modules/portfolios/program/recap")).hitungRekapCpl(id);
    if (!hasil) throw new Error("Rekap CPL tidak dapat dihitung.");
    const diukur = hasil.rekap.filter((r) => r.tercapai !== null);
    const teks = susunKesimpulan(diukur.length, diukur.filter((r) => r.tercapai).length, hasil.standar);
    await analisisProdi.simpanKesimpulanProdi(aktorP, { portofolioProdiId: id, teks, teksSebelum: null });
  }
  const jenisWajib = await prisma.refJenisDokumen.findMany({
    where: { level: "PROGRAM_STUDI", dibangkitkanSistem: false },
    select: { id: true, kode: true, nama: true },
  });
  const terunggah = new Set(
    (await prisma.dokumen.findMany({ where: { portofolioProdiId: id }, select: { jenisDokumenId: true } })).map((d) => d.jenisDokumenId),
  );
  for (const j of jenisWajib.filter((x) => !terunggah.has(x.id))) {
    const kunciObjek = `portofolio-prodi/${id}/${j.kode}/${crypto.randomUUID()}.pdf`;
    const berkas = await unggahContoh(kunciObjek, `${j.nama} ${label}`);
    await dokumenProdi.catatDokumenProdi(aktorP, {
      portofolioProdiId: id,
      jenisDokumenId: j.id,
      namaBerkas: `${j.nama} ${kurikulum.kode} ${sasaran.angkatan}.pdf`,
      kunciPenyimpanan: kunciObjek,
      ...berkas,
    });
  }

  const kesiapan = await finalisasi.periksaKesiapanFinal(id);
  expect(kesiapan?.syarat, `Syarat finalisasi ${label}`).toEqual([]);
  await finalisasi.finalkanPortofolioProdi(aktorP, {
    portofolioProdiId: id,
    alasanPengecualian: kesiapan!.belumDikunci.length > 0 ? "Skenario demo: mata kuliah kontributor periode lain belum dikunci." : null,
  });
  catat(`Portofolio Program Studi ${label}: Final (${belum.length} CPL belum tercapai, standar ${standar ? bulatkan(standar).toString() : "-"}%).`);
  return id;
}

describe("skenario demo", () => {
  it("mengisi Portofolio Mata Kuliah dan Portofolio Program Studi sampai Dikunci dan Final", async () => {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production")
      throw new Error("Skenario demo tidak boleh dijalankan di produksi.");
    const periode = await prisma.periodeAkademik.findFirstOrThrow({
      where: { aktif: true },
      select: { id: true, tahunAjaran: true, semester: true },
    });
    catat(`Periode aktif ${periode.tahunAjaran} ${periode.semester}.`);
    await skenarioMataKuliah(periode.id);
    const id = await skenarioProgramStudi(periode.id);
    catat(`Selesai. Buka /course-portfolios dan /program-portfolios/${id}.`);
  });
});
