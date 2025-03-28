// Проверим, что страница модели правильно получает ID модели из параметров
// и передает его в компонент ModelDetails

import ModelDetails from "@/components/model-details"

export default function ModelPage({ params }: { params: { id: string } }) {
  return (
    <div className="h-full">
      <ModelDetails modelId={params.id} />
    </div>
  )
}

