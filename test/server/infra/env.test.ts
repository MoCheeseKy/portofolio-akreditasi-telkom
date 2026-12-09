import { describe, expect, it } from "vitest";

import { EnvTidakValid, validasiEnv } from "@/server/infra/env";

const RAHASIA = "rahasia-uji-yang-panjangnya-lebih-dari-32-karakter";

function envContoh(timpa: Record<string, string | undefined> = {}) {
  return {
    DATABASE_URL: "postgresql://pengguna:sandi@pooler.contoh.neon.tech/db?sslmode=require",
    DIRECT_URL: "postgresql://pengguna:sandi@langsung.contoh.neon.tech/db?sslmode=require",
    AWS_ENDPOINT_URL_S3: "https://penyimpanan.contoh.neon.tech",
    AWS_ACCESS_KEY_ID: "kunci-akses",
    AWS_SECRET_ACCESS_KEY: "kunci-rahasia",
    AWS_REGION: "ap-southeast-1",
    DOCUMENT_BUCKET_NAME: "document",
    TEMPORARY_BUCKET_NAME: "temporary",
    BETTER_AUTH_SECRET: RAHASIA,
    BETTER_AUTH_URL: "http://localhost:3000",
    ...timpa,
  };
}

function tangkapGalat(sumber: Record<string, string | undefined>): EnvTidakValid {
  try {
    validasiEnv(sumber);
  } catch (galat) {
    if (galat instanceof EnvTidakValid) return galat;
    throw galat;
  }
  throw new Error("validasiEnv seharusnya menolak masukan ini");
}

describe("validasiEnv", () => {
  it("menerima konfigurasi lengkap tanpa SMTP", () => {
    const hasil = validasiEnv(envContoh());

    expect(hasil.DATABASE_URL).toContain("pooler");
    expect(hasil.SMTP_HOST).toBeUndefined();
    expect(hasil.SMTP_PORT).toBeUndefined();
  });

  it("menganggap nilai SMTP yang kosong sebagai tidak diisi", () => {
    const hasil = validasiEnv(envContoh({ SMTP_HOST: "", SMTP_PORT: "  " }));

    expect(hasil.SMTP_HOST).toBeUndefined();
    expect(hasil.SMTP_PORT).toBeUndefined();
  });

  it("mengubah SMTP_PORT menjadi angka", () => {
    expect(validasiEnv(envContoh({ SMTP_PORT: "587" })).SMTP_PORT).toBe(587);
  });

  it("menolak SMTP_PORT di luar rentang", () => {
    const galat = tangkapGalat(envContoh({ SMTP_PORT: "70000" }));

    expect(galat.masalah).toEqual([
      { variabel: "SMTP_PORT", pesan: "harus di antara 1 dan 65535" },
    ]);
  });

  it("mendaftar setiap variabel wajib yang hilang atau kosong", () => {
    const galat = tangkapGalat(envContoh({ DATABASE_URL: undefined, AWS_REGION: "   " }));

    expect(galat.masalah).toEqual([
      { variabel: "DATABASE_URL", pesan: "wajib diisi" },
      { variabel: "AWS_REGION", pesan: "wajib diisi" },
    ]);
  });

  it("menolak URL basis data yang bukan PostgreSQL", () => {
    const galat = tangkapGalat(envContoh({ DIRECT_URL: "mysql://localhost/db" }));

    expect(galat.masalah[0]?.variabel).toBe("DIRECT_URL");
    expect(galat.masalah[0]?.pesan).toMatch(/PostgreSQL/);
  });

  it("menolak BETTER_AUTH_SECRET yang terlalu pendek", () => {
    const galat = tangkapGalat(envContoh({ BETTER_AUTH_SECRET: "pendek" }));

    expect(galat.masalah[0]?.variabel).toBe("BETTER_AUTH_SECRET");
    expect(galat.masalah[0]?.pesan).toMatch(/minimal 32 karakter/);
  });

  it("tidak pernah memuat nilai variabel di dalam pesan galat", () => {
    const sandiDb = "sandi-sangat-rahasia";
    const galat = tangkapGalat(
      envContoh({
        DATABASE_URL: `bukan-url-${sandiDb}`,
        BETTER_AUTH_SECRET: "rahasia-pendek",
      }),
    );

    expect(galat.message).not.toContain(sandiDb);
    expect(galat.message).not.toContain("rahasia-pendek");
    expect(galat.message).toContain("DATABASE_URL");
    expect(galat.message).toContain("BETTER_AUTH_SECRET");
  });
});
