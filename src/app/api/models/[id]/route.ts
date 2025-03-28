import { NextResponse } from "next/server"
import { list, del } from "@vercel/blob"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const modelId = params.id

    // Получаем токен из переменных окружения
    const token = process.env.BLOB_READ_WRITE_TOKEN

    if (!token) {
      return NextResponse.json({ error: "Токен Blob не настроен" }, { status: 500 })
    }

    // Получаем список всех файлов из Blob Storage для данной модели
    const { blobs } = await list({ prefix: `models/${modelId}/`, token })

    if (blobs.length === 0) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    // Находим основной файл модели и варианты
    const mainFile = blobs.find(
      (blob) =>
        !blob.pathname.includes("/construction/") &&
        !blob.pathname.includes("/design/") &&
        !blob.pathname.includes("/thumbnail/"),
    )
    const constructionFile = blobs.find((blob) => blob.pathname.includes("/construction/"))
    const designFile = blobs.find((blob) => blob.pathname.includes("/design/"))
    const thumbnailFile = blobs.find((blob) => blob.pathname.includes("/thumbnail/"))

    if (!mainFile) {
      return NextResponse.json({ error: "Основной файл модели не найден" }, { status: 404 })
    }

    const model = {
      id: modelId,
      name: mainFile.pathname.split("/").pop() || "Неизвестная модель",
      description: "Загруженная 3D модель",
      url: mainFile.url,
      thumbnailUrl: thumbnailFile ? thumbnailFile.url : `/api/models/${modelId}/thumbnail`,
      createdAt: mainFile.uploadedAt,
      updatedAt: mainFile.uploadedAt,
      isPublic: true,
      variants: {
        construction: constructionFile ? constructionFile.url : undefined,
        design: designFile ? designFile.url : undefined,
      },
    }

    return NextResponse.json({ model })
  } catch (error) {
    console.error("Ошибка получения информации о модели:", error)
    return NextResponse.json({ error: "Ошибка получения информации о модели" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const modelId = params.id

    // Получаем токен из переменных окружения
    const token = process.env.BLOB_READ_WRITE_TOKEN

    if (!token) {
      return NextResponse.json({ error: "Токен Blob не настроен" }, { status: 500 })
    }

    // Получаем список всех файлов модели
    const { blobs } = await list({ prefix: `models/${modelId}/`, token })

    // Удаляем все файлы модели
    for (const blob of blobs) {
      await del(blob.url, { token })
    }

    return NextResponse.json({
      success: true,
      message: `Модель ${modelId} успешно удалена`,
    })
  } catch (error) {
    console.error("Ошибка удаления модели:", error)
    return NextResponse.json({ error: "Ошибка удаления модели" }, { status: 500 })
  }
}

