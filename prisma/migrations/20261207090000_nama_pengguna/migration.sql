-- Masuk dengan nama pengguna (KF-AUT-01 v1.2, keputusan pemilik produk 7 Desember 2026).
-- NIP dosen menjadi opsional.
ALTER TABLE "dosen" ALTER COLUMN "nip" DROP NOT NULL;

ALTER TABLE "pengguna" ADD COLUMN "nama_pengguna" VARCHAR(20);

-- Isi baris lama: kode dosen bila ada, selain itu bagian lokal surel (huruf kapital, tanpa titik).
UPDATE "pengguna" p SET "nama_pengguna" = d."kode" FROM "dosen" d WHERE d."pengguna_id" = p."id" AND d."kode" IS NOT NULL;
UPDATE "pengguna" SET "nama_pengguna" = LEFT(UPPER(REPLACE(SPLIT_PART("surel", '@', 1), '.', '')), 20) WHERE "nama_pengguna" IS NULL;

ALTER TABLE "pengguna" ALTER COLUMN "nama_pengguna" SET NOT NULL;

CREATE UNIQUE INDEX "pengguna_nama_pengguna_key" ON "pengguna"("nama_pengguna");
