// Порядок и названия плиток мебели в панели. Файлы и ссылки остаются с прежними
// именами (как вы их загрузили), здесь меняется только то, что видит клиент.

export type FurnitureKind =
  | "info"
  | "stool"
  | "literature"
  | "sofa"
  | "coffee"
  | "table"
  | "chair"
  | "tv"
  | "carpet"
  | "other"

export function furnitureKind(name: string): FurnitureKind {
  const n = name.toLowerCase()
  if (isCarpetName(name)) return "carpet"
  if (/\btv\b|телевиз|монитор|экран/.test(n)) return "tv"
  if (/stool|барн/.test(n)) return "stool"
  if (/sofa|диван|couch/.test(n)) return "sofa"
  if (/chair|стул|кресл|armchair/.test(n)) return "chair"
  if (/coffe|журнал/.test(n)) return "coffee"
  if (/table|стол/.test(n)) return "table"
  if (/info|инфо|ресепш|reception|counter|стойк/.test(n)) return "info"
  if (/liter|брош|буклет|holder/.test(n)) return "literature"
  return "other"
}

// Порядок: Info, барные стулья, Literature, диваны, столы, журнальные столы, стулья,
// остальное, ТВ в конце.
const ORDER: Record<FurnitureKind, number> = {
  info: 0,
  stool: 1,
  literature: 2,
  sofa: 3,
  table: 4,
  coffee: 5,
  chair: 6,
  other: 7,
  tv: 8,
  carpet: 9,
}

export function sortFurnitureNames(names: string[]): string[] {
  return names
    .map((n, i) => ({ n, i, o: ORDER[furnitureKind(n)] }))
    .sort((a, b) => a.o - b.o || a.i - b.i)
    .map((x) => x.n)
}

// Названия для клиента. Остальные показываются как есть.
const DISPLAY: Record<string, string> = {
  info: "Infocounter",
  literature: "Literature holder",
  // файлы на сервере названы иначе: прямоугольный стол загружен как «… rect»,
  // круглый — без приписки. Клиент видит: без приписки = прямоугольный.
  "carpet light grey": "Light grey",
  "carpet red": "Red",
  "carpet blue": "Blue",
  "carpet green": "Green",
  "glass coffe table": "Glass coffe table round",
  "glass coffe table rect": "Glass coffe table",
}

export function displayName(name: string): string {
  return DISPLAY[name.trim().toLowerCase()] ?? name
}

// Ковры — не мебель: это варианты цвета пола стенда (отдельный выбор внизу панели).
export function isCarpetName(name: string): boolean {
  return /^carpet\b|ковер|ковёр|ковролан/i.test(name.trim())
}

// Цвета ковра в порядке показа. Тёмно-серый — ковёр из базы стенда (id пустой).
export const CARPET_DEFAULT = ""
const CARPET_ORDER = ["light", "red", "blue", "green"]
const SWATCH: Record<string, string> = {
  dark: "#4b4b4b",
  light: "#c9c9c9",
  red: "#c0392b",
  blue: "#2f6fd6",
  green: "#2e9d4f",
}
export function carpetKey(category: string): string {
  const n = category.toLowerCase()
  if (/red|красн/.test(n)) return "red"
  if (/blue|син/.test(n)) return "blue"
  if (/green|зел[её]н/.test(n)) return "green"
  if (/light|светл/.test(n)) return "light"
  return "dark"
}
export function carpetSwatch(category: string): string {
  return SWATCH[carpetKey(category)] ?? SWATCH.dark
}
export function sortCarpets(names: string[]): string[] {
  return [...names].sort(
    (a, b) => CARPET_ORDER.indexOf(carpetKey(a)) - CARPET_ORDER.indexOf(carpetKey(b))
  )
}
export const DARK_CARPET_SWATCH = SWATCH.dark
