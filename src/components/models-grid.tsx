"use client";

import { useState, useEffect, use } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Eye, Trash2, Plus, Pen, Search } from "lucide-react";
import Link from "next/link";
import type { Model } from "@/types/model";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AddStandDialog from "./add-stand-dialog";
import EditStandDialog from "./edit-stand-dialog";
import { Input } from "./ui/input";

interface ModelsGridProps {
  initialModels?: Model[];
}

export default function ModelsGrid({ initialModels = [] }: ModelsGridProps) {
  const router = useRouter();
  const [models, setModels] = useState<Model[]>(initialModels);
  const [isLoading, setIsLoading] = useState(initialModels.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [authorized, setAuthorized] = useState(false);
  useEffect(() => {
    const verified = localStorage.getItem("pinVerified");
    if (verified === "true") {
      setAuthorized(true);
    }
  }, []);

  useEffect(() => {
    fetchModels();
  }, []);
  const filteredModels = models.filter((model) =>
    model.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const searchModels = async () => {
    setError(null);
  };
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { value } = e.target;
    setSearchTerm((prev) => value);
  };
  useEffect(() => {
    if (searchTerm.length === 0) {
      fetchModels();
    }
    searchModels();
  }, [searchTerm]);

  const fetchModels = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/models");

      if (!response.ok) {
        throw new Error("Ошибка загрузки моделей");
      }

      const data = await response.json();
      console.log(data);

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
  const resetSearch = () => {
    setSearchTerm("");
    fetchModels();
  };
  const handleDelete = async (id: string) => {
    if (!confirm("Вы уверены, что хотите удалить эту модель?")) {
      return;
    }

    try {
      const response = await fetch(`/api/models/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Ошибка удаления модели");
      }

      // Обновляем список моделей
      setModels(models.filter((model) => model.id !== id));
    } catch (err) {
      console.error("Ошибка удаления модели:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Произошла ошибка при удалении модели"
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-gray-400">Loading models...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-700 text-red-200 px-6 py-4 rounded-md text-center">
        <p className="font-medium mb-2">Error</p>
        <p className="text-sm">{error}</p>
        <Button
          variant="outline"
          className="mt-4 border-red-700 hover:bg-red-800 text-white"
          onClick={fetchModels}
        >
          Try again
        </Button>
      </div>
    );
  }

  if (models.length === 0 && searchTerm.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="bg-gray-900/50 border border-gray-800 rounded-lg p-8 max-w-md mx-auto">
          <h3 className="text-xl font-medium mb-2 text-white">
            Нет загруженных моделей
          </h3>
          <p className="text-gray-400 mb-6">
            Загрузите свою первую 3D модель, чтобы начать работу
          </p>
          <AddStandDialog onSuccess={() => console.log("fd")} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="w-full flex md:justify-end justify-center">
        <div className=" mb-8 flex gap-2 items-center">
          <Input
            className="w-72"
            onChange={handleInputChange}
            type="text"
            value={searchTerm}
            placeholder="search..."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:px-0 px-2 ">
        {filteredModels.length ? (
          filteredModels.map((model) => (
            <div key={model.id}>
              <Card className="bg-black/80 backdrop-blur-sm border-gray-700 text-white overflow-hidden flex flex-col min-h-[400px] hover:scale-105 transition-[opacity,scale]">
                <div className="aspect-video bg-black-800 flex items-center justify-center h-[329px] relative">
                  <img
                    src={model.thumbnailUrl || "/placeholder.svg"}
                    alt={model.name}
                    className="w-full h-full object-contain bg-black-800"
                  />
                </div>
                <CardHeader className="pb-2 ">
                  <div className="flex justify-between items-center h-10">
                    <CardTitle className="text-lg truncate">
                      {model.name}
                    </CardTitle>

                    {/* {model?.area && (
                      <span className="bg-zinc-800 backdrop-blur-sm px-3 py-2 rounded-xl font-bold">
                        {model?.area} м²
                      </span>
                    )} */}
                  </div>
                </CardHeader>
                <CardContent className="pb-2">
                  <p className="text-sm text-gray-400 line-clamp-2">
                    {model.description || "Нет описания"}
                  </p>
                </CardContent>
                <CardFooter className="pt-2 mt-auto">
                  <div className="flex justify-between w-full md:flex-row flex-col gap-2">
                    {authorized && (
                      <div className="flex gap-2 items-center md:flex-row flex-col">
                        <Button
                          size="sm"
                          className="flex w-full md:w-auto"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            handleDelete(model.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Удалить
                        </Button>
                        <EditStandDialog standId={model.id} />
                      </div>
                    )}
                    {/* Убедимся, что кнопка "Просмотр" имеет правильную ссылку */}
                    <Button size="sm" asChild>
                      <Link href={`/models/${model.id}`}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Link>
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </div>
          ))
        ) : (
          <div className="flex  w-full">
            {" "}
            <h3 className="text-xl font-medium mb-2 ">Nicht gefunden</h3>
          </div>
        )}
      </div>
    </div>
  );
}
