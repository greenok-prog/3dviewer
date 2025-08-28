import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const formData = await req.formData()
    const modelId = id

    const files = formData.getAll("photos") as File[]

    if (!files.length) {
      return NextResponse.json({ error: "Нет файлов для загрузки" }, { status: 400 })
    }

    // ⚠️ здесь предполагается, что ты сохраняешь файлы куда-то (например в /uploads или S3)
    // я пока просто сделаю url = file.name для примера

    const createdPhotos = await Promise.all(
      files.map((file, index) =>
        prisma.modelPhoto.create({
          data: {
            modelId,
            url: `/uploads/${file.name}`, // тут подставь реальный путь после сохранения
            order: index,
          },
        }),
      ),
    )

    return NextResponse.json({ success: true, photos: createdPhotos })
  } catch (err) {
    console.error("Ошибка добавления фото:", err)
    return NextResponse.json({ error: "Ошибка добавления фото" }, { status: 500 })
  }
}
