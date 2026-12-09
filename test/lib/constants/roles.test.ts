import { describe, expect, it } from "vitest";

import { kunciPeran } from "@/lib/constants/roles";

describe("kunciPeran (format cookie SDD 9.2)", () => {
  it("menulis lingkup setiap jenis peran", () => {
    expect(kunciPeran({ jenis: "ADMIN", fakultasId: null })).toBe("ADMIN");
    expect(kunciPeran({ jenis: "ADMIN", fakultasId: 3 })).toBe("ADMIN:fakultas=3");
    expect(kunciPeran({ jenis: "PENJAMIN_MUTU", fakultasId: 1 })).toBe("PENJAMIN_MUTU:fakultas=1");
    expect(kunciPeran({ jenis: "KAPRODI", prodiId: 2 })).toBe("KAPRODI:prodi=2");
    expect(kunciPeran({ jenis: "KOORDINATOR", mataKuliahId: 42, periodeId: 7 })).toBe("KOORDINATOR:mk=42;periode=7");
    expect(kunciPeran({ jenis: "DOSEN", periodeId: 7 })).toBe("DOSEN:periode=7");
  });
});
