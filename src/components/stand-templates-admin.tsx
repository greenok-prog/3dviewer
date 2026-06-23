"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, Trash2, ArrowLeft } from "lucide-react"
import Link from "next/link"
import AddStandTemplateDialog from "./add-stand-template-dialog"
import PinPrompt from "./pin-prompt"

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

export default function StandTemplatesAdmin() {
  const [authorized, setAuthorized] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [stands, setStands] = useState<StandTemplate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [categories, setCategories] = useState<string[]>([])

  useEffect(() => {
    const verified = localStorage.getItem("pinVerified")
    if (verified === "true") {
      setAuthorized(true)
    }
  }, [])

  useEffect(() => {
    if (authorized) fetchStands()
  }, [authorized])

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
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : stands.length === 0 ? (
        <div className="text-center py-12 bg-white/5 border border-gray-800 rounded-lg">
          <h3 className="text-xl mb-2">No stand templates yet</h3>
          <p className="text-gray-400 mb-6">
            Add your first stand template for the configurator
          </p>
          <AddStandTemplateDialog
            onSuccess={fetchStands}
            existingCategories={categories}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 text-sm">
                <th className="py-3 px-4">Thumbnail</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Area</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stands.map((stand) => (
                <tr key={stand.id} className="border-b border-gray-800/50 hover:bg-white/5">
                  <td className="py-3 px-4">
                    {stand.thumbnail_path ? (
                      <img
                        src={stand.thumbnail_path}
                        alt={stand.name}
                        className="w-16 h-12 object-cover rounded"
                      />
                    ) : (
                      <div className="w-16 h-12 bg-gray-800 rounded flex items-center justify-center text-xs text-gray-500">
                        No img
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium">{stand.name}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-white/10 rounded text-sm">
                      {stand.stand_type}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 bg-white/10 rounded text-sm">
                      {stand.stand_category}
                    </span>
                  </td>
                  <td className="py-3 px-4">{stand.area}</td>
                  <td className="py-3 px-4">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(stand.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
