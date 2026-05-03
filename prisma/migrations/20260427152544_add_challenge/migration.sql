-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('BELUM', 'SUDAH', 'SKIP');

-- CreateTable
CREATE TABLE "ChallengeWeek" (
    "id" TEXT NOT NULL,
    "weekNumber" INTEGER NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'BELUM',
    "savedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChallengeWeek_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeWeek_weekNumber_key" ON "ChallengeWeek"("weekNumber");
