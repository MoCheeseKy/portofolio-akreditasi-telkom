"use client";

import { useState, type ReactNode } from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type TableOptions,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { KakiPaginasi } from "@/components/_shared/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** Fitur tabel bersama: pencarian, pengurutan, dan halaman di sisi klien. */
export const fiturTabel = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, text: sortFn_text },
  filterFns: { includesString: filterFn_includesString },
});

export type FiturTabel = typeof fiturTabel;
export type KolomTabel<TData extends object> = TableOptions<FiturTabel, TData>["columns"];

const UKURAN_HALAMAN = 20;

interface TabelDataProps<TData extends object> {
  /** Kolom yang stabil (didefinisikan di tingkat modul atau dengan `useMemo`). */
  kolom: KolomTabel<TData>;
  data: TData[];
  /** Label tabel untuk pembaca layar, misalnya "Daftar fakultas". */
  label: string;
  placeholderCari?: string;
  /** Tombol di sisi kanan bilah alat, misalnya "Tambah fakultas". */
  aksi?: ReactNode;
  pesanKosong?: string;
  idBaris?: (baris: TData) => string;
}

/**
 * Tabel data (TanStack Table v9) dengan kotak cari, pengurutan per kolom, dan halaman 20 baris.
 * Data daftar data induk kecil sehingga diolah di klien; daftar besar memakai halaman di server (SDD 10.1).
 */
export function TabelData<TData extends object>({
  kolom,
  data,
  label,
  placeholderCari = "Cari…",
  aksi,
  pesanKosong = "Belum ada data.",
  idBaris,
}: TabelDataProps<TData>) {
  const [cari, setCari] = useState("");
  const [halamanIndex, setHalamanIndex] = useState(0);

  function ubahCari(nilaiBaru: string) {
    setCari(nilaiBaru);
    setHalamanIndex(0);
  }

  const table = useTable({
    features: fiturTabel,
    columns: kolom,
    data,
    getRowId: idBaris ? (baris) => idBaris(baris) : undefined,
    globalFilterFn: "includesString",
    state: {
      globalFilter: cari,
      pagination: { pageIndex: halamanIndex, pageSize: UKURAN_HALAMAN },
    },
    onGlobalFilterChange: (nilai) => ubahCari(typeof nilai === "function" ? nilai(cari) : String(nilai ?? "")),
    onPaginationChange: (pembaru) => {
      const berikut =
        typeof pembaru === "function" ? pembaru({ pageIndex: halamanIndex, pageSize: UKURAN_HALAMAN }) : pembaru;
      setHalamanIndex(berikut.pageIndex);
    },
  });

  const baris = table.getRowModel().rows;
  const jumlah = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize } = table.state.pagination;
  const jumlahHalaman = Math.max(1, table.getPageCount());
  if (halamanIndex >= jumlahHalaman) {
    setHalamanIndex(jumlahHalaman - 1);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={cari}
            onChange={(e) => ubahCari(e.target.value)}
            placeholder={placeholderCari}
            aria-label={placeholderCari}
            className="pr-8 pl-9"
          />
          {cari && (
            <button
              type="button"
              onClick={() => ubahCari("")}
              aria-label="Bersihkan pencarian"
              className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>
        {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <Table aria-label={label}>
          <TableHeader className="bg-muted/45">
            {table.getHeaderGroups().map((grup) => (
              <TableRow key={grup.id}>
                {grup.headers.map((header) => {
                  const arah = header.column.getIsSorted();
                  const bisaUrut = header.column.getCanSort();
                  return (
                    <TableHead
                      key={header.id}
                      aria-sort={arah === "asc" ? "ascending" : arah === "desc" ? "descending" : undefined}
                      className="h-11 px-4 text-xs font-semibold text-muted-foreground"
                    >
                      {header.isPlaceholder ? null : bisaUrut ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          <table.FlexRender header={header} />
                          {arah === "asc" ? (
                            <ArrowUp aria-hidden="true" className="size-3.5 text-primary" />
                          ) : arah === "desc" ? (
                            <ArrowDown aria-hidden="true" className="size-3.5 text-primary" />
                          ) : (
                            <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-45" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {baris.length === 0 ? (
              <TableRow>
                <TableCell colSpan={table.getAllLeafColumns().length} className="h-28 text-center text-sm text-muted-foreground">
                  {cari ? `Tidak ada data yang cocok dengan "${cari}".` : pesanKosong}
                </TableCell>
              </TableRow>
            ) : (
              baris.map((row) => (
                <TableRow key={row.id} className="transition-colors hover:bg-muted/35">
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} className="px-4 py-3">
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <KakiPaginasi
        jumlah={jumlah}
        awal={jumlah === 0 ? 0 : pageIndex * pageSize + 1}
        akhir={Math.min((pageIndex + 1) * pageSize, jumlah)}
        halaman={pageIndex + 1}
        jumlahHalaman={table.getPageCount()}
        sebelum={{ onClick: () => table.previousPage(), disabled: !table.getCanPreviousPage() }}
        berikut={{ onClick: () => table.nextPage(), disabled: !table.getCanNextPage() }}
      />
    </div>
  );
}
