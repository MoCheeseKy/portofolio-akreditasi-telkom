import "server-only";
import { S3Client } from "@aws-sdk/client-s3";

import { env } from "./env";

let klienS3: S3Client | undefined;
let namaBucket: { readonly dokumen: string; readonly sementara: string } | undefined;

/** Klien Neon Object Storage (kompatibel S3), diinisialisasi saat pertama kali dipakai. Kedua bucket bersifat privat (SDD 11.2). */
export function ambilS3(): S3Client {
  if (!klienS3) {
    const konfigurasi = env();
    klienS3 = new S3Client({
      endpoint: konfigurasi.AWS_ENDPOINT_URL_S3,
      region: konfigurasi.AWS_REGION,
      forcePathStyle: true,
      credentials: {
        accessKeyId: konfigurasi.AWS_ACCESS_KEY_ID,
        secretAccessKey: konfigurasi.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  return klienS3;
}

/** Nama bucket Neon Object Storage (privat, SDD 11.2). */
export function ambilBucket() {
  if (!namaBucket) {
    const konfigurasi = env();
    namaBucket = {
      /** Dokumen bukti permanen dan dokumen hasil penguncian atau finalisasi. */
      dokumen: konfigurasi.DOCUMENT_BUCKET_NAME,
      /** Berkas impor dan hasil ekspor sesuai permintaan; boleh dihapus setelah 7 hari. */
      sementara: konfigurasi.TEMPORARY_BUCKET_NAME,
    };
  }
  return namaBucket;
}
