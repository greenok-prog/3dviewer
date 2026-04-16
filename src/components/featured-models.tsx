"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Eye } from "lucide-react";
import Link from "next/link";
import type { Model } from "@/types/model";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AddStandDialog from "./add-stand-dialog";

export default function FeaturedModels() {
  const router = useRouter();
  const [models, setModels] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/models");

      if (!response.ok) {
        throw new Error("Ошибка загрузки моделей");
      }

      const data = await response.json();
      setModels(data.models || []);
    } catch (err) {
      console.error("Ошибка загрузки моделей:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Произошла ошибка при загрузке моделей"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddSuccess = () => {
    // Обновляем список моделей после успешного добавления
    fetchModels();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-gray-400">Загрузка моделей...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-700 text-red-200 px-6 py-4 rounded-md text-center">
        <p className="font-medium mb-2">Ошибка загрузки моделей</p>
        <p className="text-sm">{error}</p>
        <Button
          variant="outline"
          className="mt-4 border-red-700 hover:bg-red-800 text-white"
          onClick={fetchModels}
        >
          Попробовать снова
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white">Выставочные стенды</h2>
        <AddStandDialog onSuccess={handleAddSuccess} />
      </div>

      {models.length === 0 ? (
        <div className="text-center py-8 bg-gray-900/50 border border-gray-800 rounded-lg">
          <p className="text-gray-400 mb-4">
            У вас пока нет добавленных стендов
          </p>
          <AddStandDialog onSuccess={handleAddSuccess} />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {models.map((model) => (
            <Card
              key={model.id}
              className="bg-black/80 backdrop-blur-sm border-gray-700 text-white overflow-hidden flex flex-col"
            >
              <div className="aspect-video relative bg-gray-900">
                <Image
                  src={
                    model.thumbnail_url ||
                    "/placeholder.svg?height=200&width=300"
                  }
                  alt={model.name}
                  fill
                  className="object-cover"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="font-medium text-lg truncate">{model.name}</h3>
                <p className="text-sm text-gray-400 line-clamp-2 mt-1">
                  {model.description || "Нет описания"}
                </p>
              </CardContent>
              <CardFooter className="p-4 pt-0 mt-auto">
                <Button size="sm" className="w-full" asChild>
                  <Link href={`/models/${model.id}`}>
                    <Eye className="h-4 w-4 mr-2" />
                    Просмотреть стенд
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
