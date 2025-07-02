import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest,
  { params } : { params: Promise<{ id: string }> }) {
  try {
    const {id} = await params

    // Возвращаем URL заглушки с динамически подставляемым текстом
    return NextResponse.json({
      thumbnailUrl: `/placeholder.svg?height=300&width=300&text=3D+Model+${id.substring(0, 6)}`,
    })
  } catch (error) {
    console.error("Ошибка генерации миниатюры:", error)
    return NextResponse.json({ error: "Ошибка генерации миниатюры" }, { status: 500 })
  }
}
