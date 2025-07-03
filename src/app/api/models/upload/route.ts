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

async function saveFile(file: File, subdir = "", filename?: string): Promise<string> {
  const targetDir = path.join(UPLOAD_DIR, subdir)
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  const fileExt = path.extname(file.name || ".bin")
  const safeName = filename ?? `${nanoid()}${fileExt}`
  const targetPath = path.join(targetDir, safeName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(targetPath, buffer)

  return `/viewer/uploads/${subdir ? subdir + "/" : ""}${safeName}`
}

export async function POST(request: NextRequest) {
  try {
    const modelId = nanoid()
    const formData = await request.formData()

    const getStringField = (key: string): string | null => {
      const val = formData.get(key)
      return typeof val === "string" ? val : null
    }

    const name = getStringField("name")
    const description = getStringField("description")


    const designFile = formData.get("design") as File | null
const constructionFile = formData.get("construction") as File | null
const thumbnailFile = formData.get("thumbnail") as File | null

if (!designFile) {
  return NextResponse.json({ error: "Файл дизайна не найден" }, { status: 400 })
}

const urls: {
  main: string
  construction?: string
  design?: string
  thumbnail?: string
} = {
  main: await saveFile(designFile, `models/${modelId}`, "main.glb"),
  design: await saveFile(designFile, `models/${modelId}`, "design.glb"),
}
    


    if (constructionFile) {
      urls.construction = await saveFile(constructionFile, `models/${modelId}`, "construction.glb")
    }

    if (designFile) {
      urls.design = await saveFile(designFile, `models/${modelId}`, "design.glb")
    }

    if (thumbnailFile) {
      urls.thumbnail = await saveFile(thumbnailFile, `models/${modelId}`, "thumbnail.jpg")
    }

    await prisma.model.create({
      data: {
        id: modelId,
        name: name ?? "Без названия",
        description: description,
        main_file_path: urls.main,
design_file_path: urls.design,
        construction_file_path: urls.construction ?? null,
       
        
        thumbnail_path: urls.thumbnail ?? null,
        is_public: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    })
    return NextResponse.json({
      success: true,
      modelId,
      urls,
    })
  } catch (error) {
    console.error("Ошибка загрузки файла:", error)
    return NextResponse.json({ error: "Ошибка загрузки файла" }, { status: 500 })
  }
}
