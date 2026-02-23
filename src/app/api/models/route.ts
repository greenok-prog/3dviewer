import { type NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { getAllModels, createModel } from "@/lib/db";

// Получение списка всех моделей
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  try {
    const models = await getAllModels(searchParams.get("name"));

    const formattedModels = models.map((model: any) => ({
      id: model.id,
      name: model.name,
      description: model.description,
      url: model.main_file_path,
      thumbnailUrl: model.thumbnail_path || `/api/models/${model.id}/thumbnail`,
      createdAt: model.created_at,
      updatedAt: model.updated_at,
      isPublic: Boolean(model.is_public),
      area: model.area,
      variants: {
        construction: model.construction_file_path,
        design: model.design_file_path,
      },
    }));

    return NextResponse.json({ models: formattedModels });
  } catch (error) {
    console.error("Ошибка получения списка моделей:", error);
    return NextResponse.json({ error: "Ошибка получения списка моделей" }, { status: 500 });
  }
}

// Создание новой модели
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { name, description, isPublic, urls, modelId } = data;

    // Валидация данных
    if (!name || !urls || !urls.main) {
      return NextResponse.json({ error: "Недостаточно данных" }, { status: 400 });
    }

    const id = modelId || nanoid();

    // Сохраняем модель в базу данных
    await createModel({
      id,
      name,
      description,
      main_file_path: urls.main,
      thumbnail_path: urls.thumbnail,
      construction_file_path: urls.construction,
      design_file_path: urls.design,
      is_public: isPublic,
    });

    const model = {
      id,
      name,
      description,
      url: urls.main,
      thumbnailUrl: urls.thumbnail || `/api/models/${id}/thumbnail`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPublic,
      photos: urls.photos ?? [],
      variants: {
        construction: urls.construction,
        design: urls.design,
      },
    };

    return NextResponse.json({ success: true, model });
  } catch (error) {
    console.error("Ошибка сохранения модели:", error);
    return NextResponse.json({ error: "Ошибка сохранения модели" }, { status: 500 });
  }
}