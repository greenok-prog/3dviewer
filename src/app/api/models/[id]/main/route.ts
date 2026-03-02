import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function GET(
    req: NextRequest, { params }: { params: Promise<{ id: string }> }
) {
    const {id} = await params;
  const model = await prisma.model.findUnique({
    where: { id },
  });

  if (!model) {
    return new Response("Not found", { status: 404 });
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    model.main_file_path
  );

  const file = fs.readFileSync(filePath);

  return new Response(file, {
    headers: {
      "Content-Type": "model/gltf-binary",

      // ⭐ ВАЖНО
      "Cache-Control": "no-cache",

      // браузер проверяет файл каждый раз
      "Last-Modified": fs.statSync(filePath).mtime.toUTCString(),
    },
  });
}