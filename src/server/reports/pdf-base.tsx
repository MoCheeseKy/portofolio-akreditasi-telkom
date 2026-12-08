import "server-only";
import type { ReactNode } from "react";
import { Font, StyleSheet, Text, View } from "@react-pdf/renderer";

import { bulatkan, type Decimal } from "@/lib/calculations";

/*
 * Bagian bersama PDF portofolio (KF-LAP-01, 02, 03): huruf, gaya, judul bagian, dan tabel sederhana. Huruf bawaan
 * Helvetica (WinAnsi), sehingga karakter di luar himpunan itu diganti agar tidak tercetak rusak.
 */

const ZONA = "Asia/Jakarta";
export const formatWaktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: ZONA });
export const waktu = (t: Date) => `${formatWaktu.format(t)} WIB`;

/** Karakter tambahan WinAnsi di luar Latin-1. */
const WINANSI = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
const PENGGANTI: Record<string, string> = { "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "×": "x", "−": "-", " ": " " };

/** Menyesuaikan teks dengan huruf Helvetica bawaan PDF; karakter yang tidak tersedia diganti "?". */
export function teksAman(teks: string): string {
  let hasil = "";
  for (const k of teks.normalize("NFC")) {
    const kode = k.codePointAt(0)!;
    if (PENGGANTI[k] !== undefined) hasil += PENGGANTI[k];
    else if (k === "\n" || k === "\t" || (kode >= 0x20 && kode <= 0x7e) || (kode >= 0xa0 && kode <= 0xff) || WINANSI.has(k)) hasil += k;
    else hasil += "?";
  }
  return hasil;
}

// Pemenggalan bawaan berbasis bahasa Inggris memotong kata Indonesia secara keliru ("den-gan"); dimatikan.
Font.registerHyphenationCallback((kata) => [kata]);

export const angka = (n: Decimal | null) => (n === null ? "–" : bulatkan(n).toString().replace(".", ","));

export const BIRU = "#1f3a68";
export const GARIS = "#c9d3e0";
export const LATAR = "#eef2f7";

export const s = StyleSheet.create({
  halaman: { paddingTop: 64, paddingBottom: 48, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 9, color: "#1b1f24", lineHeight: 1.35 },
  kepala: {
    position: "absolute",
    top: 22,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.75,
    borderBottomColor: GARIS,
    paddingBottom: 5,
    fontSize: 7.5,
    color: "#55606e",
  },
  kaki: {
    position: "absolute",
    top: 812,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#55606e",
  },
  tandaAir: {
    position: "absolute",
    top: 330,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 130,
    fontFamily: "Helvetica-Bold",
    color: "#d64545",
    opacity: 0.12,
    transform: "rotate(-35deg)",
  },
  judul: {
    backgroundColor: BIRU,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 15,
    textAlign: "center",
    paddingVertical: 9,
    borderRadius: 4,
  },
  subjudul: { textAlign: "center", marginTop: 5, marginBottom: 4, fontSize: 10 },
  status: { textAlign: "center", marginBottom: 14, fontSize: 8.5, color: "#55606e" },
  bagian: { marginBottom: 16 },
  kepalaBagian: { flexDirection: "row", alignItems: "center", marginBottom: 7, borderBottomWidth: 1, borderBottomColor: BIRU, paddingBottom: 3 },
  nomor: {
    backgroundColor: BIRU,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    width: 18,
    height: 18,
    textAlign: "center",
    paddingTop: 3,
    borderRadius: 2,
    marginRight: 7,
  },
  namaBagian: { fontFamily: "Helvetica-Bold", fontSize: 11.5, color: BIRU },
  barisIdentitas: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: GARIS, paddingVertical: 3 },
  labelIdentitas: { width: 130, color: "#55606e" },
  tabel: { borderWidth: 0.75, borderColor: GARIS },
  barisTabel: { flexDirection: "row", borderTopWidth: 0.5, borderTopColor: GARIS },
  judulTabel: { flexDirection: "row", backgroundColor: BIRU, color: "#ffffff", fontFamily: "Helvetica-Bold" },
  sel: { padding: 4 },
  tebal: { fontFamily: "Helvetica-Bold" },
  redup: { color: "#55606e" },
  miring: { fontFamily: "Helvetica-Oblique", color: "#55606e" },
  paragraf: { marginBottom: 4 },
  label: { fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 2 },
  kotakCatatan: { marginTop: 8, backgroundColor: LATAR, padding: 6, borderRadius: 3 },
});

export const T = Text;
export const aman = (teks: string | null | undefined) => (teks ? teksAman(teks) : "–");

export function Bagian({ nomor, judul, children }: { nomor: number; judul: string; children: ReactNode }) {
  return (
    <View style={s.bagian}>
      <View style={s.kepalaBagian} minPresenceAhead={60} wrap={false}>
        <T style={s.nomor}>{nomor}</T>
        <T style={s.namaBagian}>{judul}</T>
      </View>
      {children}
    </View>
  );
}

export interface Kolom {
  judul: string;
  lebar: number;
}

/** Tabel sederhana; `lebar` adalah porsi flex setiap kolom. */
export function Tabel({ kolom, baris }: { kolom: Kolom[]; baris: string[][] }) {
  return (
    <View style={s.tabel}>
      <View style={s.judulTabel} fixed>
        {kolom.map((k) => (
          <T key={k.judul} style={[s.sel, { flex: k.lebar }]}>
            {k.judul}
          </T>
        ))}
      </View>
      {baris.map((b, i) => (
        <View key={i} style={[s.barisTabel, i % 2 === 1 ? { backgroundColor: LATAR } : {}]} wrap={false}>
          {b.map((isi, j) => (
            <T key={j} style={[s.sel, { flex: kolom[j]!.lebar }]}>
              {isi}
            </T>
          ))}
        </View>
      ))}
    </View>
  );
}
