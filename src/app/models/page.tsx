"use client"

import AddStandDialog from "@/components/add-stand-dialog"
import ModelsGrid from "@/components/models-grid"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import Link from "next/link"

export default function ModelsPage() {
  const handleAddSuccess = () => {
    // Обновляем список моделей после успешного добавления
    console.log('fdsf');
    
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

