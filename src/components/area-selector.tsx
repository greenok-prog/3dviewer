"use client"

import Link from "next/link"

const STANDARD_AREAS = [
  { size: "2x2", sqm: 4 },
  { size: "3x2", sqm: 6 },
  { size: "3x3", sqm: 9 },
  { size: "4x3", sqm: 12 },
  { size: "5x3", sqm: 15 },
  { size: "6x3", sqm: 18 },
  { size: "6x6", sqm: 36 },
]

export default function AreaSelector() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
      {STANDARD_AREAS.map(({ size, sqm }) => (
        <Link
          key={size}
          href={`/build/${size}`}
          className="group relative flex flex-col items-center justify-center p-8 bg-white/5 border border-gray-800 rounded-xl hover:border-white/30 hover:bg-white/10 transition-all duration-200"
        >
          <span className="text-4xl font-bold mb-2 group-hover:scale-110 transition-transform">
            {size}
          </span>
          <span className="text-gray-400 text-sm">{sqm} m²</span>
        </Link>
      ))}
    </div>
  )
}
