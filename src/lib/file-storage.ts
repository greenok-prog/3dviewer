import fs from "fs"
import path from "path"
import { promisify } from "util"

const unlink = promisify(fs.unlink)
const rm = promisify(fs.rm)

const BASE_DIR = path.join(process.cwd(), "public", "uploads", "models")

export function getModelFileUrl(folder: string, filename: string | null) {
  return filename ? `/${folder}/${filename}` : null
}

export async function deleteModelFiles(id: string) {
  const dirPath = path.join(BASE_DIR, id)

  try {
    await rm(dirPath, { recursive: true, force: true })
    console.log(`Папка модели ${id} удалена`)
  } catch (error) {
    console.warn(`Не удалось удалить файлы модели ${id}:`, error)
  }
}
