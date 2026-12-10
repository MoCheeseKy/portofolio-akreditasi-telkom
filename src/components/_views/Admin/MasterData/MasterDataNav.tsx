"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "cn";

/** Tab jenis data induk (UI-03). Jenis lain ditambahkan seiring modulnya dikerjakan. */
const TAB = [
  { judul: "Perguruan Tinggi", href: "/admin/master-data/universities" },
  { judul: "Fakultas", href: "/admin/master-data/faculties" },
  { judul: "Program Studi", href: "/admin/master-data/study-programs" },
  { judul: "Kurikulum", href: "/admin/master-data/curricula" },
  { judul: "Mata Kuliah", href: "/admin/master-data/courses" },
  { judul: "Kelas", href: "/admin/master-data/classes" },
  { judul: "Dosen", href: "/admin/master-data/lecturers" },
  { judul: "Mahasiswa", href: "/admin/master-data/students" },
  { judul: "Periode Akademik", href: "/admin/master-data/periods" },
  { judul: "Metode Pembelajaran", href: "/admin/master-data/learning-methods" },
  { judul: "Teknik Asesmen", href: "/admin/master-data/assessment-techniques" },
  { judul: "Jenis Dokumen", href: "/admin/master-data/document-types" },
] as const;

function IndikatorTab() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-primary" />;
}

export function NavigasiDataInduk() {
  const pathname = usePathname();
  const tabAktif = useRef<HTMLAnchorElement>(null);

  // Pada layar sempit daftar tab digulir; pastikan tab yang sedang dibuka terlihat.
  useEffect(() => {
    tabAktif.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label="Jenis data induk" className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b border-border pb-0.5">
        {TAB.map((tab) => {
          const aktif = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                ref={aktif ? tabAktif : undefined}
                href={tab.href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "-mb-0.5 inline-flex h-10 items-center gap-1.5 border-b-2 px-3.5 text-sm font-medium transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                  aktif
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                <IndikatorTab />
                {tab.judul}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
