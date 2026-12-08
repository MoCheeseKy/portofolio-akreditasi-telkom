-- AlterTable
ALTER TABLE "log_audit" ADD COLUMN     "fakultas_id" INTEGER,
ADD COLUMN     "prodi_id" INTEGER;

-- CreateIndex
CREATE INDEX "log_audit_fakultas_id_dibuat_pada_idx" ON "log_audit"("fakultas_id", "dibuat_pada");

-- CreateIndex
CREATE INDEX "log_audit_prodi_id_dibuat_pada_idx" ON "log_audit"("prodi_id", "dibuat_pada");

-- CreateIndex
CREATE INDEX "log_audit_dibuat_pada_idx" ON "log_audit"("dibuat_pada");

-- SDD 7.15: entri berlingkup program studi selalu menyertakan fakultasnya, agar Admin dan Penjamin
-- Mutu fakultas juga dapat membacanya. Log lama tidak diisi ulang karena log_audit hanya dapat ditambah.
ALTER TABLE "log_audit"
  ADD CONSTRAINT "log_audit_lingkup_check" CHECK ("prodi_id" IS NULL OR "fakultas_id" IS NOT NULL);
