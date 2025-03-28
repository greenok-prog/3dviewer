import { NextResponse } from "next/server"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const modelId = params.id

    // Вместо генерации изображения просто возвращаем URL заглушки
    return NextResponse.json({
      thumbnailUrl: `/placeholder.svg?height=300&width=300&text=3D+Model+${modelId.substring(0, 6)}`,
    })
  } catch (error) {
    console.error("Ошибка генерации миниатюры:", error)
    return NextResponse.json({ error: "Ошибка генерации миниатюры" }, { status: 500 })
  }
}

