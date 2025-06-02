// Проверим, что страница модели правильно получает ID модели из параметров
// и передает его в компонент ModelDetails

import ModelDetails from "@/components/model-details"

export default async function ModelPage({ params }: { params:  Promise<{ id: string }> }) {
  const {id} = await params
  return (
    <div className="h-full">
      <ModelDetails modelId={id} />
    </div>
  )
}

