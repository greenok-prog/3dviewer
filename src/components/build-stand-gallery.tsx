"use client"

import { useEffect, useState } from "react"
import { useLang } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface BuildStandGalleryProps {
  area: string
  standType: string
}

type GalleryItem = {
  type: "photo" | "video"
  url: string
}

export default function BuildStandGallery({ area, standType }: BuildStandGalleryProps) {
  const { t, area: areaName } = useLang()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<GalleryItem[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (!standType) {
      setItems([])
      return
    }
    fetch(
      `/api/stands/media?area=${encodeURIComponent(area)}&stand_type=${encodeURIComponent(standType)}`
    )
      .then((r) => r.json())
      .then((data) => {
        const media = (data.media || []).map((m: any) => ({
          type: m.media_type as "photo" | "video",
          url: m.url,
        }))
        setItems(media)
        setCurrentIndex(0)
      })
      .catch(console.error)
  }, [area, standType])

  const prev = () => setCurrentIndex((i) => (i === 0 ? items.length - 1 : i - 1))
  const next = () => setCurrentIndex((i) => (i === items.length - 1 ? 0 : i + 1))

  if (items.length === 0) return null

  return (
    <>
      <Button
        className="bg-black/80 backdrop-blur-sm border-gray-700 hover:bg-gray-800 text-white border text-xs md:text-sm"
        onClick={() => setOpen(true)}
      >
        Media
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl bg-black/90 text-white">
          <DialogHeader>
            <DialogTitle>{t(standType)} · {areaName(area)}</DialogTitle>
          </DialogHeader>

          <div className="relative flex items-center justify-center">
            <Button
              className="absolute left-2 p-2 bg-black/50 rounded-full z-10"
              onClick={prev}
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>

            {items[currentIndex]?.type === "photo" ? (
              <img
                src={items[currentIndex].url}
                alt="Stand media"
                className="max-h-[70vh] object-contain rounded"
              />
            ) : (
              <video
                src={items[currentIndex]?.url}
                controls
                className="max-h-[70vh] object-contain rounded"
              />
            )}

            <Button
              className="absolute right-2 p-2 bg-black/50 rounded-full z-10"
              onClick={next}
            >
              <ChevronRight className="w-6 h-6" />
            </Button>
          </div>

          {items.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto">
              {items.map((item, i) => (
                <div
                  key={i}
                  className={`w-20 h-20 rounded cursor-pointer border ${
                    i === currentIndex ? "border-white" : "border-transparent"
                  } overflow-hidden flex-shrink-0`}
                  onClick={() => setCurrentIndex(i)}
                >
                  {item.type === "photo" ? (
                    <img src={item.url} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <video src={item.url} className="w-full h-full object-cover" muted />
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
