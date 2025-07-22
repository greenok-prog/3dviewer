"use client"

import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import dynamic from "next/dynamic"
const AdjustableModelViewer = dynamic(() => import('@/components/adjustable-model-viewer'), {
  ssr: false,
  loading: () => <div>Загрузка модели...</div>,
})

export default function AdjustablePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between bg-black">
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
            modelUrl="/exhibition-stand.glb"
            constructionUrl="/exhibition-stand.glb" // Замените на реальные URL
            designUrl="/exhibition-stand.glb" // Замените на реальные URL
          />
        </div>
      </Suspense>
    </main>
  )
}

