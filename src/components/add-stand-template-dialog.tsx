"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select } from "@/components/ui/select"
import { Loader2, Upload, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { MAX_TABS_PER_AREA, MAX_TAB_NAME_LENGTH, cleanTabName } from "@/lib/stand-config"

interface AddStandTemplateDialogProps {
  onSuccess?: () => void
  existingCategories?: string[]
  existingAreas?: string[]
  // уже созданные вкладки по каждой площади: { "4x3 inline": ["Базовый", "Premium"] }
  tabsByArea?: Record<string, string[]>
  defaultArea?: string
  defaultType?: string
  trigger?: React.ReactNode
}

export default function AddStandTemplateDialog({
  onSuccess,
  existingCategories = [],
  existingAreas = [],
  tabsByArea = {},
  defaultArea,
  defaultType,
  trigger,
}: AddStandTemplateDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    stand_type: defaultType || "",
    stand_category: "",
    area: defaultArea || "",
    newCategory: "",
    newTab: "",
  })
  const [useNewTab, setUseNewTab] = useState(false)

  const [modelFile, setModelFile] = useState<File | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [useNewCategory, setUseNewCategory] = useState(false)

  const modelFileRef = useRef<HTMLInputElement>(null)
  const thumbnailFileRef = useRef<HTMLInputElement>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target
    // при смене площади список вкладок другой — выбранную вкладку сбрасываем
    if (name === "area") {
      setUseNewTab(false)
      setFormData((prev) => ({ ...prev, area: value, stand_type: "", newTab: "" }))
      return
    }
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const tabsForArea = tabsByArea[formData.area] ?? []
  const tabLimitReached = tabsForArea.length >= MAX_TABS_PER_AREA

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const category = (useNewCategory || existingCategories.length === 0)
      ? formData.newCategory
      : formData.stand_category
    const typed = cleanTabName(
      useNewTab || tabsForArea.length === 0 ? formData.newTab : formData.stand_type
    )
    // "premium" и "Premium" — одна и та же вкладка
    const tab =
      tabsForArea.find((t) => t.toLowerCase() === typed.toLowerCase()) ?? typed
    if (!tab || !category || !formData.area || !modelFile) {
      setError("Please fill in all required fields")
      return
    }
    if (!tabsForArea.includes(tab) && tabsForArea.length >= MAX_TABS_PER_AREA) {
      setError(`This area already has ${MAX_TABS_PER_AREA} tabs (the maximum)`)
      return
    }

    setIsUploading(true)
    try {
      const fd = new FormData()
      fd.append("name", category)
      fd.append("stand_type", tab)
      fd.append("stand_category", category)
      fd.append("area", formData.area)
      fd.append("model", modelFile)
      if (thumbnailFile) {
        fd.append("thumbnail", thumbnailFile)
      }

      const res = await fetch("/api/stands", { method: "POST", body: fd })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Error creating stand template")
      }

      setOpen(false)
      resetForm()
      onSuccess?.()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creating stand template")
    } finally {
      setIsUploading(false)
    }
  }

  const resetForm = () => {
    setFormData({ stand_type: defaultType || "", stand_category: "", area: defaultArea || "", newCategory: "", newTab: "" })
    setUseNewTab(false)
    setModelFile(null)
    setThumbnailFile(null)
    setUseNewCategory(false)
    setError(null)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Stand Template
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Stand Template</DialogTitle>
            <DialogDescription>
              Upload a new stand template for the Build Your Stand configurator
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {error && (
              <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-md text-sm">
                {error}
              </div>
            )}

            <div>
              <Label>Area *</Label>
              <Select
                name="area"
                value={formData.area}
                onChange={handleSelectChange}
                placeholder="Select area"
                options={existingAreas.map((a) => ({ value: a, label: a }))}
              />
            </div>

            <div>
              <Label>Tab name *</Label>
              {tabsForArea.length > 0 && !useNewTab ? (
                <div className="space-y-2">
                  <Select
                    name="stand_type"
                    value={formData.stand_type}
                    onChange={handleSelectChange}
                    placeholder="Select tab"
                    options={tabsForArea.map((t) => ({ value: t, label: t }))}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setUseNewTab(true)}
                    disabled={tabLimitReached}
                  >
                    + New tab
                  </Button>
                  {tabLimitReached && (
                    <p className="text-xs text-amber-400">
                      Limit reached: {MAX_TABS_PER_AREA} tabs per area. Choose an existing tab.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    name="newTab"
                    value={formData.newTab}
                    onChange={handleInputChange}
                    placeholder="Tab name shown on the site (e.g. Basic, Premium)"
                    maxLength={MAX_TAB_NAME_LENGTH}
                  />
                  {tabsForArea.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setUseNewTab(false)}
                    >
                      Choose existing
                    </Button>
                  )}
                </div>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Each tab on the build page has its own stand and its own layers
                (up to {MAX_TABS_PER_AREA} tabs per area).
              </p>
            </div>

            <div>
              <Label>Category *</Label>
              {existingCategories.length > 0 && !useNewCategory ? (
                <div className="space-y-2">
                  <Select
                    name="stand_category"
                    value={formData.stand_category}
                    onChange={handleSelectChange}
                    placeholder="Select category"
                    options={[
                      ...(existingCategories.includes("BASE") ? [] : [{ value: "BASE", label: "BASE (empty stand)" }]),
                      ...existingCategories.map((c) => ({ value: c, label: c })),
                    ]}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setUseNewCategory(true)}
                  >
                    + New category
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Input
                    name="newCategory"
                    value={formData.newCategory}
                    onChange={handleInputChange}
                    placeholder="Enter category name (e.g., FURNITURE)"
                  />
                  <p className="text-xs text-gray-500">
                    BASE = the main stand of this tab (always visible). Other
                    categories become layers that can be switched on and off.
                  </p>
                  {existingCategories.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setUseNewCategory(false)}
                    >
                      Choose existing
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div>
              <Label>3D Model (GLB) *</Label>
              <input
                ref={modelFileRef}
                type="file"
                accept=".glb,.gltf"
                className="hidden"
                onChange={(e) => setModelFile(e.target.files?.[0] || null)}
              />
              <div
                className="mt-1 border-2 border-dashed border-gray-600 rounded-lg p-4 text-center cursor-pointer hover:border-gray-400 transition-colors"
                onClick={() => modelFileRef.current?.click()}
              >
                {modelFile ? (
                  <p className="text-sm text-green-400">{modelFile.name}</p>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <Upload className="h-6 w-6 text-gray-400" />
                    <p className="text-sm text-gray-400">Click to upload GLB file</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label>Thumbnail (optional)</Label>
              <input
                ref={thumbnailFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              />
              <div
                className="mt-1 border-2 border-dashed border-gray-600 rounded-lg p-4 text-center cursor-pointer hover:border-gray-400 transition-colors"
                onClick={() => thumbnailFileRef.current?.click()}
              >
                {thumbnailFile ? (
                  <p className="text-sm text-green-400">{thumbnailFile.name}</p>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <Upload className="h-6 w-6 text-gray-400" />
                    <p className="text-sm text-gray-400">Click to upload image</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isUploading}>
              {isUploading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Upload
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
