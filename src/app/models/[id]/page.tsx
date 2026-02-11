import ModelDetails from "@/components/model-details";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";

// Метаданные
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params; // ❌ без await

  const model = await prisma.model.findUnique({ where: { id } });

  if (!model) {
    return {
      title: "Модель не найдена",
      openGraph: { title: "Модель не найдена" },
    };
  }

  return {
    title: model.name,
    openGraph: { title: model.name },
  };
}

// Страница модели
export default async function ModelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // ❌ без await

  return (
    <div className="h-full">
      <ModelDetails modelId={id} />
    </div>
  );
}
