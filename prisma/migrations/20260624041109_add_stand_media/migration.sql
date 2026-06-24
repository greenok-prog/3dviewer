-- CreateTable
CREATE TABLE "StandMedia" (
    "id" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "stand_type" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "media_type" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StandMedia_pkey" PRIMARY KEY ("id")
);
