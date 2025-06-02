import { type NextRequest, NextResponse } from "next/server"
import { nanoid } from "nanoid"
import fs from "fs"
import path from "path"
import { writeFile } from "fs/promises"
import { prisma } from "@/lib/prisma"

// Базовая директория для хранения файлов
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")

// Убедимся, что директория существует
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

// Функция для сохранения файла
async function saveFile(file: File, subdir = ""): Promise<string> {
  // Создаем поддиректорию, если она указана
  const targetDir = path.join(UPLOAD_DIR, subdir)
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  // Генерируем уникальное имя файла
  const fileExt = path.extname(file.name || ".bin")
  const fileName = `${nanoid()}${fileExt}`
  const targetPath = path.join(targetDir, fileName)

  // Сохраняем файл
  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)
  await writeFile(targetPath, buffer)

  // Возвращаем относительный путь к файлу (для URL)
  return `/uploads/${subdir ? subdir + "/" : ""}${fileName}`
}

export async function POST(request: NextRequest) {
  try {
    // Генерируем уникальный ID для модели
    const modelId = nanoid()

    // Получаем данные формы
    const formData = await request.formData()

    // Получаем файлы из формы
    const mainFile = formData.get("file") as File | null
    const constructionFile = formData.get("constructionFile") as File | null
    const designFile = formData.get("designFile") as File | null
    const thumbnailFile = formData.get("thumbnail") as File | null

    if (!mainFile) {
      return NextResponse.json({ error: "Файл не найден" }, { status: 400 })
    }

    // Объект для хранения URL всех файлов
    const urls: {
      main: string
      construction?: string
      design?: string
      thumbnail?: string
    } = {
      main: "",
    }

    // Сохраняем основной файл модели
    urls.main = await saveFile(mainFile, `models/${modelId}`)

    // Сохраняем файл конструкции, если он есть
    if (constructionFile) {
      urls.construction = await saveFile(constructionFile, `models/${modelId}/construction`)
    }

    // Сохраняем файл дизайна, если он есть
    if (designFile) {
      urls.design = await saveFile(designFile, `models/${modelId}/design`)
    }

    // Сохраняем миниатюру, если она есть
    if (thumbnailFile) {
      urls.thumbnail = await saveFile(thumbnailFile, `models/${modelId}/thumbnail`)
    }

    // Сохраняем модель в базе данных
    await prisma.model.create({
      data: {
        id: modelId,
        name: formData.get("name") as string,
        description: formData.get("description") as string,
        main_file_path: urls.main,
        construction_file_path: urls.construction || null,
        design_file_path: urls.design || null,
        thumbnail_path: urls.thumbnail || null,
        is_public: true,  // или можно установить по аналогии с передаваемыми данными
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
