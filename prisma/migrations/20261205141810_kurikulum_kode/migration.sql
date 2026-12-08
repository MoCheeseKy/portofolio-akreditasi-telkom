-- Kode kurikulum sebagai kunci impor (SRS 9.2 kode_kurikulum). Baris lama diisi kode sementara
-- K<id> agar kolom dapat dibuat NOT NULL; Admin dapat menggantinya lewat formulir kurikulum.
ALTER TABLE "kurikulum" ADD COLUMN "kode" VARCHAR(20);
UPDATE "kurikulum" SET "kode" = 'K' || "id" WHERE "kode" IS NULL;
ALTER TABLE "kurikulum" ALTER COLUMN "kode" SET NOT NULL;
CREATE UNIQUE INDEX "kurikulum_kode_key" ON "kurikulum"("kode");
