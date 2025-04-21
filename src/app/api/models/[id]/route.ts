import { type NextRequest, NextResponse } from "next/server"
import { getModelById, deleteModel } from "@/lib/db"
import { deleteModelFiles } from "@/lib/file-storage"

// Получение информации о модели по ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const modelId = params.id
    const model = getModelById(modelId)

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    // Преобразуем данные из БД в формат API
    const formattedModel = {
      id: model.id,
      name: model.name,
      description: model.description,
      url: model.main_file_path,
      thumbnailUrl: model.thumbnail_path || `/api/models/${model.id}/thumbnail`,
      createdAt: model.created_at,
      updatedAt: model.updated_at,
      isPublic: Boolean(model.is_public),
      variants: {
        construction: model.construction_file_path,
        design: model.design_file_path,
      },
    }

    return NextResponse.json({ model: formattedModel })
  } catch (error) {
    console.error("Ошибка получения информации о модели:", error)
    return NextResponse.json({ error: "Ошибка получения информации о модели" }, { status: 500 })
  }
}

// Удаление модели
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const modelId = params.id
    const model = getModelById(modelId)

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    // Удаляем файлы модели
    deleteModelFiles(modelId)

    // Удаляем запись из базы данных
    deleteModel(modelId)

    return NextResponse.json({
      success: true,
      message: `Модель ${modelId} успешно удалена`,
    })
  } catch (error) {
    console.error("Ошибка удаления модели:", error)
    return NextResponse.json({ error: "Ошибка удаления модели" }, { status: 500 })
  }
}

