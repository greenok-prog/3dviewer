"use client"

import { useEffect, useState } from "react"
import AddStandDialog from "@/components/add-stand-dialog"
import ModelsGrid from "@/components/models-grid"
import PinPrompt from "@/components/pin-prompt"
import { Button } from "@/components/ui/button"
import { is } from "@react-three/fiber/dist/declarations/src/core/utils"

export default function ModelsPage() {
  const [authorized, setAuthorized] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  useEffect(() => {
    const verified = localStorage.getItem("pinVerified")
    if (verified === "true") {
      setAuthorized(true)
    }
  }, [])
  
  const handleAddSuccess = () => {
   
  }
  const authSuccess = () => {
    setAuthorized(true)
    setAuthModalOpen(false)
  }
  const handleAuthClick = () => {
    setAuthModalOpen(true)
    
  }

  if (authModalOpen) {
    return <PinPrompt onSuccess={() => authSuccess()} />
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-8 px-2">
        <h1 className="text-3xl font-bold">3D модели</h1>
        
        {!authorized ? <Button onClick={handleAuthClick}>Войти</Button> : <AddStandDialog onSuccess={handleAddSuccess} />}
        
        
      </div>
      <ModelsGrid />
    </div>
  )
}
