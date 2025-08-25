import fs from "fs"
import path from "path"
import { promisify } from "util"

const writeFile = promisify(fs.writeFile)
const mkdir = promisify(fs.mkdir)

const BASE_DIR = path.join(process.cwd(), "public", "uploads", "models")

export function getModelFileUrl(id: string, filename: string | null) {
  return filename ? `/uploads/models/${id}/${filename}` : null
}

export async function deleteModelFiles(id: string) {
  const dirPath = path.join(BASE_DIR, id)

  try {
    await fs.promises.rm(dirPath, { recursive: true, force: true })
    console.log(`Папка модели ${id} удалена`)
  } catch (error) {
    console.warn(`Не удалось удалить файлы модели ${id}:`, error)
  }
}

/**
 * Сохраняет файл для модели
 * @param modelId - ID модели
 * @param file - файл (FormData File)
 * @param filename - имя для сохранения (например "design.glb")
 * @param oldFilename - старое имя файла (если нужно удалить старый)
 */
export async function saveModelFile(
  modelId: string,
  file: File,
  filename: string,
  oldPath?: string | null
): Promise<string> {
  const modelDir = path.join(BASE_DIR, modelId)

  await mkdir(modelDir, { recursive: true })

  const buffer = Buffer.from(await file.arrayBuffer())
  const filePath = path.join(modelDir, filename)

  await writeFile(filePath, buffer)

  // если есть старый файл, удаляем его
  if (oldPath && oldPath !== `/uploads/models/${modelId}/${filename}`) {
    try {
      await fs.promises.unlink(path.join(process.cwd(), "public", oldPath))
    } catch {
      /* игнор */
    }
  }

  // возвращаем полный путь, как у тебя в базе
  return `/uploads/models/${modelId}/${filename}`
}





