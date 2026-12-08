"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

/** Tab jenis data induk (UI-03). Jenis lain ditambahkan seiring modulnya dikerjakan. */
const TAB = [
  { judul: "Perguruan Tinggi", href: "/admin/data-induk/perguruan-tinggi" },
  { judul: "Fakultas", href: "/admin/data-induk/fakultas" },
  { judul: "Program Studi", href: "/admin/data-induk/program-studi" },
  { judul: "Kurikulum", href: "/admin/data-induk/kurikulum" },
  { judul: "Mata Kuliah", href: "/admin/data-induk/mata-kuliah" },
  { judul: "Kelas", href: "/admin/data-induk/kelas" },
  { judul: "Dosen", href: "/admin/data-induk/dosen" },
  { judul: "Mahasiswa", href: "/admin/data-induk/mahasiswa" },
  { judul: "Periode Akademik", href: "/admin/data-induk/periode" },
  { judul: "Metode Pembelajaran", href: "/admin/data-induk/metode-pembelajaran" },
  { judul: "Teknik Asesmen", href: "/admin/data-induk/teknik-asesmen" },
  { judul: "Jenis Dokumen", href: "/admin/data-induk/jenis-dokumen" },
] as const;

export function NavigasiDataInduk() {
  const pathname = usePathname();
  const tabAktif = useRef<HTMLAnchorElement>(null);

  // Pada layar sempit daftar tab digulir; pastikan tab yang sedang dibuka terlihat.
  useEffect(() => {
    tabAktif.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label="Jenis data induk" className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {TAB.map((tab) => {
          const aktif = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                ref={aktif ? tabAktif : undefined}
                href={tab.href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex h-10 items-center border-b-2 px-3 text-sm font-medium transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                  aktif
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {tab.judul}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
