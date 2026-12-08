-- KF-LAP-01, KNF-10: PDF Portofolio Mata Kuliah dibangkitkan dan disimpan saat penguncian (SDD 8.3 langkah 6),
-- sehingga membutuhkan jenis dokumen bangkitan Sistem tingkat mata kuliah. Data referensi; tidak mengubah skema.
INSERT INTO "ref_jenis_dokumen" ("kode", "nama", "level", "wajib", "dibangkitkan_sistem")
VALUES ('MK_PORTOFOLIO', 'Portofolio Mata Kuliah (PDF)', 'MATA_KULIAH', false, true)
ON CONFLICT ("kode") DO NOTHING;
