import Database from "better-sqlite3"
import fs from "fs"
import path from "path"

// Убедимся, что директория для базы данных существует
const dbDir = path.join(process.cwd(), "data")
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

// Создаем подключение к базе данных
const db = new Database(path.join(dbDir, "exhibition-stands.db"))

// Инициализируем таблицы, если они не существуют
db.exec(`
  CREATE TABLE IF NOT EXISTS models (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    main_file_path TEXT NOT NULL,
    thumbnail_path TEXT,
    construction_file_path TEXT,
    design_file_path TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 1
  );
`)

// Функция для получения всех моделей
export function getAllModels() {
  const stmt = db.prepare(`
    SELECT * FROM models
    ORDER BY created_at DESC
  `)
  return stmt.all()
}

// Функция для получения модели по ID
export function getModelById(id: string) {
  const stmt = db.prepare(`
    SELECT * FROM models
    WHERE id = ?
  `)
  return stmt.get(id)
}

// Функция для создания новой модели
export function createModel(model: {
  id: string
  name: string
  description: string
  main_file_path: string
  thumbnail_path?: string
  construction_file_path?: string
  design_file_path?: string
  is_public: boolean
}) {
  const stmt = db.prepare(`
    INSERT INTO models (
      id, name, description, main_file_path, thumbnail_path,
      construction_file_path, design_file_path, created_at, updated_at, is_public
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const now = new Date().toISOString()

  return stmt.run(
    model.id,
    model.name,
    model.description,
    model.main_file_path,
    model.thumbnail_path || null,
    model.construction_file_path || null,
    model.design_file_path || null,
    now,
    now,
    model.is_public ? 1 : 0,
  )
}

// Функция для обновления модели
export function updateModel(
  id: string,
  updates: Partial<{
    name: string
    description: string
    main_file_path: string
    thumbnail_path: string
    construction_file_path: string
    design_file_path: string
    is_public: boolean
  }>,
) {
  // Создаем динамический SQL запрос на основе переданных полей
  const fields = Object.keys(updates).map((key) => `${snakeCaseField(key)} = ?`)
  const values = Object.values(updates)

  if (fields.length === 0) return null

  const sql = `
    UPDATE models
    SET ${fields.join(", ")}, updated_at = ?
    WHERE id = ?
  `

  const stmt = db.prepare(sql)
  return stmt.run(...values, new Date().toISOString(), id)
}

// Функция для удаления модели
export function deleteModel(id: string) {
  const stmt = db.prepare(`
    DELETE FROM models
    WHERE id = ?
  `)
  return stmt.run(id)
}

// Вспомогательная функция для преобразования camelCase в snake_case
function snakeCaseField(field: string): string {
  return field.replace(/([A-Z])/g, "_$1").toLowerCase()
}

export default db

