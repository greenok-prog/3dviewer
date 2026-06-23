import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const area = searchParams.get("area")
  const standType = searchParams.get("stand_type")

  try {
    const where: any = {}
    if (area) where.area = area
    if (standType) where.stand_type = standType

    const stands = await prisma.standTemplate.findMany({
      where,
      select: { stand_category: true },
      distinct: ["stand_category"],
      orderBy: { stand_category: "asc" },
    })

    const categories = stands.map((s) => s.stand_category)
    return NextResponse.json({ categories })
  } catch (error) {
    console.error("Error fetching categories:", error)
    return NextResponse.json({ error: "Error fetching categories" }, { status: 500 })
  }
}
