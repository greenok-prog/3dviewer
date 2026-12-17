import { Metadata } from "next"
import BuildStandViewer from "@/components/build-stand-viewer"

// В адресе пробелы приходят как %20 — возвращаем нормальное название площади.
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ area: string }>
}): Promise<Metadata> {
  const { area: rawArea } = await params
  const area = safeDecode(rawArea)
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
  return <BuildStandViewer area={safeDecode(area)} />
}
