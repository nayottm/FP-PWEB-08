-- Migrasi tulisan tangan: aturan yang tidak bisa diungkapkan di schema.prisma.
-- Tujuannya "sabuk pengaman": walaupun kode backend punya bug, database tetap menolak
-- data yang melanggar anti-tujuan brief (kuota minus, diterima ganda, dst).

-- ── Mitra: kuota tidak boleh minus (anti-tujuan #1) ──────────────────────────
ALTER TABLE "Mitra" ADD CONSTRAINT "Mitra_kuota_tidak_negatif"
  CHECK ("kuota" >= 0);
ALTER TABLE "Mitra" ADD CONSTRAINT "Mitra_sisaKuota_tidak_negatif"
  CHECK ("sisaKuota" >= 0);
ALTER TABLE "Mitra" ADD CONSTRAINT "Mitra_sisaKuota_maks_kuota"
  CHECK ("sisaKuota" <= "kuota");

-- ── Pendaftaran: satu mahasiswa hanya boleh punya SATU pendaftaran belum final (R2) ──
-- Partial unique index: hanya baris berstatus non-final yang dihitung.
CREATE UNIQUE INDEX "Pendaftaran_satu_aktif_per_mahasiswa"
  ON "Pendaftaran"("mahasiswaId")
  WHERE "status" IN ('DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN');

-- Status DITERIMA/BERJALAN/SELESAI wajib punya mitra penerima.
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_mitra_wajib_saat_diterima"
  CHECK ("status" NOT IN ('DITERIMA', 'BERJALAN', 'SELESAI') OR "mitraDiterimaId" IS NOT NULL);

-- BERJALAN/SELESAI wajib punya dosen pembimbing dan tanggal mulai.
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_dosen_tglMulai_wajib_saat_berjalan"
  CHECK ("status" NOT IN ('BERJALAN', 'SELESAI') OR ("dosenId" IS NOT NULL AND "tglMulai" IS NOT NULL));

-- Nilai akhir hanya ada saat SELESAI, dan SELESAI wajib punya nilai (0–100).
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_nilai_sesuai_status"
  CHECK (
    ("status" = 'SELESAI' AND "nilaiAkhir" IS NOT NULL AND "nilaiAkhir" BETWEEN 0 AND 100)
    OR ("status" <> 'SELESAI' AND "nilaiAkhir" IS NULL)
  );

-- ── PilihanMitra: maksimal 3 pilihan, satu pilihan DITERIMA (R2, R3) ─────────
-- unique(pendaftaranId, prioritas) + prioritas 1..3  =>  paling banyak 3 baris per pendaftaran.
ALTER TABLE "PilihanMitra" ADD CONSTRAINT "PilihanMitra_prioritas_1_sampai_3"
  CHECK ("prioritas" BETWEEN 1 AND 3);

-- Mahasiswa tidak mungkin diterima di dua mitra: paling banyak satu pilihan DITERIMA.
CREATE UNIQUE INDEX "PilihanMitra_satu_diterima_per_pendaftaran"
  ON "PilihanMitra"("pendaftaranId")
  WHERE "status" = 'DITERIMA';

-- ── Logbook ──────────────────────────────────────────────────────────────────
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_mingguKe_positif"
  CHECK ("mingguKe" >= 1);

-- ── LogAktivitas: jejak tidak boleh diubah (append-only) ─────────────────────
CREATE FUNCTION "tolak_ubah_log_aktivitas"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'LogAktivitas bersifat append-only: baris tidak boleh diubah';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "LogAktivitas_append_only"
  BEFORE UPDATE ON "LogAktivitas"
  FOR EACH ROW EXECUTE FUNCTION "tolak_ubah_log_aktivitas"();