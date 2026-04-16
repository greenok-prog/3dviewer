import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import fs from "fs";
import path from "path";
import { writeFile } from "fs/promises";
import { prisma } from "@/lib/prisma";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Функция сохранения файла
async function saveFile(file: File, subdir: string, filename?: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name || ".bin");
  const safeName = filename ?? `${nanoid()}${ext}`;
  const dirPath = path.join(UPLOAD_DIR, subdir);

  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });

  const filePath = path.join(dirPath, safeName);
  await writeFile(filePath, buffer);

  return `/uploads/${subdir}/${safeName}`;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const name = formData.get("name") as string | null;
    const description = formData.get("description") as string | null;
    const area = formData.get("area") as string | null;

    const designFile = formData.get("design") as File | null;
    const constructionFile = formData.get("construction") as File | null;
    const thumbnailFile = formData.get("thumbnail") as File | null;

    const photos = formData.getAll("photos") as File[];
    const videos = formData.getAll("videos") as File[];

    if (!designFile) {
      return NextResponse.json({ error: "Файл дизайна обязателен" }, { status: 400 });
    }

    const modelId = nanoid();
    const subdir = `models/${modelId}`;

    // 📦 Основные файлы
    const mainPath = await saveFile(designFile, subdir, "main.glb");
    const designPath = await saveFile(designFile, subdir, "design.glb");

    const constructionPath = constructionFile
      ? await saveFile(constructionFile, subdir, "construction.glb")
      : null;

    const thumbnailPath = thumbnailFile
      ? await saveFile(thumbnailFile, subdir, "thumbnail.jpg")
      : null;

    // 💾 Создание модели
    await prisma.model.create({
      data: {
        id: modelId,
        name: name ?? "Без названия",
        description,
        main_file_path: mainPath,
        design_file_path: designPath,
        construction_file_path: constructionPath,
        thumbnail_path: thumbnailPath,
        area,
        is_public: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    });

    // =====================================================
    // 📎 ДОПОЛНИТЕЛЬНЫЕ ФАЙЛЫ (динамические вкладки)
    // =====================================================

    const extraFiles: { file: File; title: string }[] = [];

    formData.forEach((value, key) => {
      const match = key.match(/files\[(\d+)\]\[(file|title)\]/);
      if (!match) return;

      const index = Number(match[1]);
      const type = match[2];

      if (!extraFiles[index]) {
        extraFiles[index] = { file: null as any, title: "" };
      }

      if (type === "file" && value instanceof File) {
        extraFiles[index].file = value;
      }

      if (type === "title") {
        extraFiles[index].title = value as string;
      }
    });

    if (extraFiles.length > 0) {
      const filesData = [];

      for (const item of extraFiles) {
        if (!item?.file) continue;

        const filePath = await saveFile(
          item.file,
          path.join(subdir, "files")
        );

        filesData.push({
          modelId,
          title: item.title || "Без названия",
          file_path: filePath,
        });
      }

      if (filesData.length > 0) {
        await prisma.modelFile.createMany({
          data: filesData,
        });
      }
    }

    // =====================================================
    // 📸 Фото
    // =====================================================

    if (photos.length > 0) {
      const photoUrls: string[] = [];

      for (const photo of photos) {
        if (photo instanceof File) {
          const photoPath = await saveFile(photo, path.join(subdir, "photos"));
          photoUrls.push(photoPath);
        }
      }

      if (photoUrls.length > 0) {
        await prisma.modelPhoto.createMany({
          data: photoUrls.map((url) => ({ modelId, url })),
        });
      }
    }

    // =====================================================
    // 🎥 Видео
    // =====================================================

    if (videos.length > 0) {
      const videoUrls: string[] = [];

      for (const video of videos) {
        if (video instanceof File) {
          const videoPath = await saveFile(video, path.join(subdir, "videos"));
          videoUrls.push(videoPath);
        }
      }

      if (videoUrls.length > 0) {
        await prisma.modelVideo.createMany({
          data: videoUrls.map((url) => ({ modelId, url })),
        });
      }
    }

    return NextResponse.json({ success: true, modelId });

  } catch (error) {
    console.error("Ошибка загрузки модели:", error);
    return NextResponse.json(
      { error: "Ошибка при загрузке модели" },
      { status: 500 }
    );
  }
}