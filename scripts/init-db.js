const Database = require("better-sqlite3")
const fs = require("fs")
const path = require("path")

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

// Проверяем, что база данных инициализирована
try {
  const count = db.prepare("SELECT COUNT(*) as count FROM models").get()
  console.log(`База данных инициализирована. Количество моделей: ${count.count}`)
} catch (error) {
  console.error("Ошибка при проверке базы данных:", error)
}

// Создаем необходимые директории
const dirs = [
  path.join(process.cwd(), "data"),
  path.join(process.cwd(), "public", "uploads"),
  path.join(process.cwd(), "public", "uploads", "models"),
  path.join(process.cwd(), "tmp"),
]

dirs.forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
    console.log(`Создана директория: ${dir}`)
  }
})

console.log("Инициализация завершена.")

