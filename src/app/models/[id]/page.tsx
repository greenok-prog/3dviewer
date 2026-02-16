import ModelDetails from "@/components/model-details";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";

// Метаданные
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const model = await prisma.model.findUnique({ where: { id } });

  if (!model) {
    return {
      title: "Модель не найдена",
      openGraph: { title: "Модель не найдена" },
    };
  }
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;

  const imageUrl = baseUrl + model.thumbnail_path;

  return {
    title: model.name,
    description: model.description || "3D модель выставочного стенда",

    openGraph: {
      title: model.name,
      description: model.description || "3D модель выставочного стенда",

      url: `${baseUrl}/models/${model.id}`,
      type: "article",

      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: model.name,
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title: model.name,
      description: model.description || "3D модель выставочного стенда",
      images: [imageUrl],
    },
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
