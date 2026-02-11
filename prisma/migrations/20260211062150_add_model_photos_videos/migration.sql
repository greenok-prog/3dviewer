/*
  Warnings:

  - You are about to drop the column `video_path` on the `Model` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Model" DROP COLUMN "video_path";

-- CreateTable
CREATE TABLE "ModelVideo" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "ModelVideo_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ModelVideo" ADD CONSTRAINT "ModelVideo_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;
