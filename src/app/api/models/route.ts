import { NextResponse } from "next/server"
import { list } from "@vercel/blob"
import { nanoid } from "nanoid"

// Временное хранилище моделей (в реальном приложении это будет база данных)
const models: any[] = []

// Проверим, что API-маршрут для получения списка моделей работает корректно
// и возвращает правильные данные

export async function GET(request: Request) {
  try {
    // В реальном приложении здесь будет запрос к базе данных
    // Для демонстрации используем временное хранилище

    // Получаем токен из переменных окружения
    const token = process.env.BLOB_READ_WRITE_TOKEN

    if (!token) {
      return NextResponse.json({ error: "Токен Blob не настроен" }, { status: 500 })
    }

    // Получаем список всех файлов из Blob Storage
    const { blobs } = await list({ token })

    // Группируем файлы по моделям
    const modelFiles = blobs.reduce((acc: any, blob: any) => {
      const pathParts = blob.pathname.split("/")
      if (pathParts.length >= 2 && pathParts[0] === "models") {
        const modelId = pathParts[1]
        if (!acc[modelId]) {
          acc[modelId] = []
        }
        acc[modelId].push(blob)
      }
      return acc
    }, {})

    // Формируем список моделей
    const modelsList = Object.keys(modelFiles).map((modelId) => {
      const files = modelFiles[modelId]
      const mainFile = files.find(
        (f: any) =>
          !f.pathname.includes("/construction/") &&
          !f.pathname.includes("/design/") &&
          !f.pathname.includes("/thumbnail/"),
      )
      const constructionFile = files.find((f: any) => f.pathname.includes("/construction/"))
      const designFile = files.find((f: any) => f.pathname.includes("/design/"))
      const thumbnailFile = files.find((f: any) => f.pathname.includes("/thumbnail/"))

      return {
        id: modelId,
        name: mainFile ? mainFile.pathname.split("/").pop() : "Неизвестная модель",
        description: "Загруженная 3D модель",
        url: mainFile ? mainFile.url : "",
        thumbnailUrl: thumbnailFile ? thumbnailFile.url : `/api/models/${modelId}/thumbnail`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isPublic: true,
        variants: {
          construction: constructionFile ? constructionFile.url : undefined,
          design: designFile ? designFile.url : undefined,
        },
      }
    })

    return NextResponse.json({ models: modelsList })
  } catch (error) {
    console.error("Ошибка получения списка моделей:", error)
    return NextResponse.json({ error: "Ошибка получения списка моделей" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const { name, description, isPublic, urls, modelId } = data

    if (!name || !urls || !urls.main) {
      return NextResponse.json({ error: "Недостаточно данных" }, { status: 400 })
    }

    const model = {
      id: modelId || nanoid(),
      name,
      description,
      url: urls.main,
      thumbnailUrl: urls.thumbnail || `/api/models/${modelId}/thumbnail`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPublic,
      variants: {
        construction: urls.construction,
        design: urls.design,
      },
    }

    // В реальном приложении здесь будет сохранение в базу данных
    models.push(model)

    return NextResponse.json({
      success: true,
      model,
    })
  } catch (error) {
    console.error("Ошибка сохранения модели:", error)
    return NextResponse.json({ error: "Ошибка сохранения модели" }, { status: 500 })
  }
}

