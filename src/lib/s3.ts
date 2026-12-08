import "server-only";
import { S3Client } from "@aws-sdk/client-s3";

import { env } from "@/lib/env";

const konfigurasi = env();

/** Klien Neon Object Storage (kompatibel S3). Kedua bucket bersifat privat (SDD 11.2). */
export const s3 = new S3Client({
  endpoint: konfigurasi.AWS_ENDPOINT_URL_S3,
  region: konfigurasi.AWS_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: konfigurasi.AWS_ACCESS_KEY_ID,
    secretAccessKey: konfigurasi.AWS_SECRET_ACCESS_KEY,
  },
});

export const bucket = {
  /** Dokumen bukti permanen dan dokumen hasil penguncian atau finalisasi. */
  dokumen: konfigurasi.DOCUMENT_BUCKET_NAME,
  /** Berkas impor dan hasil ekspor sesuai permintaan; boleh dihapus setelah 7 hari. */
  sementara: konfigurasi.TEMPORARY_BUCKET_NAME,
} as const;
