import { deleteModelFiles } from "@/lib/file-storage"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs";
import {default as fsPr} from "fs/promises";
import { nanoid } from "nanoid"
import { writeFile } from "fs/promises"

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

async function saveFile(file: File, subdir: string, filename?: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name || ".bin")
  const safeName = filename ?? `${nanoid()}${ext}`
  const dirPath = path.join(UPLOAD_DIR, subdir)
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true })

  const filePath = path.join(dirPath, safeName)
  await writeFile(filePath, buffer)
  return `/uploads/${subdir}/${safeName}`
}

// ===== GET =====
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const model = await prisma.model.findUnique({
    where: { id: id },
    include: { photos: true, videos:true },
  })

  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

  return NextResponse.json({
    model: {
      ...model,
      url: model.main_file_path,
      variants: {
        construction: model.construction_file_path,
        design: model.design_file_path,
      },
      videos: model.videos.map((v) => ({
        id: v.id,
        url: v.url,
      })),
      thumbnail: model.thumbnail_path,
      version: model.updated_at.getTime(),
      photos: model.photos.map((p) => ({
        id: p.id,
        url: p.url,
      })),
    },
  })
}

// ===== PUT =====
// ===== PUT =====
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {

    const existingModel = await prisma.model.findUnique({
      where: { id },
    });

    const formData = await req.formData();
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const area = formData.get("area") as string;

    const deletedPhotos = formData.get("deletedPhotos")
      ? JSON.parse(formData.get("deletedPhotos") as string)
      : [];
    const deletedVideos = formData.get("deletedVideos")
      ? JSON.parse(formData.get("deletedVideos") as string)
      : [];

    const designFile = formData.get("design") as File | null;
    const constructionFile = formData.get("construction") as File | null;
    const thumbnailFile = formData.get("thumbnail") as File | null;

    const newPhotos = formData.getAll("photos") as File[];
    const newVideos = formData.getAll("videos") as File[];

    const subdir = `models/${id}`;
    const updates: any = {
      name,
      description,
      area,
      updated_at: new Date(),
    };

    if (designFile) {
      updates.design_file_path = await saveFile(designFile, subdir, "design.glb");
      updates.main_file_path = updates.design_file_path;
    }
    if (constructionFile) {
      updates.construction_file_path = await saveFile(constructionFile, subdir, "construction.glb");
    }
    if (thumbnailFile) {
       const newThumbnailPath = await saveFile(thumbnailFile, subdir);

  updates.thumbnail_path = newThumbnailPath;

  // удалить старый файл
  if (existingModel?.thumbnail_path) {
    try {
      const oldPath = path.join(
        process.cwd(),
        "public",
        existingModel.thumbnail_path
      );

      await fsPr.unlink(oldPath);
    } catch (e) {
      console.warn("Не удалось удалить старый thumbnail:", e);
    }
  }
    }

    // обновляем базовую модель
    const updatedModel = await prisma.model.update({
      where: { id },
      data: updates,
    });

    // удаляем выбранные фото
    if (deletedPhotos.length > 0) {
      await prisma.modelPhoto.deleteMany({
        where: { id: { in: deletedPhotos }, modelId: id },
      });
    }

    // добавляем новые фото
    for (const photo of newPhotos) {
      const photoPath = await saveFile(photo, subdir, `${nanoid()}${path.extname(photo.name)}`);
      await prisma.modelPhoto.create({
        data: { id: nanoid(), modelId: id, url: photoPath },
      });
    }

    // удаляем выбранные видео
    if (deletedVideos.length > 0) {
      await prisma.modelVideo.deleteMany({
        where: { id: { in: deletedVideos }, modelId: id },
      });
    }

    // добавляем новые видео
    for (const video of newVideos) {
      const videoPath = await saveFile(video, subdir, `${nanoid()}${path.extname(video.name)}`);
      await prisma.modelVideo.create({
        data: { id: nanoid(), modelId: id, url: videoPath },
      });
    }

    // вернём модель с актуальными фото и видео
    const finalModel = await prisma.model.findUnique({
      where: { id },
      include: { photos: true, videos: true },
    });

    return NextResponse.json({ success: true, model: finalModel });
  } catch (error) {
    console.error("Ошибка обновления модели:", error);
    return NextResponse.json({ error: "Ошибка при обновлении модели" }, { status: 500 });
  }
}

// ===== DELETE =====
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const model = await prisma.model.findUnique({ where: { id } });

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 });
    }

    // удаляем все файлы модели
    await deleteModelFiles(id); // сюда нужно добавить удаление видео файлов

    // удаляем все фото и видео из БД
    await prisma.modelPhoto.deleteMany({ where: { modelId: id } });
    await prisma.modelVideo.deleteMany({ where: { modelId: id } });

    await prisma.model.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: `Модель ${id} успешно удалена`,
    });
  } catch (error) {
    console.error("Ошибка удаления модели:", error);
    return NextResponse.json({ error: "Ошибка удаления модели" }, { status: 500 });
  }
}

