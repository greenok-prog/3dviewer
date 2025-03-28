import AdjustableModelViewer from "@/components/adjustable-model-viewer"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import FeaturedModels from "@/components/featured-models"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-black">
      <div className="absolute top-4 right-4 z-50">
        <Button asChild>
          <Link href="/models">Все модели</Link>
        </Button>
      </div>

      {/* Секция с 3D просмотрщиком */}
      <section className="w-full h-[60vh] relative">
        <Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center bg-black">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-lg font-medium text-white">Загрузка приложения...</p>
              </div>
            </div>
          }
        >
          <AdjustableModelViewer
            modelUrl="/design.glb"
            constructionUrl="/construct.glb"
            designUrl="/design.glb"
          />
        </Suspense>
      </section>

      {/* Секция с моделями */}
      <section className="container mx-auto py-12">
        <FeaturedModels />
      </section>
    </main>
  )
}

