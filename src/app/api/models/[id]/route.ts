import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { deleteModelFiles } from "@/lib/file-storage"

export async function GET(request: NextRequest, context: { params: { id: string } }) {
  try {
    const modelId = context.params.id

    const model = await prisma.model.findUnique({
      where: { id: modelId },
    })

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    const formattedModel = {
      id: model.id,
      name: model.name,
      description: model.description,
      url: model.main_file_path,
      thumbnailUrl: model.thumbnail_path || `/api/models/${model.id}/thumbnail`,
      createdAt: model.created_at,
      updatedAt: model.updated_at,
      isPublic: model.is_public,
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

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const modelId = context.params.id

    const model = await prisma.model.findUnique({
      where: { id: modelId },
    })

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    // Удаление файлов с диска (если используется)
    await deleteModelFiles(modelId)

    // Удаление записи из базы
    await prisma.model.delete({
      where: { id: modelId },
    })

    return NextResponse.json({
      success: true,
      message: `Модель ${modelId} успешно удалена`,
    })
  } catch (error) {
    console.error("Ошибка удаления модели:", error)
    return NextResponse.json({ error: "Ошибка удаления модели" }, { status: 500 })
  }
}
