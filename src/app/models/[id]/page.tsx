import ModelDetails from "@/components/model-details";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";

interface PageProps {
  params: {
    id: string;
  };
}
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  const res = await prisma.model.findUnique({
    where: { id },
  });

  const model = res;

  return {
    title: model.name,
    openGraph: {
      title: model.name,
    },
  };
}

export default async function ModelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="h-full">
      <ModelDetails modelId={id} />
    </div>
  );
}
