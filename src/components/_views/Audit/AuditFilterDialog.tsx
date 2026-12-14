"use client";

import { PilihanCari } from "@/components/_shared/FormFields/ComboboxField";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";

import { mulaiProgresNavigasi } from "@/components/_layouts/MainLayout/navigation/navigation-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ChipPenyaringAktif, KunciPenyaringAudit, NilaiPenyaringAudit, OpsiPenyaringAudit } from "./audit-filter.interface";

interface BilahPenyaringAuditProps {
  judulId: string;
  nilaiAwal: NilaiPenyaringAudit;
  opsi: OpsiPenyaringAudit;
  chipAktif: readonly ChipPenyaringAktif[];
}

const KOSONG: NilaiPenyaringAudit = {
  pelaku: "",
  objek: "",
  aksi: "",
  idRekaman: "",
  dari: "",
  sampai: "",
};

function buatUrlAudit(nilai: NilaiPenyaringAudit): string {
  const parameter = new URLSearchParams();
  if (nilai.pelaku) parameter.set("pelaku", nilai.pelaku);
  if (nilai.objek) parameter.set("objek", nilai.objek);
  if (nilai.aksi) parameter.set("aksi", nilai.aksi);
  if (nilai.idRekaman.trim()) parameter.set("idRekaman", nilai.idRekaman.trim());
  if (nilai.dari) parameter.set("dari", nilai.dari);
  if (nilai.sampai) parameter.set("sampai", nilai.sampai);
  const query = parameter.toString();
  return query ? `/audit?${query}` : "/audit";
}

/**
 * Bilah atas kartu Aktivitas pada Log Audit: tombol pemicu modal filter
 * dengan lencana jumlah aktif, serta deretan chip filter yang dapat dilepas satu per satu.
 */
export function BilahPenyaringAudit({ judulId, nilaiAwal, opsi, chipAktif }: BilahPenyaringAuditProps) {
  const router = useRouter();
  const [terbuka, setTerbuka] = useState(false);
  const [draf, setDraf] = useState<NilaiPenyaringAudit>(nilaiAwal);
  const [sedangMemuat, mulaiTransisi] = useTransition();

  const jumlahAktif = chipAktif.length;
  const rentangTerbalik = Boolean(draf.dari && draf.sampai && draf.dari > draf.sampai);

  function bukaModal() {
    setDraf(nilaiAwal);
    setTerbuka(true);
  }

  function navigasi(tujuan: string) {
    mulaiProgresNavigasi();
    mulaiTransisi(() => {
      router.push(tujuan);
    });
  }

  function terapkan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rentangTerbalik) return;
    setTerbuka(false);
    navigasi(buatUrlAudit(draf));
  }

  function aturUlangSemua() {
    setDraf(KOSONG);
    setTerbuka(false);
    if (jumlahAktif > 0) {
      navigasi("/audit");
    }
  }

  function hapusSatuChip(kunci: KunciPenyaringAudit) {
    navigasi(buatUrlAudit({ ...nilaiAwal, [kunci]: "" }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id={judulId} className="type-subtitle-2-semibold">
            Aktivitas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {jumlahAktif > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={sedangMemuat}
              onClick={aturUlangSemua}
              className="text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Atur ulang
            </Button>
          )}
          <Button
            type="button"
            variant={jumlahAktif > 0 ? "default" : "outline"}
            size="sm"
            disabled={sedangMemuat}
            onClick={bukaModal}
            className="gap-2"
          >
            {sedangMemuat ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <SlidersHorizontal aria-hidden="true" className="size-4" />
            )}
            <span>Filter</span>
            {jumlahAktif > 0 && (
              <Badge
                variant="secondary"
                className="ml-0.5 h-5 min-w-5 rounded-full bg-primary-foreground/20 px-1.5 text-[11px] font-semibold text-primary-foreground"
              >
                {jumlahAktif}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {chipAktif.length > 0 && (
        <div
          aria-label="Filter aktif"
          className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3"
        >
          <span className="text-xs font-medium text-muted-foreground">Filter:</span>
          {chipAktif.map((chip) => (
            <span
              key={chip.kunci}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 py-1 pr-1.5 pl-2.5 text-xs text-foreground"
            >
              <span className="text-muted-foreground">{chip.label}:</span>
              <span className="font-medium">{chip.nilaiTampil}</span>
              <button
                type="button"
                disabled={sedangMemuat}
                onClick={() => hapusSatuChip(chip.kunci)}
                aria-label={`Hapus filter ${chip.label}`}
                className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
              >
                <X aria-hidden="true" className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="p-6 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Filter Log Audit</DialogTitle>
            <DialogDescription>
              Filter riwayat aktivitas berdasarkan pelaku, objek, jenis aksi, ID rekaman, atau rentang tanggal (WIB).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={terapkan} className="mt-2 flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="filter-pelaku">Pelaku</Label>
                <PilihanCari
                  id="filter-pelaku"
                  nilai={draf.pelaku}
                  opsi={opsi.pelaku}
                  placeholder="Semua pelaku (ketik nama)"
                  pesanTidakCocok="Pelaku tidak ditemukan."
                  onUbah={(v) => setDraf((s) => ({ ...s, pelaku: v }))}
                />
              </div>
              <PilihanModal
                id="penyaring-objek"
                label="Objek"
                nilai={draf.objek}
                opsi={opsi.objek}
                placeholder="Semua objek"
                onUbah={(v) => setDraf((s) => ({ ...s, objek: v }))}
              />
              <PilihanModal
                id="penyaring-aksi"
                label="Aksi"
                nilai={draf.aksi}
                opsi={opsi.aksi}
                placeholder="Semua aksi"
                onUbah={(v) => setDraf((s) => ({ ...s, aksi: v }))}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="penyaring-id">ID rekaman</Label>
                <Input
                  id="penyaring-id"
                  name="idRekaman"
                  inputMode="numeric"
                  value={draf.idRekaman}
                  onChange={(e) => setDraf((s) => ({ ...s, idRekaman: e.target.value }))}
                  placeholder="Misalnya 12"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="penyaring-dari">Tanggal dari</Label>
                <Input
                  id="penyaring-dari"
                  name="dari"
                  type="date"
                  value={draf.dari}
                  onChange={(e) => setDraf((s) => ({ ...s, dari: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="penyaring-sampai">Tanggal sampai</Label>
                <Input
                  id="penyaring-sampai"
                  name="sampai"
                  type="date"
                  value={draf.sampai}
                  onChange={(e) => setDraf((s) => ({ ...s, sampai: e.target.value }))}
                />
              </div>
            </div>

            {rentangTerbalik && (
              <p role="alert" className="text-xs font-medium text-destructive">
                Tanggal dari tidak boleh lebih besar daripada tanggal sampai.
              </p>
            )}

            <DialogFooter className="-mx-6 -mb-6 flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraf(KOSONG)}
                className="text-muted-foreground hover:text-foreground"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Bersihkan isian
              </Button>
              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setTerbuka(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={rentangTerbalik} iconStart={<Search aria-hidden="true" />}>
                  Terapkan filter
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface PilihanModalProps {
  id: string;
  label: string;
  nilai: string;
  opsi: readonly { nilai: string; label: string }[];
  placeholder: string;
  onUbah: (nilai: string) => void;
}

function PilihanModal({ id, label, nilai, opsi, placeholder, onUbah }: PilihanModalProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={nilai} onValueChange={(v: string | null) => onUbah(v ?? "")}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue>{(v: string | null) => opsi.find((o) => o.nilai === v)?.label ?? placeholder}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {opsi.map((o) => (
            <SelectItem key={o.nilai || "__semua__"} value={o.nilai}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
