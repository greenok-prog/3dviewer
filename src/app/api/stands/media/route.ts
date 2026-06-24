import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs"
import { nanoid } from "nanoid"
import { writeFile } from "fs/promises"
import fsPr from "fs/promises"

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")

async function saveFile(file: File, subdir: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name || ".bin")
  const safeName = `${nanoid()}${ext}`
  const dirPath = path.join(UPLOAD_DIR, subdir)
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true })
  const filePath = path.join(dirPath, safeName)
  await writeFile(filePath, buffer)
  return `/uploads/${subdir}/${safeName}`
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const area = searchParams.get("area")
  const standType = searchParams.get("stand_type")

  if (!area || !standType) {
    return NextResponse.json({ error: "area and stand_type required" }, { status: 400 })
  }

  try {
    const media = await prisma.standMedia.findMany({
      where: { area, stand_type: standType },
      orderBy: { order: "asc" },
    })
    return NextResponse.json({ media })
  } catch (error) {
    console.error("Error fetching media:", error)
    return NextResponse.json({ error: "Error fetching media" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const area = formData.get("area") as string
    const standType = formData.get("stand_type") as string
    const file = formData.get("file") as File | null

    if (!area || !standType || !file) {
      return NextResponse.json({ error: "area, stand_type and file required" }, { status: 400 })
    }

    const isVideo = file.type.startsWith("video/")
    const mediaType = isVideo ? "video" : "photo"
    const subdir = `stands/media/${area}/${standType}`
    const url = await saveFile(file, subdir)

    const count = await prisma.standMedia.count({ where: { area, stand_type: standType } })

    const media = await prisma.standMedia.create({
      data: { area, stand_type: standType, url, media_type: mediaType, order: count },
    })

    return NextResponse.json({ success: true, media })
  } catch (error) {
    console.error("Error uploading media:", error)
    return NextResponse.json({ error: "Error uploading media" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json()
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 })
    }

    const media = await prisma.standMedia.findUnique({ where: { id } })
    if (media) {
      try {
        await fsPr.unlink(path.join(process.cwd(), "public", media.url))
      } catch {}
      await prisma.standMedia.delete({ where: { id } })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting media:", error)
    return NextResponse.json({ error: "Error deleting media" }, { status: 500 })
  }
}
