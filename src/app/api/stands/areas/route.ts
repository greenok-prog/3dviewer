import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const stands = await prisma.standTemplate.findMany({
      select: { area: true },
      distinct: ["area"],
      orderBy: { area: "asc" },
    })

    const areas = stands.map((s) => s.area)
    return NextResponse.json({ areas })
  } catch (error) {
    console.error("Error fetching areas:", error)
    return NextResponse.json({ error: "Error fetching areas" }, { status: 500 })
  }
}
