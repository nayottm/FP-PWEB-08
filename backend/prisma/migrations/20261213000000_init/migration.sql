-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MAHASISWA', 'KOORDINATOR', 'DOSEN');

-- CreateEnum
CREATE TYPE "StatusPendaftaran" AS ENUM ('DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "StatusPilihan" AS ENUM ('MENUNGGU', 'DITERIMA', 'DITOLAK', 'GUGUR');

-- CreateEnum
CREATE TYPE "StatusLogbook" AS ENUM ('MENUNGGU', 'DISETUJUI', 'REVISI');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "nrpNip" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mitra" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "bidang" TEXT NOT NULL,
    "kota" TEXT NOT NULL,
    "kuota" INTEGER NOT NULL,
    "sisaKuota" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mitra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pendaftaran" (
    "id" SERIAL NOT NULL,
    "mahasiswaId" INTEGER NOT NULL,
    "status" "StatusPendaftaran" NOT NULL DEFAULT 'DIAJUKAN',
    "mitraDiterimaId" INTEGER,
    "dosenId" INTEGER,
    "tglMulai" DATE,
    "nilaiAkhir" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pendaftaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilihanMitra" (
    "id" SERIAL NOT NULL,
    "pendaftaranId" INTEGER NOT NULL,
    "mitraId" INTEGER NOT NULL,
    "prioritas" INTEGER NOT NULL,
    "posisi" TEXT,
    "status" "StatusPilihan" NOT NULL DEFAULT 'MENUNGGU',

    CONSTRAINT "PilihanMitra_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Logbook" (
    "id" SERIAL NOT NULL,
    "pendaftaranId" INTEGER NOT NULL,
    "mingguKe" INTEGER NOT NULL,
    "kegiatan" TEXT NOT NULL,
    "status" "StatusLogbook" NOT NULL DEFAULT 'MENUNGGU',
    "catatanDosen" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Logbook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogAktivitas" (
    "id" SERIAL NOT NULL,
    "pendaftaranId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "aksi" TEXT NOT NULL,
    "statusDari" "StatusPendaftaran",
    "statusKe" "StatusPendaftaran",
    "keterangan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAktivitas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_nrpNip_key" ON "User"("nrpNip");

-- CreateIndex
CREATE INDEX "Mitra_bidang_idx" ON "Mitra"("bidang");

-- CreateIndex
CREATE INDEX "Pendaftaran_mahasiswaId_idx" ON "Pendaftaran"("mahasiswaId");

-- CreateIndex
CREATE INDEX "Pendaftaran_status_idx" ON "Pendaftaran"("status");

-- CreateIndex
CREATE INDEX "Pendaftaran_mitraDiterimaId_idx" ON "Pendaftaran"("mitraDiterimaId");

-- CreateIndex
CREATE INDEX "Pendaftaran_createdAt_idx" ON "Pendaftaran"("createdAt");

-- CreateIndex
CREATE INDEX "PilihanMitra_mitraId_idx" ON "PilihanMitra"("mitraId");

-- CreateIndex
CREATE UNIQUE INDEX "PilihanMitra_pendaftaranId_mitraId_key" ON "PilihanMitra"("pendaftaranId", "mitraId");

-- CreateIndex
CREATE UNIQUE INDEX "PilihanMitra_pendaftaranId_prioritas_key" ON "PilihanMitra"("pendaftaranId", "prioritas");

-- CreateIndex
CREATE UNIQUE INDEX "Logbook_pendaftaranId_mingguKe_key" ON "Logbook"("pendaftaranId", "mingguKe");

-- CreateIndex
CREATE INDEX "LogAktivitas_pendaftaranId_idx" ON "LogAktivitas"("pendaftaranId");

-- CreateIndex
CREATE INDEX "LogAktivitas_createdAt_idx" ON "LogAktivitas"("createdAt");

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_mahasiswaId_fkey" FOREIGN KEY ("mahasiswaId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_mitraDiterimaId_fkey" FOREIGN KEY ("mitraDiterimaId") REFERENCES "Mitra"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pendaftaran" ADD CONSTRAINT "Pendaftaran_dosenId_fkey" FOREIGN KEY ("dosenId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilihanMitra" ADD CONSTRAINT "PilihanMitra_pendaftaranId_fkey" FOREIGN KEY ("pendaftaranId") REFERENCES "Pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilihanMitra" ADD CONSTRAINT "PilihanMitra_mitraId_fkey" FOREIGN KEY ("mitraId") REFERENCES "Mitra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logbook" ADD CONSTRAINT "Logbook_pendaftaranId_fkey" FOREIGN KEY ("pendaftaranId") REFERENCES "Pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAktivitas" ADD CONSTRAINT "LogAktivitas_pendaftaranId_fkey" FOREIGN KEY ("pendaftaranId") REFERENCES "Pendaftaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAktivitas" ADD CONSTRAINT "LogAktivitas_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;