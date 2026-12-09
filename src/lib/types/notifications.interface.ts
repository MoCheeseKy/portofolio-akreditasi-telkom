/** DTO notifikasi untuk komponen antarmuka (KF-PDK-04, UI-02). Aman dipakai di Client Component. */
export interface BarisNotifikasi {
  id: number;
  judul: string;
  isi: string | null;
  tautan: string | null;
  /** Waktu dibuat untuk tampilan, misalnya "7 Des 2026 10.15". */
  waktu: string;
  dibaca: boolean;
}
