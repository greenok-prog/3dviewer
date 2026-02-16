"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface StandGalleryProps {
  standId: string;
}

type GalleryItem = {
  type: "photo" | "video";
  url: string;
};

export default function StandGallery({ standId }: StandGalleryProps) {
  const [open, setOpen] = useState(false);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetch(`/api/models/${standId}`)
      .then((res) => res.json())
      .then((data) => {
        const m = data.model;
        const items: GalleryItem[] = [];

        if (m.thumbnail) items.push({ type: "photo", url: m.thumbnail });
        if (m.photos)
          items.push(
            ...m.photos.map((p: any) => ({ type: "photo", url: p.url }))
          );
        if (m.videos)
          items.push(
            ...m.videos.map((v: any) => ({ type: "video", url: v.url }))
          );

        setGalleryItems(items);
      });
  }, [standId]);

  const prev = () =>
    setCurrentIndex((i) => (i === 0 ? galleryItems.length - 1 : i - 1));
  const next = () =>
    setCurrentIndex((i) => (i === galleryItems.length - 1 ? 0 : i + 1));

  if (galleryItems.length === 0) return null; // нет контента — не показываем кнопку

  return (
    <>
      <Button
        className="bg-black/80 backdrop-blur-sm border-gray-700 hover:bg-gray-800 text-white border"
        onClick={() => setOpen(true)}
      >
        Media
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl bg-black/90 text-white">
          <DialogHeader>
            <DialogTitle>Stand media</DialogTitle>
          </DialogHeader>

          <div className="relative flex items-center justify-center">
            <Button
              className="absolute left-2 p-2 bg-black/50 rounded-full z-10"
              onClick={prev}
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>

            {galleryItems[currentIndex].type === "photo" ? (
              <img
                src={galleryItems[currentIndex].url}
                alt="Фото стенда"
                className="max-h-[70vh] object-contain rounded"
              />
            ) : (
              <video
                src={galleryItems[currentIndex].url}
                controls
                className="max-h-[70vh] object-contain rounded"
              />
            )}

            <button
              className="absolute right-2 p-2 bg-black/50 rounded-full z-10"
              onClick={next}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Превьюшки снизу */}
          {galleryItems.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto">
              {galleryItems.map((item, i) => (
                <div
                  key={i}
                  className={`w-20 h-20 rounded cursor-pointer border ${
                    i === currentIndex ? "border-white" : "border-transparent"
                  } overflow-hidden`}
                  onClick={() => setCurrentIndex(i)}
                >
                  {item.type === "photo" ? (
                    <img
                      src={item.url}
                      alt="preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <video
                      src={item.url}
                      className="w-full h-full object-cover"
                      muted
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
