import {
  BookOpenCheck,
  Database,
  FolderOpen,
  Grid3x3,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  type LucideIcon,
  ScrollText,
  SlidersHorizontal,
  UserCog,
} from "lucide-react";

import type { JenisPeran } from "@/lib/peran";

export interface ItemMenu {
  judul: string;
  href: string;
  ikon: LucideIcon;
  /** Peran yang boleh melihat item; kosong berarti semua pengguna yang masuk. */
  peran?: readonly JenisPeran[];
}

export interface KelompokMenu {
  /** Judul kelompok; kosong untuk kelompok pertama tanpa judul. */
  judul?: string;
  item: readonly ItemMenu[];
}

/**
 * Menu bilah samping sesuai rute SDD 3.2. Menyembunyikan menu tidak menggantikan pemeriksaan
 * hak akses di server (SDD 9.2). Rute portofolio dengan parameter (`/portofolio-mk/[id]`, dst.)
 * dibuka dari halaman daftarnya.
 */
export const MENU: readonly KelompokMenu[] = [
  {
    item: [{ judul: "Beranda", href: "/beranda", ikon: LayoutDashboard }],
  },
  {
    judul: "Kurikulum",
    item: [
      { judul: "Profil Lulusan dan CPL", href: "/kurikulum/cpl", ikon: GraduationCap, peran: ["KAPRODI"] },
      { judul: "Matriks CPMK–CPL", href: "/kurikulum/matriks", ikon: Grid3x3, peran: ["KAPRODI"] },
      // `/mata-kuliah` mengalihkan ke CPMK mata kuliah pada peran Koordinator yang aktif.
      { judul: "CPMK Mata Kuliah", href: "/mata-kuliah", ikon: BookOpenCheck, peran: ["KOORDINATOR"] },
    ],
  },
  {
    judul: "Portofolio",
    item: [
      // Koordinator dialihkan ke portofolio mata kuliah pada peran aktifnya.
      {
        judul: "Portofolio Mata Kuliah",
        href: "/portofolio-mk",
        ikon: FolderOpen,
        peran: ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"],
      },
      { judul: "Portofolio Program Studi", href: "/portofolio-prodi", ikon: Landmark, peran: ["ADMIN", "PENJAMIN_MUTU", "KAPRODI"] },
    ],
  },
  {
    judul: "Administrasi",
    item: [
      { judul: "Data Induk", href: "/admin/data-induk", ikon: Database, peran: ["ADMIN"] },
      { judul: "Penugasan", href: "/admin/penugasan", ikon: UserCog, peran: ["ADMIN"] },
      {
        judul: "Parameter Penilaian",
        href: "/admin/parameter",
        ikon: SlidersHorizontal,
        peran: ["ADMIN", "KAPRODI"],
      },
      { judul: "Log Audit", href: "/audit", ikon: ScrollText, peran: ["ADMIN", "PENJAMIN_MUTU", "KAPRODI"] },
    ],
  },
];

/** Menu yang terlihat oleh peran aktif; kelompok tanpa item yang terlihat dihilangkan. */
export function menuUntukPeran(peranAktif: JenisPeran | null, menu: readonly KelompokMenu[] = MENU): KelompokMenu[] {
  return menu
    .map((kelompok) => ({
      ...kelompok,
      item: kelompok.item.filter(
        (item) => !item.peran || (peranAktif !== null && item.peran.includes(peranAktif)),
      ),
    }))
    .filter((kelompok) => kelompok.item.length > 0);
}

/** Item aktif bila rutenya sama dengan path atau path berada di bawahnya. */
export function rutenAktif(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
