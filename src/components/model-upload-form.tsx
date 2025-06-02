"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Loader2, Upload, X } from "lucide-react"
import { useRouter } from "next/navigation"
import type { ModelFormData } from "@/types/model"

export default function ModelUploadForm() {
  const router = useRouter()
  const [formData, setFormData] = useState<ModelFormData>({
    name: "",
    description: "",
    isPublic: true,
  })

  const [files, setFiles] = useState<{
    main?: File
    construction?: File
    design?: File
    thumbnail?: File
  }>({})

  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const mainFileInputRef = useRef<HTMLInputElement>(null)
  const constructionFileInputRef = useRef<HTMLInputElement>(null)
  const designFileInputRef = useRef<HTMLInputElement>(null)
  const thumbnailFileInputRef = useRef<HTMLInputElement>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSwitchChange = (checked: boolean) => {
    setFormData((prev) => ({ ...prev, isPublic: checked }))
  }

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fileType: "main" | "construction" | "design" | "thumbnail",
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]

      // Проверяем тип файла
      if (fileType === "thumbnail") {
        if (!file.type.startsWith("image/")) {
          setError("Миниатюра должна быть изображением")
          return
        }
      } else {
        // Проверяем расширение файла для 3D моделей
        const validExtensions = [".glb", ".gltf"]
        const fileExtension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase()

        if (!validExtensions.includes(fileExtension)) {
          setError(`Файл должен быть в формате GLB или GLTF`)
          return
        }
      }

      setFiles((prev) => ({ ...prev, [fileType]: file }))
      setError(null)

      // Если это основной файл, предлагаем использовать его имя как название модели
      if (fileType === "main" && !formData.name) {
        const fileName = file.name.substring(0, file.name.lastIndexOf("."))
        setFormData((prev) => ({ ...prev, name: fileName }))
      }
    }
  }

  const removeFile = (fileType: "main" | "construction" | "design" | "thumbnail") => {
    setFiles((prev) => {
      const newFiles = { ...prev }
      delete newFiles[fileType]
      return newFiles
    })

    // Сбрасываем значение input
    if (fileType === "main" && mainFileInputRef.current) {
      mainFileInputRef.current.value = ""
    } else if (fileType === "construction" && constructionFileInputRef.current) {
      constructionFileInputRef.current.value = ""
    } else if (fileType === "design" && designFileInputRef.current) {
      designFileInputRef.current.value = ""
    } else if (fileType === "thumbnail" && thumbnailFileInputRef.current) {
      thumbnailFileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
  
    if (!files.main) {
      setError("Необходимо загрузить основной файл модели")
      return
    }
  
    if (!formData.name) {
      setError("Необходимо указать название модели")
      return
    }
  
    setIsUploading(true)
    setError(null)
  
    try {
      const uploadFormData = new FormData()
      uploadFormData.append("file", files.main)
  
      if (files.construction) {
        uploadFormData.append("constructionFile", files.construction)
      }
  
      if (files.design) {
        uploadFormData.append("designFile", files.design)
      }
  
      if (files.thumbnail) {
        uploadFormData.append("thumbnail", files.thumbnail)
      }
  
      // Проверка успешности загрузки файлов
      const uploadResponse = await fetch("/api/models/upload", {
        method: "POST",
        body: uploadFormData,
      })
  
      if (!uploadResponse.ok) {
        throw new Error("Ошибка загрузки файлов")
      }
  
      const uploadData = await uploadResponse.json()
  
      // Сохранение метаданных модели
      const modelResponse = await fetch("/api/models", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          isPublic: formData.isPublic,
          urls: uploadData.urls,
          modelId: uploadData.modelId,
        }),
      })
  
      if (!modelResponse.ok) {
        throw new Error("Ошибка сохранения метаданных модели")
      }
  
      const modelData = await modelResponse.json()
  
      // Перенаправление на страницу модели
      router.push(`/models/${modelData.model.id}`)
    } catch (err) {
      console.error("Ошибка загрузки:", err)
      setError(err instanceof Error ? err.message : "Произошла ошибка при загрузке модели")
    } finally {
      setIsUploading(false)
    }
  }
  

  return (
    <Card className="w-full max-w-2xl mx-auto bg-black/80 backdrop-blur-sm border-gray-700 text-white">
      <CardHeader>
        <CardTitle>Загрузка 3D модели</CardTitle>
        <CardDescription className="text-gray-400">Загрузите вашу 3D модель в формате GLB или GLTF</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="main-file">Основной файл модели (обязательно)</Label>
              <div className="flex items-center gap-2">
                <Input
                  ref={mainFileInputRef}
                  id="main-file"
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => handleFileChange(e, "main")}
                  className="bg-gray-900 border-gray-700"
                  disabled={isUploading}
                />
                {files.main && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeFile("main")}
                    className="border-gray-700 hover:bg-gray-800"
                    disabled={isUploading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {files.main && (
                <p className="text-xs text-gray-400">
                  {files.main.name} ({(files.main.size / 1024 / 1024).toFixed(2)} МБ)
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="construction-file">Файл конструкции (опционально)</Label>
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
                    {files.construction.name} ({(files.construction.size / 1024 / 1024).toFixed(2)} МБ)
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="design-file">Файл дизайна (опционально)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    ref={designFileInputRef}
                    id="design-file"
                    type="file"
                    accept=".glb,.gltf"
                    onChange={(e) => handleFileChange(e, "design")}
                    className="bg-gray-900 border-gray-700"
                    disabled={isUploading}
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
                    {files.design.name} ({(files.design.size / 1024 / 1024).toFixed(2)} МБ)
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnail">Миниатюра (опционально)</Label>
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
                    {files.thumbnail.name} ({(files.thumbnail.size / 1024 / 1024).toFixed(2)} МБ)
                  </p>
                  {files.thumbnail.type.startsWith("image/") && (
                    <div className="w-10 h-10 bg-gray-800 rounded overflow-hidden">
                      <img
                        src={URL.createObjectURL(files.thumbnail) || "/placeholder.svg"}
                        alt="Миниатюра"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Название модели</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Введите название модели"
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
                placeholder="Введите описание модели"
                className="bg-gray-900 border-gray-700 min-h-[100px]"
                disabled={isUploading}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="public">Публичная модель</Label>
                <p className="text-xs text-gray-400">Публичные модели доступны всем пользователям</p>
              </div>
              <Switch
                id="public"
                checked={formData.isPublic}
                onCheckedChange={handleSwitchChange}
                disabled={isUploading}
              />
            </div>
          </div>

          {error && <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-3 rounded">{error}</div>}

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="border-gray-700 hover:bg-gray-800"
              disabled={isUploading}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={isUploading || !files.main || !formData.name} className="min-w-[120px]">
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
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

