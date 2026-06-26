import { Metadata } from "next"
import AreaSelector from "@/components/area-selector"

export const metadata: Metadata = {
  title: "Build Your Stand",
  description: "Choose the size for your exhibition stand",
}

export default function BuildPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto py-8 px-4">
        <div className="flex justify-between items-center mb-12">
          <h1 className="text-3xl font-bold">Build Your Stand</h1>
          <a
            href="/models"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-gray-700 rounded-lg transition-colors"
          >
            All models
          </a>
        </div>

        <div className="text-center mb-12">
          <h2 className="text-xl text-gray-400">Select Your Stand Size, Position, Furniture & Equipment</h2>
        </div>

        <AreaSelector />
      </div>
    </div>
  )
}
