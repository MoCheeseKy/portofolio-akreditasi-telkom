-- KF-LAP-02, 03, KNF-10: PDF Portofolio Program Studi dibangkitkan dan disimpan saat finalisasi (SDD 8.4 langkah 4),
-- sehingga membutuhkan jenis dokumen bangkitan Sistem tingkat program studi. Data referensi; tidak mengubah skema.
INSERT INTO "ref_jenis_dokumen" ("kode", "nama", "level", "wajib", "dibangkitkan_sistem")
VALUES ('PRODI_PORTOFOLIO', 'Portofolio Program Studi (PDF)', 'PROGRAM_STUDI', false, true)
ON CONFLICT ("kode") DO NOTHING;
