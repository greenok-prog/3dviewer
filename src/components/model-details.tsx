"use client";

import { useState, useEffect, Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Share2, Download, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Model } from "@/types/model";
import { useRouter } from "next/navigation";
import AdjustableModelViewer from "./adjustable-model-viewer";
import Head from "next/head";

interface ModelDetailsProps {
  modelId: string;
  initialModel?: any;
}

export default function ModelDetails({
  modelId,
  initialModel,
}: ModelDetailsProps) {
  const router = useRouter();
  const [model, setModel] = useState<any | null>(initialModel || null);
  const [isLoading, setIsLoading] = useState(!initialModel);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialModel) {
      fetchModel();
    }
  }, [initialModel, modelId]);

  // Убедимся, что функция fetchModel правильно загружает данные модели
  const fetchModel = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/models/${modelId}`);

      if (!response.ok) {
        throw new Error("Ошибка загрузки модели");
      }

      const data = await response.json();
      setModel(data.model);
    } catch (err) {
      console.error("Ошибка загрузки модели:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Произошла ошибка при загрузке модели"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Вы уверены, что хотите удалить эту модель?")) {
      return;
    }

    try {
      const response = await fetch(`/api/models/${modelId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Ошибка удаления модели");
      }

      // Перенаправляем на страницу со списком моделей
      router.push("/models");
    } catch (err) {
      console.error("Ошибка удаления модели:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Произошла ошибка при удалении модели"
      );
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share && typeof window !== "undefined") {
        await navigator.share({
          title: model?.name || "3D Модель",
          text: model?.description || "Посмотрите эту 3D модель",
          url: window.location.href,
        });
      } else {
        // Копируем URL в буфер обмена
        await navigator.clipboard.writeText(window.location.href);
        alert("Ссылка скопирована в буфер обмена");
      }
    } catch (err) {
      console.error("Ошибка при попытке поделиться:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-gray-400">Загрузка модели...</p>
        </div>
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="bg-red-900/30 border border-red-700 text-red-200 px-6 py-4 rounded-md text-center">
        <p className="font-medium mb-2">Ошибка загрузки модели</p>
        <p className="text-sm">{error || "Модель не найдена"}</p>
        <div className="flex justify-center gap-4 mt-4">
          <Button
            variant="outline"
            className="border-red-700 hover:bg-red-800 text-white"
            onClick={fetchModel}
          >
            Попробовать снова
          </Button>
          <Button asChild>
            <Link href="/models">
              <ArrowLeft className="h-4 w-4 mr-2" />К списку моделей
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="w-full h-screen flex items-center justify-center bg-black">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-lg font-medium text-white">
              Загрузка приложения...
            </p>
          </div>
        </div>
      }
    >
      <div className="w-full h-screen">
        <AdjustableModelViewer
          modelUrl={`${model.url}?v=${model.version}`}
          files={model.files || []}
          constructionUrl={
            model.variants?.construction
              ? `${model.variants.construction}?v=${model?.version}`
              : undefined
          }
          designUrl={
            model.variants?.design
              ? `${model.variants.design}?v=${model.version}`
              : undefined
          }
        />
      </div>
    </Suspense>
  );
}
