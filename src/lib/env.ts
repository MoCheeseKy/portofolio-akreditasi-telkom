import "server-only";
import { z } from "zod";

const WAJIB = "wajib diisi";

const teksWajib = z.string({ error: WAJIB }).trim().min(1, WAJIB);

/** Nilai kosong diperlakukan sama dengan tidak diisi. */
const teksOpsional = z
  .string()
  .trim()
  .optional()
  .transform((nilai) => nilai || undefined);

const urlPostgres = teksWajib.pipe(
  z.url({
    protocol: /^postgres(ql)?$/,
    error: "harus berupa URL koneksi PostgreSQL (postgresql://…)",
  }),
);

const urlHttp = teksWajib.pipe(
  z.url({ protocol: /^https?$/, error: "harus berupa URL http:// atau https://" }),
);

export const skemaEnv = z.object({
  DATABASE_URL: urlPostgres,
  DIRECT_URL: urlPostgres,

  AWS_ENDPOINT_URL_S3: urlHttp,
  AWS_ACCESS_KEY_ID: teksWajib,
  AWS_SECRET_ACCESS_KEY: teksWajib,
  AWS_REGION: teksWajib,
  DOCUMENT_BUCKET_NAME: teksWajib,
  TEMPORARY_BUCKET_NAME: teksWajib,

  BETTER_AUTH_SECRET: teksWajib.min(
    32,
    "minimal 32 karakter acak; buat dengan `openssl rand -base64 32`",
  ),
  BETTER_AUTH_URL: urlHttp,

  // Surel untuk notifikasi (KF-PDK-04) dan atur ulang kata sandi; boleh kosong pada pengembangan.
  SMTP_HOST: teksOpsional,
  SMTP_PORT: teksOpsional.pipe(
    z.coerce
      .number<string>({ error: "harus berupa angka port" })
      .int("harus berupa bilangan bulat")
      .min(1, "harus di antara 1 dan 65535")
      .max(65535, "harus di antara 1 dan 65535")
      .optional(),
  ),
  SMTP_USER: teksOpsional,
  SMTP_PASSWORD: teksOpsional,
  SMTP_FROM: teksOpsional,

  // Rahasia pemanggil `GET /api/cron/notifications` (KF-PDK-04); kosong berarti pengingat terjadwal nonaktif.
  CRON_SECRET: teksOpsional.pipe(z.string().min(32, "minimal 32 karakter acak; buat dengan `openssl rand -base64 32`").optional()),
});

export type Env = z.infer<typeof skemaEnv>;

export interface MasalahEnv {
  variabel: string;
  pesan: string;
}

/**
 * Galat konfigurasi. Pesannya hanya memuat nama variabel dan penyebabnya, tidak pernah nilainya,
 * agar rahasia tidak ikut tercetak ke terminal atau log.
 */
export class EnvTidakValid extends Error {
  readonly masalah: MasalahEnv[];

  constructor(masalah: MasalahEnv[]) {
    super(
      [
        "Variabel lingkungan tidak valid:",
        ...masalah.map(({ variabel, pesan }) => `- ${variabel}: ${pesan}`),
        "Perbaiki berkas .env (lihat .env.example), lalu jalankan ulang aplikasi.",
      ].join("\n"),
    );
    this.name = "EnvTidakValid";
    this.masalah = masalah;
  }
}

export function validasiEnv(sumber: Record<string, string | undefined>): Env {
  const hasil = skemaEnv.safeParse(sumber);
  if (hasil.success) return hasil.data;

  throw new EnvTidakValid(
    hasil.error.issues.map((masalah) => ({
      variabel: masalah.path.join(".") || "(akar)",
      pesan: masalah.message,
    })),
  );
}

let envTervalidasi: Env | undefined;

/**
 * Variabel lingkungan yang sudah divalidasi. Validasi dijalankan sekali saat pertama dipanggil,
 * bukan saat modul diimpor, sehingga `prisma generate` dan tes tidak bergantung pada `.env`.
 */
export function env(): Env {
  envTervalidasi ??= validasiEnv(process.env);
  return envTervalidasi;
}
