"use client"

import { useEffect, useState } from "react"
import AddStandDialog from "@/components/add-stand-dialog"
import ModelsGrid from "@/components/models-grid"
import PinPrompt from "@/components/pin-prompt"

export default function ModelsPage() {
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    const verified = localStorage.getItem("pinVerified")
    if (verified === "true") {
      setAuthorized(true)
    }
  }, [])

  const handleAddSuccess = () => {
    // Обновление после добавления модели
  }

  if (!authorized) {
    return <PinPrompt onSuccess={() => setAuthorized(true)} />
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Мои 3D модели</h1>
        <AddStandDialog onSuccess={handleAddSuccess} />
      </div>
      <ModelsGrid />
    </div>
  )
}
