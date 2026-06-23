import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs"
import { nanoid } from "nanoid"
import { writeFile } from "fs/promises"
import { default as fsPr } from "fs/promises"

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")

async function saveFile(file: File, subdir: string, filename?: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name || ".bin")
  const safeName = filename ?? `${nanoid()}${ext}`
  const dirPath = path.join(UPLOAD_DIR, subdir)
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true })
  const filePath = path.join(dirPath, safeName)
  await writeFile(filePath, buffer)
  return `/uploads/${subdir}/${safeName}`
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const stand = await prisma.standTemplate.findUnique({ where: { id } })
    if (!stand) {
      return NextResponse.json({ error: "Stand template not found" }, { status: 404 })
    }
    return NextResponse.json({ stand })
  } catch (error) {
    console.error("Error fetching stand template:", error)
    return NextResponse.json({ error: "Error fetching stand template" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const existing = await prisma.standTemplate.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Stand template not found" }, { status: 404 })
    }

    const formData = await request.formData()
    const name = formData.get("name") as string
    const standType = formData.get("stand_type") as string
    const standCategory = formData.get("stand_category") as string
    const area = formData.get("area") as string
    const modelFile = formData.get("model") as File | null
    const thumbnailFile = formData.get("thumbnail") as File | null

    const subdir = `stands/${id}`
    const updates: any = {
      name,
      stand_type: standType,
      stand_category: standCategory,
      area,
      updated_at: new Date(),
    }

    if (modelFile) {
      updates.model_file_path = await saveFile(modelFile, subdir, "model.glb")
    }

    if (thumbnailFile) {
      const newThumbPath = await saveFile(thumbnailFile, subdir, `thumb${path.extname(thumbnailFile.name)}`)
      if (existing.thumbnail_path) {
        try {
          await fsPr.unlink(path.join(process.cwd(), "public", existing.thumbnail_path))
        } catch {}
      }
      updates.thumbnail_path = newThumbPath
    }

    const stand = await prisma.standTemplate.update({ where: { id }, data: updates })
    return NextResponse.json({ success: true, stand })
  } catch (error) {
    console.error("Error updating stand template:", error)
    return NextResponse.json({ error: "Error updating stand template" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const stand = await prisma.standTemplate.findUnique({ where: { id } })
    if (!stand) {
      return NextResponse.json({ error: "Stand template not found" }, { status: 404 })
    }

    const dirPath = path.join(process.cwd(), "public", "uploads", "stands", id)
    try {
      await fsPr.rm(dirPath, { recursive: true, force: true })
    } catch {}

    await prisma.standTemplate.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting stand template:", error)
    return NextResponse.json({ error: "Error deleting stand template" }, { status: 500 })
  }
}
