"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, Trash2, ArrowLeft, Plus, X, Upload, Image } from "lucide-react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import AddStandTemplateDialog from "./add-stand-template-dialog"
import PinPrompt from "./pin-prompt"
import { sortAreas, compareAreaStrings } from "@/lib/area-order"
import { MAX_TABS_PER_AREA } from "@/lib/stand-config"

interface StandArea {
  id: string
  size: string
  sqm: number
}

interface StandTemplate {
  id: string
  name: string
  stand_type: string
  stand_category: string
  area: string
  model_file_path: string
  thumbnail_path: string | null
  created_at: string
}

function MediaManager({ area, standType }: { area: string; standType: string }) {
  const [media, setMedia] = useState<{ id: string; url: string; media_type: string }[]>([])
  const [open, setOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchMedia = () => {
    fetch(`/api/stands/media?area=${encodeURIComponent(area)}&stand_type=${encodeURIComponent(standType)}`)
      .then((r) => r.json())
      .then((d) => setMedia(d.media || []))
      .catch(console.error)
  }

  useEffect(() => {
    if (open) fetchMedia()
  }, [open, area, standType])

  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    for (const file of Array.from(files)) {
      const fd = new FormData()
      fd.append("area", area)
      fd.append("stand_type", standType)
      fd.append("file", file)
      await fetch("/api/stands/media", { method: "POST", body: fd })
    }
    fetchMedia()
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ""
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/stands/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
    fetchMedia()
  }

  if (!open) {
    return (
      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setOpen(true)}>
        <Image className="h-3 w-3 mr-1" />
        Media
      </Button>
    )
  }

  return (
    <div className="border-t border-gray-800 px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-400">Media ({media.length})</span>
        <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setOpen(false)}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex gap-2 flex-wrap mb-2">
        {media.map((m) => (
          <div key={m.id} className="relative group w-16 h-12 rounded overflow-hidden bg-gray-800">
            {m.media_type === "photo" ? (
              <img src={m.url} className="w-full h-full object-cover" />
            ) : (
              <video src={m.url} className="w-full h-full object-cover" muted />
            )}
            <button
              onClick={() => handleDelete(m.id)}
              className="absolute top-0 right-0 bg-red-600 rounded-bl p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-2.5 w-2.5 text-white" />
            </button>
          </div>
        ))}
      </div>
      <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleUpload} />
      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => fileRef.current?.click()} disabled={uploading}>
        {uploading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />}
        {uploading ? "Uploading..." : "Upload"}
      </Button>
    </div>
  )
}

function GroupedStandTable({
  stands,
  categories,
  areas,
  tabsByArea,
  onDelete,
  onRefresh,
}: {
  stands: StandTemplate[]
  categories: string[]
  areas: string[]
  tabsByArea: Record<string, string[]>
  onDelete: (id: string) => void
  onRefresh: () => void
}) {
  // Показываем все площади (даже пустые), внутри — вкладки в порядке создания
  const grouped = useMemo(() => {
    const allAreas = [...new Set([...areas, ...stands.map((s) => s.area)])].sort(
      compareAreaStrings
    )
    return allAreas.map((area) => {
      const areaStands = stands
        .filter((s) => s.area === area)
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      const order: string[] = []
      areaStands.forEach((s) => {
        if (!order.includes(s.stand_type)) order.push(s.stand_type)
      })
      const types = order.map((type) => ({
        type,
        items: areaStands.filter((s) => s.stand_type === type),
      }))
      return { area, types }
    })
  }, [stands, areas])

  return (
    <div className="space-y-10">
      {grouped.map(({ area, types }) => (
        <div key={area}>
          <h2 className="text-2xl font-bold mb-4 px-1">{area}</h2>
          <div className="space-y-4 pl-2">
            {types.map(({ type, items }) => (
              <div key={type} className="border border-gray-800 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-white/5">
                  <h3 className="font-semibold text-sm tracking-wide text-gray-300">{type}</h3>
                  <div className="flex gap-1">
                  <MediaManager area={area} standType={type} />
                  <AddStandTemplateDialog
                    defaultArea={area}
                    defaultType={type}
                    existingCategories={categories}
                    existingAreas={areas}
                    tabsByArea={tabsByArea}
                    onSuccess={onRefresh}
                    trigger={
                      <Button size="sm" variant="ghost" className="h-7 text-xs">
                        <Plus className="h-3 w-3 mr-1" />
                        Add
                      </Button>
                    }
                  />
                  </div>
                </div>
                <table className="w-full text-left">
                  <tbody>
                    {items.map((stand) => (
                      <tr key={stand.id} className="border-t border-gray-800/50 hover:bg-white/5">
                        <td className="py-2 px-4 w-20">
                          {stand.thumbnail_path ? (
                            <img
                              src={stand.thumbnail_path}
                              alt={stand.name}
                              className="w-14 h-10 object-cover rounded"
                            />
                          ) : (
                            <div className="w-14 h-10 bg-gray-800 rounded flex items-center justify-center text-xs text-gray-500">
                              No img
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-4">
                          <span className="px-2 py-1 bg-white/10 rounded text-sm">
                            {stand.stand_category}
                          </span>
                        </td>
                        <td className="py-2 px-4 w-16 text-right">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 w-7 p-0"
                            onClick={() => onDelete(stand.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            {/* Новая вкладка для этой площади — название вводите сами */}
            <div className="border border-dashed border-gray-800 rounded-lg">
              <div className="flex items-center justify-between px-4 py-2">
                <h3 className="font-semibold text-sm tracking-wide text-gray-500">
                  {types.length === 0
                    ? "No tabs yet"
                    : types.length >= MAX_TABS_PER_AREA
                      ? `Tab limit reached (${MAX_TABS_PER_AREA})`
                      : `Tabs: ${types.length} / ${MAX_TABS_PER_AREA}`}
                </h3>
                {types.length < MAX_TABS_PER_AREA && (
                <AddStandTemplateDialog
                  defaultArea={area}
                  existingCategories={categories}
                  existingAreas={areas}
                  tabsByArea={tabsByArea}
                  onSuccess={onRefresh}
                  trigger={
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-gray-500">
                      <Plus className="h-3 w-3 mr-1" />
                      Add tab
                    </Button>
                  }
                />
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function StandTemplatesAdmin() {
  const [authorized, setAuthorized] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [stands, setStands] = useState<StandTemplate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [categories, setCategories] = useState<string[]>([])
  const [areas, setAreas] = useState<StandArea[]>([])
  const [newAreaSize, setNewAreaSize] = useState("")
  const [newAreaSqm, setNewAreaSqm] = useState("")

  const areaStrings = useMemo(() => areas.map((a) => a.size), [areas])

  // { площадь: [названия вкладок] } — для выпадающего списка в окне загрузки
  const tabsByArea = useMemo(() => {
    const sorted = [...stands].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    const map: Record<string, string[]> = {}
    sorted.forEach((s) => {
      map[s.area] = map[s.area] || []
      if (!map[s.area].includes(s.stand_type)) map[s.area].push(s.stand_type)
    })
    return map
  }, [stands])

  useEffect(() => {
    const verified = localStorage.getItem("pinVerified")
    if (verified === "true") {
      setAuthorized(true)
    }
  }, [])

  useEffect(() => {
    if (authorized) {
      fetchStands()
      fetchAreas()
    }
  }, [authorized])

  const fetchAreas = async () => {
    try {
      const res = await fetch("/api/stands/manage-areas")
      const data = await res.json()
      setAreas(sortAreas(data.areas || []))
    } catch (err) {
      console.error("Error fetching areas:", err)
    }
  }

  const addArea = async () => {
    if (!newAreaSize || !newAreaSqm) return
    try {
      const res = await fetch("/api/stands/manage-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size: newAreaSize, sqm: Number(newAreaSqm) }),
      })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error || "Error adding area")
        return
      }
      setNewAreaSize("")
      setNewAreaSqm("")
      fetchAreas()
    } catch (err) {
      console.error("Error adding area:", err)
    }
  }

  const deleteArea = async (id: string) => {
    if (!confirm("Delete this area?")) return
    try {
      await fetch("/api/stands/manage-areas", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
      fetchAreas()
    } catch (err) {
      console.error("Error deleting area:", err)
    }
  }

  const fetchStands = async () => {
    try {
      setIsLoading(true)
      const res = await fetch("/api/stands")
      const data = await res.json()
      const fetchedStands: StandTemplate[] = data.stands || []
      setStands(fetchedStands)
      setCategories([...new Set(fetchedStands.map((s) => s.stand_category))])
    } catch (err) {
      console.error("Error fetching stands:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this stand template?")) return
    try {
      const res = await fetch(`/api/stands/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Delete failed")
      setStands((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      console.error("Error deleting stand:", err)
      alert("Error deleting stand template")
    }
  }

  if (authModalOpen) {
    return (
      <PinPrompt
        onSuccess={() => {
          setAuthorized(true)
          setAuthModalOpen(false)
        }}
      />
    )
  }

  if (!authorized) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <h2 className="text-xl font-medium">Authorization required</h2>
        <Button onClick={() => setAuthModalOpen(true)}>Sign in</Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link href="/build" className="text-gray-400 hover:text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-3xl font-bold">Stand Templates</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/build">
            <Button variant="outline">View Configurator</Button>
          </Link>
          <AddStandTemplateDialog
            onSuccess={fetchStands}
            existingCategories={categories}
            existingAreas={areaStrings}
            tabsByArea={tabsByArea}
          />
        </div>
      </div>

      {/* Area management */}
      <div className="mb-8 border border-gray-800 rounded-lg p-4">
        <h2 className="text-lg font-semibold mb-3">Areas</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          {areas.map((area) => (
            <div
              key={area.id}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 rounded-lg text-sm"
            >
              <span className="font-medium">{area.size}</span>
              <span className="text-gray-400">({area.sqm} m²)</span>
              <button
                onClick={() => deleteArea(area.id)}
                className="ml-1 text-gray-500 hover:text-red-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {areas.length === 0 && (
            <span className="text-gray-500 text-sm">No areas yet</span>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <Input
            value={newAreaSize}
            onChange={(e) => setNewAreaSize(e.target.value)}
            placeholder="Size (e.g. 3x3)"
            className="w-32"
          />
          <Input
            value={newAreaSqm}
            onChange={(e) => setNewAreaSqm(e.target.value)}
            placeholder="m²"
            type="number"
            className="w-20"
          />
          <Button size="sm" onClick={addArea} disabled={!newAreaSize || !newAreaSqm}>
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : stands.length === 0 && areaStrings.length === 0 ? (
        <div className="text-center py-12 bg-white/5 border border-gray-800 rounded-lg">
          <h3 className="text-xl mb-2">No stand templates yet</h3>
          <p className="text-gray-400 mb-6">
            Add your first stand template for the configurator
          </p>
          <AddStandTemplateDialog
            onSuccess={fetchStands}
            existingCategories={categories}
            existingAreas={areaStrings}
            tabsByArea={tabsByArea}
          />
        </div>
      ) : (
        <GroupedStandTable stands={stands} categories={categories} areas={areaStrings} tabsByArea={tabsByArea} onDelete={handleDelete} onRefresh={fetchStands} />
      )}
    </div>
  )
}
