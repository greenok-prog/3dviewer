import { put } from "@vercel/blob"
import { NextResponse } from "next/server"
import { nanoid } from "nanoid"

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const constructionFile = formData.get("constructionFile") as File | null
    const designFile = formData.get("designFile") as File | null
    const thumbnail = formData.get("thumbnail") as File | null

    if (!file) {
      return NextResponse.json({ error: "Файл не найден" }, { status: 400 })
    }

    // Получаем токен из переменных окружения
    const token = process.env.BLOB_READ_WRITE_TOKEN

    if (!token) {
      return NextResponse.json({ error: "Токен Blob не настроен" }, { status: 500 })
    }

    // Генерируем уникальный ID для модели
    const modelId = nanoid()

    // Загружаем основной файл модели
    const mainFileBlob = await put(`models/${modelId}/${file.name}`, file, {
      access: "public",
      addRandomSuffix: false,
      token: token,
    })

    // Объект для хранения URL всех файлов
    const urls: {
      main: string
      construction?: string
      design?: string
      thumbnail?: string
    } = {
      main: mainFileBlob.url,
    }

    // Загружаем файл конструкции, если он есть
    if (constructionFile) {
      const constructionBlob = await put(`models/${modelId}/construction/${constructionFile.name}`, constructionFile, {
        access: "public",
        addRandomSuffix: false,
        token: token,
      })
      urls.construction = constructionBlob.url
    }

    // Загружаем файл дизайна, если он есть
    if (designFile) {
      const designBlob = await put(`models/${modelId}/design/${designFile.name}`, designFile, {
        access: "public",
        addRandomSuffix: false,
        token: token,
      })
      urls.design = designBlob.url
    }

    // Загружаем миниатюру, если она есть
    if (thumbnail) {
      const thumbnailBlob = await put(`models/${modelId}/thumbnail/${thumbnail.name}`, thumbnail, {
        access: "public",
        addRandomSuffix: false,
        token: token,
      })
      urls.thumbnail = thumbnailBlob.url
    } else {
      // Если миниатюра не предоставлена, используем заглушку
      urls.thumbnail = `/api/models/${modelId}/thumbnail`
    }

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

// Удаляем export const config, так как это не нужно в App Router

