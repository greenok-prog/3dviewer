"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface StandGalleryProps {
  standId: string,
}

export default function StandGallery({ standId }: StandGalleryProps) {
  const [open, setOpen] = useState(false)
  const [photos, setPhotos] = useState<string[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    fetch(`/api/models/${standId}`)
      .then((res) => res.json())
      .then((data) => {
        const m = data.model
        const gallery = []
        if (m.thumbnail) gallery.push(m.thumbnail)
        if (m.photos) gallery.push(...m.photos.map((p: any) => p.url))
        setPhotos(gallery)
      })
  }, [standId])

  const prev = () => setCurrentIndex((i) => (i === 0 ? photos.length - 1 : i - 1))
  const next = () => setCurrentIndex((i) => (i === photos.length - 1 ? 0 : i + 1))

  return (
    <>
      <Button onClick={() => setOpen(true)}>Открыть галерею</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl bg-black/90 text-white">
          <DialogHeader>
            <DialogTitle>Галерея стенда</DialogTitle>
          </DialogHeader>

          {photos.length > 0 ? (
            <div className="relative flex items-center justify-center">
              <button
                className="absolute left-2 p-2 bg-black/50 rounded-full"
                onClick={prev}
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <img
                src={photos[currentIndex]}
                alt="Фото стенда"
                className="max-h-[70vh] object-contain rounded"
              />

              <button
                className="absolute right-2 p-2 bg-black/50 rounded-full"
                onClick={next}
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          ) : (
            <p className="text-center text-gray-400">Нет фотографий</p>
          )}

          {/* Превьюшки снизу */}
          {photos.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto">
              {photos.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt="preview"
                  className={`w-20 h-20 object-cover rounded cursor-pointer border ${
                    i === currentIndex ? "border-white" : "border-transparent"
                  }`}
                  onClick={() => setCurrentIndex(i)}
                />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
