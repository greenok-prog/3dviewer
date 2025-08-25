import { deleteModelFiles, getModelFileUrl, saveModelFile } from "@/lib/file-storage"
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
export async function PUT(request: NextRequest, { params }: { params:  Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const formData = await request.formData()

    const name = formData.get("name") as string | null
    const description = formData.get("description") as string | null
    const isPublic = formData.get("isPublic") === "true"

    // файлы
    const mainFile = formData.get("main") as File | null
    const designFile = formData.get("design") as File | null
    const constructionFile = formData.get("construction") as File | null
    const thumbnailFile = formData.get("thumbnail") as File | null

    // модель из БД
    const model = await prisma.model.findUnique({ where: { id } })
    if (!model) {
      return NextResponse.json({ error: "Модель не найдена" }, { status: 404 })
    }

    // сохраняем новые файлы, если переданы
    let mainPath = model.main_file_path
    if (mainFile && mainFile.size > 0) {
      mainPath = await saveModelFile(id, mainFile, "main.glb")
    }

    let designPath = model.design_file_path
    if (designFile && designFile.size > 0) {
      designPath = await saveModelFile(id, designFile, "design.glb")
    }

    let constructionPath = model.construction_file_path
    if (constructionFile && constructionFile.size > 0) {
      constructionPath = await saveModelFile(id, constructionFile, "construction.glb")
    }

    let thumbnailPath = model.thumbnail_path
    if (thumbnailFile && thumbnailFile.size > 0) {
      thumbnailPath = await saveModelFile(id, thumbnailFile, "thumbnail.png")
    }

    // обновляем запись
    const updated = await prisma.model.update({
      where: { id },
      data: {
        name: name ?? model.name,
        description: description ?? model.description,
        is_public: isPublic,
        main_file_path: mainPath,
        design_file_path: designPath,
        construction_file_path: constructionPath,
        thumbnail_path: thumbnailPath,
      },
    })

    return NextResponse.json({
      success: true,
      model: {
        ...updated,
        url: updated.main_file_path,
        variants: {
          construction: updated.construction_file_path,
          design: updated.design_file_path,
        },
        thumbnail: updated.thumbnail_path,
      },
    })
  } catch (error) {
    console.error("Ошибка обновления модели:", error)
    return NextResponse.json({ error: "Ошибка обновления модели" }, { status: 500 })
  }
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
