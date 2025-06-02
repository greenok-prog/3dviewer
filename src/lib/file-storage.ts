import fs from "fs"
import path from "path"

// Базовая директория для хранения файлов
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads")

// Убедимся, что директория существует
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

// Функция для удаления файла
export function deleteFile(filePath: string): boolean {
  try {
    // Преобразуем относительный путь в абсолютный
    const absolutePath = path.join(process.cwd(), "public", filePath.replace(/^\//, ""))

    // Проверяем существование файла
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath)
      return true
    }
    return false
  } catch (error) {
    console.error("Ошибка при удалении файла:", error)
    return false
  }
}

// Функция для удаления всех файлов модели
export function deleteModelFiles(modelId: string): void {
  const modelDir = path.join(UPLOAD_DIR, "models", modelId)

  try {
    if (fs.existsSync(modelDir)) {
      // Рекурсивно удаляем директорию с файлами модели
      fs.rmSync(modelDir, { recursive: true, force: true })
    }
  } catch (error) {
    console.error("Ошибка при удалении файлов модели:", error)
  }
}
