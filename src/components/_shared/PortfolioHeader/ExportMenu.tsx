"use client";

import { ChevronDown, Download, FileArchive, FileDown, FileSpreadsheet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface MenuUnduhLaporanProps {
  /** Prefiks jalur API laporan, mis. `/api/reports/course-portfolios/12` atau `/api/reports/program-portfolios/4`. */
  dasarJalur: string;
}

/**
 * Mengelompokkan tiga tautan unduhan laporan (PDF, XLSX, ZIP) ke dalam satu menu dropdown
 * agar bilah status rincian portofolio tetap ringkas dan lega.
 */
export function MenuUnduhLaporan({ dasarJalur }: MenuUnduhLaporanProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" className="gap-1.5" />}>
        <Download aria-hidden="true" className="size-4" />
        <span>Unduh laporan</span>
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuItem
          render={<a href={`${dasarJalur}/pdf`} />}
          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2"
        >
          <FileDown aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <span className="block text-sm font-medium text-foreground">Laporan PDF</span>
            <span className="block text-xs text-muted-foreground">Ringkasan dokumen portofolio lengkap</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          render={<a href={`${dasarJalur}/xlsx`} />}
          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2"
        >
          <FileSpreadsheet aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
          <div className="min-w-0">
            <span className="block text-sm font-medium text-foreground">Buku Kerja XLSX</span>
            <span className="block text-xs text-muted-foreground">Rekap nilai & capaian siap olah</span>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          render={<a href={`${dasarJalur}/zip`} />}
          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2"
        >
          <FileArchive aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <span className="block text-sm font-medium text-foreground">Paket Bukti ZIP</span>
            <span className="block text-xs text-muted-foreground">PDF beserta seluruh dokumen pendukung</span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
