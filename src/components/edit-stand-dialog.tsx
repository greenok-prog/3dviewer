"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2, Upload, Pencil, X, Plus } from "lucide-react";

interface EditStandDialogProps {
  standId: string;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

type PhotoItem = {
  id?: string; // у существующих фото есть id
  url?: string; // у существующих фото есть url
  file?: File; // у новых фото есть file
  previewUrl: string;
  isNew: boolean;
};
type VideoItem = {
  id?: string;
  url?: string;
  file?: File;
  previewUrl: string;
  isNew: boolean;
};
type ExtraFileItem = {
  id?: string;
  title: string;
  url?: string;
  file?: File;
  isNew: boolean;
};

export default function EditStandDialog({
  standId,
  onSuccess,
  trigger,
}: EditStandDialogProps) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    area: "",
  });
  const [files, setFiles] = useState<{
    construction?: File;
    design?: File;
    thumbnail?: File;
  }>({});
  const [isUploading, setIsUploading] = useState(false);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [deletedVideos, setDeletedVideos] = useState<string[]>([]);
  const videosFileRef = useRef<HTMLInputElement>(null);
  const [deletedPhotos, setDeletedPhotos] = useState<string[]>([]);
  const [deletedExtraFiles, setDeletedExtraFiles] = useState<string[]>([]);
  const [preview, setPreview] = useState<{
    thumbnail?: string;
    construction?: string;
    design?: string;
  }>({
    thumbnail: undefined,
    construction: undefined,
    design: undefined,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const designFileRef = useRef<HTMLInputElement>(null);
  const constructionFileRef = useRef<HTMLInputElement>(null);
  const thumbnailFileRef = useRef<HTMLInputElement>(null);
  const [extraFiles, setExtraFiles] = useState<ExtraFileItem[]>([]);
  const photosFileRef = useRef<HTMLInputElement>(null);
  const handleAddVideos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newItems: VideoItem[] = Array.from(e.target.files).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      isNew: true,
    }));
    setVideos((prev) => [...prev, ...newItems]);
  };

  const handleRemoveVideo = (video: VideoItem) => {
    if (!video.isNew && video.id) {
      setDeletedVideos((prev) => [...prev, video.id!]);
    }
    setVideos((prev) => prev.filter((v) => v !== video));
  };

  // Загружаем данные стенда при открытии
  useEffect(() => {
    if (open) {
      setIsLoading(true);
      fetch(`/api/models/${standId}`)
        .then((res) => res.json())
        .then((model) => {
          const data = model.model;
          setFormData({
            name: data.name || "",
            description: data.description || "",
            area: data.area || "",
          });

          setPreview({
            thumbnail: data.thumbnail || undefined,
            construction: data.variants?.construction || undefined,
            design: data.variants?.design || undefined,
          });

          // заполняем список фото
          setPhotos(
            data.photos?.map((p: any) => ({
              id: p.id,
              url: p.url,
              previewUrl: p.url,
              isNew: false,
            })) || []
          );
          const existingExtraFiles =
            data.files || data.extraFiles || data.fiels || [];
          setExtraFiles(
            existingExtraFiles.map((f: any) => ({
              id: f.id,
              title: f.title || "",
              url: f.url,
              isNew: false, // Обязательно false для старых файлов
            }))
          );
          setVideos(
            data.videos?.map((v: any) => ({
              id: v.id,
              url: v.url,
              previewUrl: v.url,
              isNew: false,
            })) || []
          );
        })
        .catch(() => setError("Ошибка загрузки данных модели"))
        .finally(() => setIsLoading(false));
    }
  }, [open, standId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };
  const addExtraFile = () => {
    setExtraFiles((prev) => [...prev, { title: "", isNew: true }]);
  };

  const updateExtraFile = (
    index: number,
    field: "title" | "file",
    value: string | File
  ) => {
    setExtraFiles((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeExtraFile = (index: number) => {
    const item = extraFiles[index];
    // Если файл не новый и у него есть ID, запоминаем его для удаления на сервере
    if (!item.isNew && item.id) {
      setDeletedExtraFiles((prev) => [...prev, item.id!]);
    }
    setExtraFiles((prev) => prev.filter((_, i) => i !== index));
  };
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "construction" | "design" | "thumbnail"
  ) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    setFiles((prev) => ({ ...prev, [type]: file }));
    if (type === "thumbnail") {
      setPreview((prev) => ({ ...prev, thumbnail: URL.createObjectURL(file) }));
    }
  };

  const handleAddPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newItems: PhotoItem[] = Array.from(e.target.files).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      isNew: true,
    }));
    setPhotos((prev) => [...prev, ...newItems]);
  };

  const handleRemovePhoto = (photo: PhotoItem) => {
    if (!photo.isNew && photo.id) {
      setDeletedPhotos((prev) => [...prev, photo.id!]);
    }
    setPhotos((prev) => prev.filter((p) => p !== photo));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("name", formData.name);
      form.append("description", formData.description || "");
      form.append("area", formData.area || "");

      if (files.design) form.append("design", files.design);
      if (files.construction) form.append("construction", files.construction);
      if (files.thumbnail) form.append("thumbnail", files.thumbnail);
      const extraFilesMetadata: {
        title: string;
        index: number;
        id?: string;
      }[] = [];

      extraFiles.forEach((item, index) => {
        if (item.isNew && item.file) {
          // Отправляем файл и сохраняем связь через индекс
          form.append("extraFiles", item.file);
          extraFilesMetadata.push({ title: item.title, index });
        } else if (!item.isNew) {
          // Для старых файлов отправляем только если изменился заголовок или просто чтобы знать, что они остались
          extraFilesMetadata.push({
            title: item.title,
            id: item.id,
            index: -1,
          });
        }
      });

      form.append("extraFilesMetadata", JSON.stringify(extraFilesMetadata));
      form.append("deletedExtraFiles", JSON.stringify(deletedExtraFiles));
      videos
        .filter((v) => v.isNew && v.file)
        .forEach((v) => form.append("videos", v.file!));
      // новые фото
      photos
        .filter((p) => p.isNew && p.file)
        .forEach((p) => form.append("photos", p.file!));

      // удалённые фото
      form.append("deletedPhotos", JSON.stringify(deletedPhotos));
      form.append("deletedVideos", JSON.stringify(deletedVideos));

      const res = await fetch(`/api/models/${standId}`, {
        method: "PUT",
        body: form,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Ошибка сохранения");

      setOpen(false);
      setDeletedExtraFiles([]);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Произошла ошибка");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="flex w-full md:w-auto">
          <Pencil className="h-4 w-4 mr-2" />
          Редактировать
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-black/90 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle>Редактирование стенда</DialogTitle>
          <DialogDescription className="text-gray-400">
            Измените данные и при необходимости замените файлы
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="text-gray-400 p-4">Загрузка...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div>
              <Label htmlFor="name">Название</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="bg-gray-900 border-gray-700"
                disabled={isSaving}
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Описание</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="bg-gray-900 border-gray-700 min-h-[80px]"
                disabled={isSaving}
              />
            </div>
            <div>
              <Label htmlFor="name">Площадь</Label>
              <Input
                id="area"
                name="area"
                value={formData.area}
                onChange={handleChange}
                className="bg-gray-900 border-gray-700"
                disabled={isSaving}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="construction-file">Файл конструкции</Label>
                <Input
                  ref={constructionFileRef}
                  type="file"
                  id="construction-file"
                  accept=".glb,.gltf"
                  className="bg-gray-900 border-gray-700"
                  onChange={(e) => handleFileChange(e, "construction")}
                  disabled={isSaving}
                />
              </div>
              <div className="space-y-2">
                <Label>Файл дизайна</Label>
                <Input
                  ref={designFileRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="bg-gray-900 border-gray-700"
                  onChange={(e) => handleFileChange(e, "design")}
                  disabled={isSaving}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between ">
                <Label>Дополнительные вкладки</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addExtraFile}
                  disabled={isUploading}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Добавить
                </Button>
              </div>

              {extraFiles.map((item, index) => (
                <div
                  key={index}
                  className="border border-gray-700 rounded p-3 space-y-2"
                >
                  <div className="flex gap-2">
                    <Input
                      placeholder="Название вкладки"
                      value={item.title}
                      onChange={(e) =>
                        updateExtraFile(index, "title", e.target.value)
                      }
                      className="bg-gray-900 border-gray-700"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeExtraFile(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Показываем информацию о текущем файле */}
                  {!item.isNew && item.url && (
                    <p className="text-xs text-blue-400 truncate">
                      Текущий файл: {item.url.split("/").pop()}
                    </p>
                  )}

                  <Input
                    type="file"
                    accept=".glb,.gltf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) updateExtraFile(index, "file", file);
                    }}
                    className="bg-gray-900 border-gray-700"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label>Основное изображение (thumbnail)</Label>

              <Input
                ref={thumbnailFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e, "thumbnail")}
                disabled={isSaving}
                className="bg-gray-900 border-gray-700"
              />
              {preview.thumbnail && (
                <div className="w-20 h-20 mb-2">
                  <img
                    src={preview.thumbnail}
                    alt="Превью"
                    className="w-full h-full object-cover rounded"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Фотографии</Label>

              <Input
                ref={photosFileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddPhotos}
                disabled={isSaving}
                className="bg-gray-900 border-gray-700"
              />
              {photos.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-2">
                  {photos.map((p, i) => (
                    <div key={i} className="relative">
                      <img
                        src={p.previewUrl}
                        className="w-20 h-20 object-cover rounded"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(p)}
                        className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Видео</Label>
              <Input
                ref={videosFileRef}
                type="file"
                accept="video/*"
                multiple
                onChange={handleAddVideos}
                disabled={isSaving}
                className="bg-gray-900 border-gray-700"
              />
              {videos.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-2">
                  {videos.map((v, i) => (
                    <div key={i} className="relative w-32 h-20">
                      <video
                        src={v.previewUrl}
                        className="w-full h-full object-cover rounded"
                        controls
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveVideo(v)}
                        className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <div className="text-red-400">{error}</div>}

            <DialogFooter>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Сохранение...
                  </div>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Сохранить
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
