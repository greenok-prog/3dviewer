-- CreateTable
CREATE TABLE "StandArea" (
    "id" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "sqm" INTEGER NOT NULL,

    CONSTRAINT "StandArea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StandArea_size_key" ON "StandArea"("size");
