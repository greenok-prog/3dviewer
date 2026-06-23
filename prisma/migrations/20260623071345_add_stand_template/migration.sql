-- CreateTable
CREATE TABLE "StandTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stand_type" TEXT NOT NULL,
    "stand_category" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "model_file_path" TEXT NOT NULL,
    "thumbnail_path" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StandTemplate_pkey" PRIMARY KEY ("id")
);
