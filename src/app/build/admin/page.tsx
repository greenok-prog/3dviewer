import { Metadata } from "next"
import StandTemplatesAdmin from "@/components/stand-templates-admin"

export const metadata: Metadata = {
  title: "Stand Templates — Admin",
  description: "Manage stand templates for the Build Your Stand configurator",
}

export default function BuildAdminPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto py-8 px-4">
        <StandTemplatesAdmin />
      </div>
    </div>
  )
}
