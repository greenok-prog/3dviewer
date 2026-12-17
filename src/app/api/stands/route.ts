import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs"
import { nanoid } from "nanoid"
import { writeFile } from "fs/promises"
import { MAX_TABS_PER_AREA, cleanTabName } from "@/lib/stand-config"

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const area = searchParams.get("area")?.replace(/[хХ]/g, "x")
  const standType = searchParams.get("stand_type")
  const category = searchParams.get("category")

  try {
    const where: any = {}
    if (area) where.area = area
    if (standType) where.stand_type = standType
    if (category) where.stand_category = category

    const stands = await prisma.standTemplate.findMany({
      where,
      orderBy: { created_at: "desc" },
    })

    return NextResponse.json({ stands })
  } catch (error) {
    console.error("Error fetching stand templates:", error)
    return NextResponse.json({ error: "Error fetching stand templates" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const name = formData.get("name") as string
    const standType = cleanTabName((formData.get("stand_type") as string) || "")
    const standCategory = formData.get("stand_category") as string
    const area = (formData.get("area") as string)?.replace(/[хХ]/g, "x")
    const modelFile = formData.get("model") as File | null
    const thumbnailFile = formData.get("thumbnail") as File | null

    if (!name || !standType || !standCategory || !area || !modelFile) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Лимит вкладок на площадь: новую вкладку сверх лимита создать нельзя
    const existingTabs = await prisma.standTemplate.findMany({
      where: { area },
      select: { stand_type: true },
      distinct: ["stand_type"],
    })
    const isNewTab = !existingTabs.some((t) => t.stand_type === standType)
    if (isNewTab && existingTabs.length >= MAX_TABS_PER_AREA) {
      return NextResponse.json(
        { error: `Limit reached: at most ${MAX_TABS_PER_AREA} tabs per area` },
        { status: 400 }
      )
    }

    const id = nanoid()
    const subdir = `stands/${id}`

    const modelFilePath = await saveFile(modelFile, subdir, "model.glb")
    let thumbnailPath: string | undefined
    if (thumbnailFile) {
      thumbnailPath = await saveFile(thumbnailFile, subdir, `thumb${path.extname(thumbnailFile.name)}`)
    }

    const stand = await prisma.standTemplate.create({
      data: {
        id,
        name,
        stand_type: standType,
        stand_category: standCategory,
        area,
        model_file_path: modelFilePath,
        thumbnail_path: thumbnailPath,
      },
    })

    return NextResponse.json({ success: true, stand })
  } catch (error) {
    console.error("Error creating stand template:", error)
    return NextResponse.json({ error: "Error creating stand template" }, { status: 500 })
  }
}
