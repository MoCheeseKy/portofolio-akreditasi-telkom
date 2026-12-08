-- KF-PMK-01: Portofolio Mata Kuliah dibuat otomatis saat kelas pertama dibuat (SDD 9.2).
-- Mengisi portofolio untuk pasangan mata kuliah dan periode yang sudah memiliki kelas sebelum
-- aturan ini berlaku, hanya pada periode yang belum ditutup.
INSERT INTO "portofolio_mk" ("mata_kuliah_id", "periode_akademik_id")
SELECT DISTINCT k."mata_kuliah_id", k."periode_akademik_id"
FROM "kelas" k
JOIN "periode_akademik" p ON p."id" = k."periode_akademik_id"
WHERE NOT p."ditutup"
ON CONFLICT ("mata_kuliah_id", "periode_akademik_id") DO NOTHING;
