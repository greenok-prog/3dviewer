import { Metadata } from "next"
import BuildStandViewer from "@/components/build-stand-viewer"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ area: string }>
}): Promise<Metadata> {
  const { area } = await params
  return {
    title: `Build Stand — ${area}`,
    description: `Configure your ${area} exhibition stand`,
  }
}

export default async function BuildAreaPage({
  params,
}: {
  params: Promise<{ area: string }>
}) {
  const { area } = await params
  return <BuildStandViewer area={area} />
}
