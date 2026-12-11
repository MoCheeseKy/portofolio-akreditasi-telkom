import type { OpsiPilihan } from "@/components/_shared/FormFields/SelectField";

export interface NilaiPenyaringAudit {
  pelaku: string;
  objek: string;
  aksi: string;
  idRekaman: string;
  dari: string;
  sampai: string;
}

export type KunciPenyaringAudit = keyof NilaiPenyaringAudit;

export interface OpsiPenyaringAudit {
  pelaku: readonly OpsiPilihan[];
  objek: readonly OpsiPilihan[];
  aksi: readonly OpsiPilihan[];
}

export interface ChipPenyaringAktif {
  kunci: KunciPenyaringAudit;
  label: string;
  nilaiTampil: string;
}

export interface BarisPerubahanAudit {
  bidang: string;
  sebelum: string;
  sesudah: string;
}

export interface RingkasanEntriAudit {
  waktu: string;
  pelaku: string;
  peran: string | null;
  aksiLabel: string;
  aksiVarian: "destructive" | "success" | "secondary";
  objekLabel: string;
  idRekaman: string;
  alasan: string | null;
  alamatIp: string | null;
  adaSebelumDanSesudah: boolean;
}
