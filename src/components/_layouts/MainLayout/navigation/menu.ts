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

import type { JenisPeran } from "@/lib/constants/roles";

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
 * hak akses di server (SDD 9.2). Rute portofolio dengan parameter (`/course-portfolios/[id]`, dst.)
 * dibuka dari halaman daftarnya.
 */
export const MENU: readonly KelompokMenu[] = [
  {
    item: [{ judul: "Beranda", href: "/home", ikon: LayoutDashboard }],
  },
  {
    judul: "Kurikulum",
    item: [
      { judul: "Profil Lulusan dan CPL", href: "/curriculum/cpl", ikon: GraduationCap, peran: ["KAPRODI"] },
      { judul: "Matriks CPMK–CPL", href: "/curriculum/matrix", ikon: Grid3x3, peran: ["KAPRODI"] },
      // `/courses` mengalihkan ke CPMK mata kuliah pada peran Koordinator yang aktif.
      { judul: "CPMK Mata Kuliah", href: "/courses", ikon: BookOpenCheck, peran: ["KOORDINATOR"] },
    ],
  },
  {
    judul: "Portofolio",
    item: [
      // Koordinator dialihkan ke portofolio mata kuliah pada peran aktifnya.
      {
        judul: "Portofolio Mata Kuliah",
        href: "/course-portfolios",
        ikon: FolderOpen,
        peran: ["ADMIN", "PENJAMIN_MUTU", "KAPRODI", "KOORDINATOR", "DOSEN"],
      },
      { judul: "Portofolio Program Studi", href: "/program-portfolios", ikon: Landmark, peran: ["ADMIN", "PENJAMIN_MUTU", "KAPRODI"] },
    ],
  },
  {
    judul: "Administrasi",
    item: [
      { judul: "Data Induk", href: "/admin/master-data", ikon: Database, peran: ["ADMIN"] },
      { judul: "Penugasan", href: "/admin/assignments", ikon: UserCog, peran: ["ADMIN"] },
      {
        judul: "Parameter Penilaian",
        href: "/admin/parameters",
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
