import { type NextRequest, NextResponse } from "next/server"
import { nanoid } from "nanoid"
import fs from "fs"
import path from "path"
import { writeFile } from "fs/promises"
import { prisma } from "@/lib/prisma"

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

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

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const name = formData.get("name") as string
    const description = formData.get("description") as string

    const designFile = formData.get("design") as File | null
    const constructionFile = formData.get("construction") as File | null
    const thumbnailFile = formData.get("thumbnail") as File | null
    const photos = formData.getAll("photos") as File[]  // 👈 тут

    if (!designFile) {
      return NextResponse.json({ error: "Файл дизайна обязателен" }, { status: 400 })
    }

    const modelId = nanoid()
    const subdir = `models/${modelId}`

    const designPath = await saveFile(designFile, subdir, "design.glb")
    const constructionPath = constructionFile
      ? await saveFile(constructionFile, subdir, "construction.glb")
      : null
    const thumbnailPath = thumbnailFile
      ? await saveFile(thumbnailFile, subdir, "thumbnail.jpg")
      : null

    // сохраняем модель
    await prisma.model.create({
      data: {
        id: modelId,
        name,
        description,
        design_file_path: designPath,
        construction_file_path: constructionPath,
        thumbnail_path: thumbnailPath,
        main_file_path: designPath,
        is_public: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    })

    // сохраняем фото в отдельной таблице
    if (photos.length > 0) {
      const photoUrls: string[] = []
      for (const photo of photos) {
        if (photo instanceof File) {
          const photoPath = await saveFile(photo, path.join(subdir, "photos"))
          photoUrls.push(photoPath)
        }
      }

      if (photoUrls.length > 0) {
        await prisma.modelPhoto.createMany({
          data: photoUrls.map((url) => ({
            modelId,
            url,
          })),
        })
      }
    }

    return NextResponse.json({ success: true, modelId })
  } catch (error) {
    console.error("Ошибка загрузки модели:", error)
    return NextResponse.json({ error: "Ошибка при загрузке модели" }, { status: 500 })
  }
}
