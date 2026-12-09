import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { labelTabel, TABEL_BERLABEL } from "@/lib/constants/audit";

/** Semua nilai `namaTabel: "..."` yang ditulis modul layanan ke log audit. */
function tabelTeraudit(dir: string): Set<string> {
  const hasil = new Set<string>();
  for (const nama of readdirSync(dir)) {
    const jalur = join(dir, nama);
    if (statSync(jalur).isDirectory()) {
      for (const t of tabelTeraudit(jalur)) hasil.add(t);
    } else if (/\.tsx?$/.test(nama) && !nama.includes(".test.")) {
      // `orderBy: { namaTabel: "asc" }` di modul pembaca log bukan nama tabel.
      for (const m of readFileSync(jalur, "utf8").matchAll(/namaTabel: "([a-z_]+)"/g)) if (m[1] !== "asc" && m[1] !== "desc") hasil.add(m[1]!);
    }
  }
  return hasil;
}

describe("label objek log audit (UI-13)", () => {
  it("setiap tabel yang dicatat modul layanan memiliki label bahasa Indonesia", () => {
    const tanpaLabel = [...tabelTeraudit(join(process.cwd(), "src", "server"))].filter((t) => !TABEL_BERLABEL.includes(t));
    expect(tanpaLabel).toEqual([]);
  });

  it("menampilkan nama tabel apa adanya bila belum terdaftar", () => {
    expect(labelTabel("catatan_tinjauan")).toBe("Catatan tinjauan");
    expect(labelTabel("tabel_baru")).toBe("tabel_baru");
  });
});
