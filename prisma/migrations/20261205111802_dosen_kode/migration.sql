-- AlterTable
ALTER TABLE "dosen" ADD COLUMN     "kode" VARCHAR(10);

-- CreateIndex
CREATE UNIQUE INDEX "dosen_kode_key" ON "dosen"("kode");

