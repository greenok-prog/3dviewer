"use client";

import type React from "react";

import { useState, useRef } from "react";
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
import { Loader2, Upload, X, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { DialogOverlay } from "@radix-ui/react-dialog";

interface AddStandDialogProps {
  onSuccess?: () => void;
}

export default function AddStandDialog({ onSuccess }: AddStandDialogProps) {
  const router = useRouter();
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
    photos?: File[];
    videos?: File[]; // 👈 новое поле
  }>({ photos: [] });

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const constructionFileInputRef = useRef<HTMLInputElement>(null);
  const designFileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailFileInputRef = useRef<HTMLInputElement>(null);
  const [extraFiles, setExtraFiles] = useState<
    { file?: File; title: string }[]
  >([]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  const handlePhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      const imageFiles = selectedFiles.filter((file) =>
        file.type.startsWith("image/")
      );

      if (imageFiles?.length === 0) {
        setError("Можно загружать только изображения");
        return;
      }

      setFiles((prev) => ({
        ...prev,
        photos: [...prev.photos, ...imageFiles],
      }));
      setError(null);
    }
  };
  const addExtraFile = () => {
    setExtraFiles((prev) => [...prev, { title: "", file: undefined }]);
  };

  const updateExtraFile = (
    index: number,
    field: "title" | "file",
    value: string | File
  ) => {
    setExtraFiles((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  };

  const removeExtraFile = (index: number) => {
    setExtraFiles((prev) => prev.filter((_, i) => i !== index));
  };
  const removePhoto = (index: number) => {
    setFiles((prev) => {
      const newPhotos = [...prev.photos];
      newPhotos.splice(index, 1);
      return { ...prev, photos: newPhotos };
    });
  };
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fileType: "construction" | "design" | "thumbnail"
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      // Проверяем тип файла
      if (fileType === "thumbnail") {
        if (!file.type.startsWith("image/")) {
          setError("Миниатюра должна быть изображением");
          return;
        }
      } else {
        // Проверяем расширение файла для 3D моделей
        const validExtensions = [".glb", ".gltf"];
        const fileExtension = file.name
          .substring(file.name.lastIndexOf("."))
          .toLowerCase();

        if (!validExtensions.includes(fileExtension)) {
          setError(`Файл должен быть в формате GLB или GLTF`);
          return;
        }
      }

      setFiles((prev) => ({ ...prev, [fileType]: file }));
      setError(null);

      // Если это первый файл и название не задано, предлагаем использовать имя файла
      if (
        !formData.name &&
        (fileType === "design" || fileType === "construction")
      ) {
        const fileName = file.name.substring(0, file.name.lastIndexOf("."));
        setFormData((prev) => ({ ...prev, name: fileName }));
      }
    }
  };
  const handleVideosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      const videoFiles = selectedFiles.filter((file) =>
        file.type.startsWith("video/")
      );

      if (videoFiles.length === 0) {
        setError("Можно загружать только видеофайлы");
        return;
      }

      setFiles((prev) => ({
        ...prev,
        videos: [...(prev.videos || []), ...videoFiles],
      }));

      setError(null);
    }
  };

  const removeVideo = (index: number) => {
    setFiles((prev) => {
      const newVideos = [...(prev.videos || [])];
      newVideos.splice(index, 1);
      return { ...prev, videos: newVideos };
    });
  };

  const removeFile = (fileType: "construction" | "design" | "thumbnail") => {
    setFiles((prev) => {
      const newFiles = { ...prev };
      delete newFiles[fileType];
      return newFiles;
    });

    // Сбрасываем значение input
    if (fileType === "construction" && constructionFileInputRef.current) {
      constructionFileInputRef.current.value = "";
    } else if (fileType === "design" && designFileInputRef.current) {
      designFileInputRef.current.value = "";
    } else if (fileType === "thumbnail" && thumbnailFileInputRef.current) {
      thumbnailFileInputRef.current.value = "";
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      area: "",
    });
    setFiles({});
    setError(null);

    if (constructionFileInputRef.current)
      constructionFileInputRef.current.value = "";
    if (designFileInputRef.current) designFileInputRef.current.value = "";
    if (thumbnailFileInputRef.current) thumbnailFileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!files.design) {
      setError("Необходимо загрузить файл дизайна стенда");
      return;
    }

    if (!formData.name) {
      setError("Необходимо указать название стенда");
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("name", formData.name);
      form.append("description", formData.description || "");
      form.append("design", files.design);
      form.append("area", formData.area || "");

      if (files.construction) {
        form.append("construction", files.construction);
      }
      if (files.thumbnail) {
        form.append("thumbnail", files.thumbnail);
      }
      if (files?.photos?.length > 0) {
        files.photos.forEach((photo) => {
          form.append("photos", photo);
        });
      }
      if (files?.videos?.length > 0) {
        files.videos.forEach((video) => {
          form.append("videos", video);
        });
      }
      extraFiles.forEach((item, index) => {
        if (!item.file) return;

        form.append(`files[${index}][file]`, item.file);
        form.append(
          `files[${index}][title]`,
          item.title || `File ${index + 1}`
        );
      });

      const response = await fetch("/api/models/save", {
        method: "POST",
        body: form,
      });

      const result = await response.json();

      if (!response.ok)
        throw new Error(result.error || "Ошибка при загрузке модели");

      setOpen(false);
      resetForm();

      if (onSuccess) onSuccess();
      else router.push("/models");
    } catch (err) {
      console.error("Ошибка загрузки:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Произошла ошибка при загрузке модели"
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Вспомогательная функция
  async function convertFileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Добавить стенд
        </Button>
      </DialogTrigger>
      <DialogOverlay>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-black/90 border-gray-700 text-white">
          <DialogHeader>
            <DialogTitle>Добавление нового стенда</DialogTitle>
            <DialogDescription className="text-gray-400">
              Загрузите модель вашего выставочного стенда
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Название стенда</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Введите название стенда"
                  className="bg-gray-900 border-gray-700"
                  disabled={isUploading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Введите описание стенда"
                  className="bg-gray-900 border-gray-700 min-h-[80px]"
                  disabled={isUploading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Площадь</Label>
                <Input
                  id="area"
                  name="area"
                  value={formData.area}
                  onChange={handleInputChange}
                  placeholder="Введите площадь стенда"
                  className="bg-gray-900 border-gray-700"
                  disabled={isUploading}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="construction-file">
                    Файл конструкции (опционально)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      ref={constructionFileInputRef}
                      id="construction-file"
                      type="file"
                      accept=".glb,.gltf"
                      onChange={(e) => handleFileChange(e, "construction")}
                      className="bg-gray-900 border-gray-700"
                      disabled={isUploading}
                    />
                    {files.construction && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeFile("construction")}
                        className="border-gray-700 hover:bg-gray-800"
                        disabled={isUploading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {files.construction && (
                    <p className="text-xs text-gray-400">
                      {files.construction.name} (
                      {(files.construction.size / 1024 / 1024).toFixed(2)} МБ)
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="design-file">
                    Файл дизайна (обязательно)
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      ref={designFileInputRef}
                      id="design-file"
                      type="file"
                      accept=".glb,.gltf"
                      onChange={(e) => handleFileChange(e, "design")}
                      className="bg-gray-900 border-gray-700"
                      disabled={isUploading}
                      required
                    />
                    {files.design && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeFile("design")}
                        className="border-gray-700 hover:bg-gray-800"
                        disabled={isUploading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {files.design && (
                    <p className="text-xs text-gray-400">
                      {files.design.name} (
                      {(files.design.size / 1024 / 1024).toFixed(2)} МБ)
                    </p>
                  )}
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
                    <div className="flex gap-2 space-y-1">
                      <Input
                        placeholder="Название вкладки (например Lighting)"
                        value={item.title}
                        onChange={(e) =>
                          updateExtraFile(index, "title", e.target.value)
                        }
                        className="bg-gray-900 border-gray-700"
                        disabled={isUploading}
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

                    <Input
                      type="file"
                      accept=".glb,.gltf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        const ext = file.name
                          .substring(file.name.lastIndexOf("."))
                          .toLowerCase();

                        if (![".glb", ".gltf"].includes(ext)) {
                          setError("Доп. файлы должны быть GLB/GLTF");
                          return;
                        }

                        updateExtraFile(index, "file", file);
                        setError(null);
                      }}
                      className="bg-gray-900 border-gray-700"
                      disabled={isUploading}
                    />

                    {item.file && (
                      <p className="text-xs text-gray-400">
                        {item.file.name} (
                        {(item.file.size / 1024 / 1024).toFixed(2)} МБ)
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label htmlFor="thumbnail">
                  Изображение стенда (опционально)
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    ref={thumbnailFileInputRef}
                    id="thumbnail"
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, "thumbnail")}
                    className="bg-gray-900 border-gray-700"
                    disabled={isUploading}
                  />
                  {files.thumbnail && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeFile("thumbnail")}
                      className="border-gray-700 hover:bg-gray-800"
                      disabled={isUploading}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {files.thumbnail && (
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-gray-400">
                      {files.thumbnail.name} (
                      {(files.thumbnail.size / 1024 / 1024).toFixed(2)} МБ)
                    </p>
                    {files.thumbnail.type.startsWith("image/") && (
                      <div className="w-10 h-10 bg-gray-800 rounded overflow-hidden">
                        <img
                          src={
                            URL.createObjectURL(files.thumbnail) ||
                            "/placeholder.svg"
                          }
                          alt="Миниатюра"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="photos">Дополнительные фото</Label>
                  <Input
                    id="photos"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotosChange}
                    className="bg-gray-900 border-gray-700"
                    disabled={isUploading}
                  />

                  {files?.photos?.length > 0 && (
                    <div className=" mt-2">
                      {files.photos && files?.photos?.length > 0 && (
                        <div className="grid overflow-y-auto  grid-cols-3 gap-2 mt-2">
                          {files.photos.map((file, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`Фото ${index + 1}`}
                                className="w-full h-24 object-cover rounded"
                              />
                              <button
                                type="button"
                                onClick={() => removePhoto(index)}
                                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="videos">Видео (mp4, webm, mov)</Label>
                  <Input
                    id="videos"
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    multiple
                    onChange={handleVideosChange}
                    className="bg-gray-900 border-gray-700"
                    disabled={isUploading}
                  />

                  {files?.videos?.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      {files.videos.map((file, index) => (
                        <div key={index} className="relative group">
                          <video
                            src={URL.createObjectURL(file)}
                            className="w-full h-24 object-cover rounded"
                            controls
                          />
                          <button
                            type="button"
                            onClick={() => removeVideo(index)}
                            className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isUploading}
              >
                Отмена
              </Button>
              <Button
                type="submit"
                disabled={isUploading || !files.design || !formData.name}
                className="min-w-[120px]"
              >
                {isUploading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Загрузка...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    <span>Загрузить</span>
                  </div>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </DialogOverlay>
    </Dialog>
  );
}
