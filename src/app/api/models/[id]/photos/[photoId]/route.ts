import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string; photoId: string }> }) {
 
  try {
    const { photoId, id } = await params
    await prisma.modelPhoto.delete({
      where: { id: (await params).photoId },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("Ошибка удаления фото:", err)
    return NextResponse.json({ error: "Ошибка удаления фото" }, { status: 500 })
  }
}