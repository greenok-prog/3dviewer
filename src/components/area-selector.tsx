"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { sortAreas } from "@/lib/area-order"
import { useLang } from "@/lib/i18n"

interface StandArea {
  id: string
  size: string
  sqm: number
}

export default function AreaSelector() {
  const { t, area } = useLang()
  const [areas, setAreas] = useState<StandArea[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch("/api/stands/manage-areas")
      .then((r) => r.json())
      .then((data) => setAreas(sortAreas(data.areas || [])))
      .catch(console.error)
      .finally(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  if (areas.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg mb-2">{t("No areas configured yet")}</p>
        <p className="text-sm">{t("Add areas in the admin panel")}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
      {areas.map(({ id, size, sqm }) => (
        <Link
          key={id}
          href={`/build/${size}`}
          className="group relative flex flex-col items-center justify-center px-3 py-8 sm:px-4 bg-white/5 border border-gray-800 rounded-xl hover:border-white/30 hover:bg-white/10 transition-all duration-200"
        >
          <span className="text-sm sm:text-base font-medium whitespace-nowrap text-gray-200 mb-2">
            {area(size)}
          </span>
          <span className="flex items-baseline gap-1 group-hover:scale-110 transition-transform">
            <span className="text-5xl font-bold leading-none">{sqm}</span>
            <span className="text-lg text-gray-400">m²</span>
          </span>
        </Link>
      ))}
    </div>
  )
}
