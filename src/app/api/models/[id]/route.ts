import { deleteModelFiles, getModelFileUrl } from "@/lib/file-storage"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import path from "path"

export async function GET(request: NextRequest, { params } : { params: Promise<{ id: string }> }) {
  const { id } = await params
  const model = await prisma.model.findUnique({ where: { id } })

  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 })

    const response = {
      ...model,
      url: model.main_file_path,
      variants: {
        construction: model.construction_file_path,
        design: model.design_file_path,
      },
      thumbnail: model.thumbnail_path,
    }

  return NextResponse.json({ model: response })
}

export async function DELETE(request: NextRequest, { params } : { params: Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const model = await prisma.model.findUnique({
      where: { id },
    })

    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    await deleteModelFiles(id)

    await prisma.model.delete({
      where: { id },
    })

    return NextResponse.json({
      success: true,
      message: `Модель ${id} успешно удалена`,
    })
  } catch (error) {
    console.error("Ошибка удаления модели:", error)
    return NextResponse.json({ error: "Ошибка удаления модели" }, { status: 500 })
  }
}
