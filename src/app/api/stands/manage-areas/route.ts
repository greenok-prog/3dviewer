import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import { sortAreas } from "@/lib/area-order"

export async function GET() {
  try {
    const areas = await prisma.standArea.findMany({
      orderBy: { sqm: "asc" },
    })
    return NextResponse.json({ areas: sortAreas(areas) })
  } catch (error) {
    console.error("Error fetching areas:", error)
    return NextResponse.json({ error: "Error fetching areas" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { size: rawSize, sqm } = await request.json()
    if (!rawSize || !sqm) {
      return NextResponse.json({ error: "size and sqm are required" }, { status: 400 })
    }

    const size = rawSize.replace(/[хХ]/g, "x")

    const area = await prisma.standArea.create({
      data: { size, sqm: Number(sqm) },
    })
    return NextResponse.json({ success: true, area })
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "This area size already exists" }, { status: 409 })
    }
    console.error("Error creating area:", error)
    return NextResponse.json({ error: "Error creating area" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json()
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 })
    }
    await prisma.standArea.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting area:", error)
    return NextResponse.json({ error: "Error deleting area" }, { status: 500 })
  }
}
