/**
 * Program studi dan dosen Fakultas Informatika untuk seed (data dari program studi, 7 Desember 2026).
 *
 * Satu dosen hanya punya satu homebase (`dosen.prodi_id`), sedangkan jabatan Kaprodi adalah penugasan
 * terpisah (SDD 9.1). Dosen yang tercantum di dua prodi ditempatkan pada prodi pertama yang memuatnya
 * (keputusan pemilik produk, 7 Desember 2026):
 * - DJN (RPL dan TI) ber-homebase RPL;
 * - GKL dan SFY (Informatika dan Sains Data) ber-homebase Informatika; SFY tetap Kaprodi Sains Data.
 *
 * Dosen masuk dengan kode dosen dan kata sandi (KF-AUT-01 v1.2); NIP opsional dan surel tidak dipakai
 * (keputusan pemilik produk, 7 Desember 2026). Surel akun hanya kunci internal Better Auth.
 */

export interface DataDosen {
  kode: string;
  nama: string;
}

export interface DataProdi {
  kode: string;
  nama: string;
  /** Kode dosen yang menjabat Kaprodi; boleh ber-homebase di prodi lain. */
  kaprodi: string;
  dosen: readonly DataDosen[];
}

export const PRODI_FIF: readonly DataProdi[] = [
  {
    kode: "S1-RPL",
    nama: "S1 Rekayasa Perangkat Lunak",
    kaprodi: "JTI",
    dosen: [
      { kode: "JTI", nama: "Dr. Eng. Jati Hiliamsyah Husen, S.T., M.Eng." },
      { kode: "FVE", nama: "Dr. Arfive Gandhi, S.T., M.T.I." },
      { kode: "ZHH", nama: "Aaz Muhammad Hafidz Azis, S.T., M.T." },
      { kode: "HPY", nama: "Ario Harry Prayogo, S.Kom., M.Kom." },
      { kode: "SCD", nama: "Dr. Ati Suci Dian Martha, S.Kom., M.T." },
      { kode: "DAS", nama: "Assoc. Prof. Dana Sulistiyo Kusumo, S.T., M.T., Ph.D." },
      { kode: "MKS", nama: "Dr. Mira Kania Sabariah, S.T., M.T." },
      { kode: "MIU", nama: "Miftahul Adnan Rasyid, S.Kom., M.Kom." },
      { kode: "FDF", nama: "Feddy Dea Reskyadita, S.T., M.Kom." },
      { kode: "FFS", nama: "Fauzan Firdaus, S.Kom., M.T." },
      { kode: "FLF", nama: "Fadil Al Afgani, S.Kom., M.Kom." },
      { kode: "YPR", nama: "Yudi Priyadi, S.T., M.T." },
      { kode: "VLY", nama: "Villy Satria Praditha, S.Kom., M.Kom." },
      { kode: "NKS", nama: "Nungki Selviandro, S.Kom., M.Kom., Ph.D." },
      { kode: "OCH", nama: "Moch Nurul Indra Al Fauzan, S.Kom., M.Eng." },
      { kode: "FLN", nama: "Faidhil Nugrah Ramadhan Ahmad, S.Kom., M.Kom." },
      { kode: "FZD", nama: "Fauzan Ramadhan, S.Kom., M.Kom." },
      { kode: "JYN", nama: "Nurjayanti, S.T., M.Kom." },
      { kode: "YLS", nama: "Assoc. Prof. Dr. Yuliant Sibaroni, S.Si., M.T." },
      { kode: "VRE", nama: "Veronikha Effendy, S.T., M.T." },
      { kode: "UII", nama: "Utami Kusuma Dewi, S.Kom., M.Kom." },
      { kode: "DWF", nama: "Mahendra Dwifebri Purbolaksono, S.Kom., M.Kom." },
      { kode: "IGR", nama: "I Gede Manggala Putra, S.Kom., M.Kom." },
      { kode: "DJN", nama: "Danang Junaedi, S.T., M.T." },
    ],
  },
  {
    kode: "S1-IF",
    nama: "S1 Informatika",
    kaprodi: "MDS",
    dosen: [
      { kode: "ABK", nama: "Dr. Eng. Abdullah Iskandar, S.St., M.Eng." },
      { kode: "FMH", nama: "Dr. Aditya Firman Ihsan, S.Si., M.Si." },
      { kode: "ADF", nama: "Anditya Arifianto, S.T., M.T." },
      { kode: "ADR", nama: "Andrian Rakhmatsyah, S.T., M.T." },
      { kode: "ANM", nama: "Andy Maulana Yusuf, S.Kom., M.Kom." },
      { kode: "APK", nama: "Assoc. Prof. Angelina Prima Kurniati, S.T., M.T., Ph.D." },
      { kode: "NIQ", nama: "Aniq Atiqi Rohmawati, S.Si., M.Si." },
      { kode: "TSA", nama: "Annisa Aditsania, S.Si., M.Si." },
      { kode: "NLF", nama: "Dr. Arnida Lailatul Latifah, S.Si., M.Sc." },
      { kode: "BBD", nama: "Bambang Ari Wahyudi, S.Kom., M.T." },
      { kode: "BMG", nama: "Bambang Subeno, S.T., M.Kom." },
      { kode: "BDP", nama: "Bedy Purnama, S.Si., M.T., Ph.D." },
      { kode: "UAI", nama: "Bunyamin, M.Kom." },
      { kode: "DGS", nama: "Dr. Dadang Setiawan, S.T., M.Sc." },
      { kode: "DTO", nama: "Danang Triantoro Murdiansyah, S.Si., M.T." },
      { kode: "DWM", nama: "Dawam Dwi Jatmiko Suwawi, S.T., M.T." },
      { kode: "DDR", nama: "Drs. Dede Rohidin, M.T., Ph.D." },
      { kode: "DLW", nama: "Dr. Dede Tarwidi, S.Si., M.Si., M.Sc." },
      { kode: "DNS", nama: "Dr. Deni Saepudin, S.Si., M.Si." },
      { kode: "DAY", nama: "Assoc. Prof. Dr. Didit Adytia, S.Si., M.Si." },
      { kode: "DYA", nama: "Dr. Diyas Puspandari, S.S., M.Pd." },
      { kode: "DWS", nama: "Dodi Wisaksono Sudiharto, S.T., M.Kom." },
      { kode: "DQU", nama: "Dr. Dody Qori Utama, S.T., M.T." },
      { kode: "DRI", nama: "Donni Richasdy, S.T., M.T." },
      { kode: "EKD", nama: "Eko Darwiyanto, S.T., M.T." },
      { kode: "EAR", nama: "Assoc. Prof. Dr. Ema Rachmawati, S.T., M.T." },
      { kode: "EMJ", nama: "Erwid Musthofa Jadied, S.T., M.T." },
      { kode: "ERW", nama: "Assoc. Prof. Dr. Erwin Budi Setiawan, S.Si., M.T." },
      { kode: "FAZ", nama: "Dr. Fazmah Arif Yulianto, S.T., M.T." },
      { kode: "FBW", nama: "Febri Dawani, S.T., M.T." },
      { kode: "FSV", nama: "Assoc. Prof. Febryanti Sthevanie, S.T., M.T." },
      { kode: "FLO", nama: "Florita Diana Sari, S.S., M.Pd., Ph.D." },
      { kode: "GKL", nama: "Dr. Gamma Kosala, S.Si." },
      { kode: "GAW", nama: "Gede Agung Ary Wisudiawan, S.Kom., M.T." },
      { kode: "GIA", nama: "Gia Septiana Wulandari, S.Si., M.Si., Ph.D." },
      { kode: "HUI", nama: "Hani Nurrahmi, S.Kom., M.Kom." },
      { kode: "HMT", nama: "Hasmawati, S.Kom., M.Kom." },
      { kode: "HFL", nama: "Dr. Hilda Fahlena, S.Si., M.Si." },
      { kode: "IND", nama: "Dra. Indwiarti, M.Si." },
      { kode: "IPL", nama: "Irma Palupi, S.Si., M.Si., Ph.D." },
      { kode: "IKN", nama: "Assoc. Prof. Isman Kurniawan, S.Pd., M.Si., M.Sc., Ph.D." },
      { kode: "KMM", nama: "Assoc. Prof. Dr. Kemas Muslim Lhaksmana, S.T., M.Isd." },
      { kode: "KNR", nama: "Dr. Kurniawan Nur Ramadhani, S.T., M.T." },
      { kode: "AYU", nama: "Dr. Kusuma Ayu Laksitowening, S.T., M.T." },
      { kode: "LDS", nama: "Lidya Ningsih, S.T., M.Kom." },
      { kode: "MDS", nama: "Assoc. Prof. Dr. Mahmud Dwi Sulistiyo, S.T., M.T." },
      { kode: "MHD", nama: "Dr. Drs. Mahmud Imrona, M.T." },
      { kode: "MKY", nama: "Muhammad Al Makky, S.Kom., M.T." },
      { kode: "MAN", nama: "Muhammad Arief Nugroho, S.T., M.T." },
      { kode: "NIK", nama: "Nurul Ikhsan, S.Si., M.Si., M.Sc., Ph.D." },
      { kode: "PEY", nama: "Prasti Eko Yunanto, S.T., M.Kom." },
      { kode: "PHG", nama: "Prati Hutari Gani, S.T., M.T." },
      { kode: "PHN", nama: "Assoc. Prof. Dr. Putu Harry Gunawan, S.Si., M.Si., M.Sc." },
      { kode: "RFU", nama: "Dr. Rian Febrian Umbara, S.Si., M.Si." },
      { kode: "FKI", nama: "Dr. Rifki Wijaya, S.Si., M.T." },
      { kode: "NTT", nama: "Rio Nurtantyana, S.Pd., M.Pd., M.Sc., Ph.D." },
      { kode: "RSM", nama: "Dr. Rita Rismala, S.T., M.T." },
      { kode: "PHV", nama: "Rizka Reza Pahlevi, S.Kom., M.Kom." },
      { kode: "RSC", nama: "Rosa Reska Riskiana, S.T., M.T.I." },
      { kode: "SFY", nama: "Dr. Said Al Faraby, S.T., M.Sc." },
      { kode: "SMD", nama: "Assoc. Prof. Satria Mandala, S.T., M.Sc., Ph.D." },
      { kode: "SLL", nama: "Selly Meliana, S.Kom., M.Kom." },
      { kode: "UFI", nama: "Shaufiah, S.T., M.T." },
      { kode: "SYP", nama: "Shinta Yulia Puspitasari, S.T., M.T." },
      { kode: "SKH", nama: "Siti Amatullah Karimah, S.T., M.T." },
      { kode: "SSD", nama: "Siti Sa'Adah, S.T., M.T." },
      { kode: "SSI", nama: "Assoc. Prof. Sri Suryani Prasetiyowati, S.Si., M.Si." },
      { kode: "SWD", nama: "Ir. Sri Widowati, M.T." },
      { kode: "COK", nama: "Dr. Tjokorda Agung Budi Wirayuda, S.T., M.T." },
      { kode: "UNW", nama: "Assoc. Prof. Dr. Untari Novia Wisesty, S.T., M.T." },
      { kode: "WDU", nama: "Widi Astuti, S.T., M.Kom." },
      { kode: "WKF", nama: "Dr. Eng. Wikky Fawwaz Al Maki, S.T., M.Eng." },
      { kode: "YFA", nama: "Yanuar Firdaus Arie Wibowo, S.T., M.T." },
      { kode: "YDN", nama: "Yudhistira Nugraha, S.T., M.Ict Adv., D.Phil." },
      { kode: "ZKA", nama: "Prof. Dr. Z K Abdurahman Baizal, S.Si., M.Kom." },
      { kode: "AQI", nama: "Ayu Qatrunnada Istiqfarri, S.Kom., M.Kom." },
      { kode: "GMF", nama: "Gian Maxmillian Firdaus, S.Kom., M.Kom." },
      { kode: "SAR", nama: "Sabrina Adinda Sari, S.Kom., M.Kom." },
      { kode: "HYA", nama: "Dr. Hilya Tsaniya Ismet, S.Kom., M.Kom." },
      { kode: "BVM", nama: "Bintang Vieshe Mone, M.Kom." },
      { kode: "PAA", nama: "Pratama Azmi Atmajaya, S.Kom., M.Kom." },
      { kode: "WLR", nama: "Wilda Royhan, S.T., M.Kom." },
      { kode: "PPV", nama: "Prazna Paramitha Avi, S.Kom., M.T." },
    ],
  },
  {
    kode: "S1-TI",
    nama: "S1 Teknologi Informasi",
    kaprodi: "END",
    // DJN juga mengajar di sini; homebase-nya S1-RPL.
    dosen: [
      { kode: "UIW", nama: "Aulia Arif Wardana, S.Kom., M.T." },
      { kode: "TYH", nama: "Aristyo Hadikusuma, S.ST., M.T." },
      { kode: "DOK", nama: "Dita Oktaria, S.Kom., M.T." },
      { kode: "NMR", nama: "Dr. Anung Asmoro, S.T., M.T." },
      { kode: "FSY", nama: "Dr. Farisya Setiadi, S.T., M.T.I." },
      { kode: "END", nama: "Endro Ariyanto, S.T., M.T." },
      { kode: "HHN", nama: "Hilal Hudan Nuha, S.T., M.T., Ph.D." },
      { kode: "MJS", nama: "Muhammad Johan Alibasa, S.T., M.T., Ph.D." },
      { kode: "MTD", nama: "Monterico Adrian, S.T., M.T." },
      { kode: "NGS", nama: "Novian Anggis Suwastika, S.T., M.T." },
      { kode: "RYJ", nama: "Rahmat Yasirandi, S.T., M.T." },
      { kode: "GMO", nama: "Rio Guntur Utomo, S.T., M.T., Ph.D." },
      { kode: "TDR", nama: "Ramanti Dharayani, S.T., M.T.I." },
      { kode: "SPO", nama: "Sidik Prabowo, S.T., M.T." },
      { kode: "SBG", nama: "Satria Akbar Mugitama, S.Kom., M.Kom." },
      { kode: "YGO", nama: "Yogi Anggun Saloko Yudo, S.Kom., Ph.D." },
    ],
  },
  {
    kode: "S1-DS",
    nama: "S1 Sains Data",
    kaprodi: "SFY",
    // GKL dan SFY juga mengajar di sini; homebase keduanya S1-IF.
    dosen: [
      { kode: "WRH", nama: "Assoc. Prof. Dr. Warih Maharani, S.T., M.T." },
      { kode: "MAB", nama: "Dr. Ir. Moch. Arif Bijaksana, M.Tech." },
      { kode: "NGN", nama: "Dr. Nur Ghaniaviyanto Ramadhan, S.Kom., M.Kom." },
      { kode: "IMD", nama: "Dr. Imelda Atastina, S.Si., M.T." },
      { kode: "JDN", nama: "Assoc. Prof. Drs. Jondri, M.Si." },
      { kode: "VIR", nama: "Dr. Fhira Nhita, S.T., M.T." },
      { kode: "IYK", nama: "Dr. I Wayan Palton Anuwiksa, S.Si., M.Si." },
      { kode: "KMS", nama: "Assoc. Prof. Kemas Rahmat Saleh Wiharja, S.T., M.Eng., Ph.D." },
      { kode: "AZN", nama: "Dr. Azka Khoirunnisa, S.Si.Kom., M.Kom." },
      { kode: "RZY", nama: "Agus Fachrur Rozy, S.Si., M.Stat." },
      { kode: "NFD", nama: "Annisa Nurfida, A.Md.Kom., S.Kom PGDip." },
      { kode: "GHK", nama: "Ghina Khoerunnisa, S.Kom., M.Kom." },
      { kode: "WHS", nama: "Wahyu Suryaningrat, S.Mat., M.Mat." },
      { kode: "YEN", nama: "Yeyen Hamidah, M.Pd." },
    ],
  },
];

/** Prodi tempat kurikulum, mata kuliah, dan mahasiswa contoh berada. */
export const KODE_PRODI_CONTOH = "S1-IF";

/**
 * Dosen S1 Informatika yang memegang peran pada mata kuliah contoh. Kaprodi diambil dari PRODI_FIF.
 * Pemilihan ini hanya untuk data demo dan tidak mencerminkan penugasan sungguhan.
 */
export const DOSEN_CONTOH = { dosen1: "ADF", dosen2: "DRI", dosen3: "DWM" } as const;

/** Menghentikan seed bila kode dosen ganda atau Kaprodi tidak terdaftar sebagai dosen. */
export function periksaDataDosen(prodi: readonly DataProdi[] = PRODI_FIF): void {
  const kode = prodi.flatMap((p) => p.dosen.map((d) => d.kode));
  const ganda = kode.filter((k, i) => kode.indexOf(k) !== i);
  if (ganda.length > 0) throw new Error(`Kode dosen ganda: ${[...new Set(ganda)].join(", ")}.`);
  const terdaftar = new Set(kode);
  for (const p of prodi) {
    if (!terdaftar.has(p.kaprodi)) throw new Error(`Kaprodi ${p.nama} (${p.kaprodi}) tidak ada di daftar dosen.`);
  }
  for (const k of Object.values(DOSEN_CONTOH)) {
    if (!terdaftar.has(k)) throw new Error(`Dosen contoh ${k} tidak ada di daftar dosen.`);
  }
}
