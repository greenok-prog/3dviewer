import AdjustableModelViewer from "@/components/adjustable-model-viewer"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between bg-black">
      <Button className="absolute l-0 t-0">Все модели</Button>
      <Suspense
        fallback={
          <div className="w-full h-screen flex items-center justify-center bg-black">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="text-lg font-medium text-white">Загрузка приложения...</p>
            </div>
          </div>
        }
      >
        <div className="w-full h-screen">
          <AdjustableModelViewer
            modelUrl="/design.glb"
            constructionUrl="/construct.glb" // Замените на реальные URL
            designUrl="/design.glb" // Замените на реальные URL
          />
        </div>
      </Suspense>
    </main>
  )
}

