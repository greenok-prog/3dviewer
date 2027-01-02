import { Metadata } from "next"
import AreaSelector from "@/components/area-selector"
import BuildHeader from "@/components/build-header"

export const metadata: Metadata = {
  title: "Build Your Stand",
  description: "Choose the size for your exhibition stand",
}

export default function BuildPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto py-8 px-4">
        <BuildHeader />

        <AreaSelector />
      </div>
    </div>
  )
}
