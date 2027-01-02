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
  | "other"

export function furnitureKind(name: string): FurnitureKind {
  const n = name.toLowerCase()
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
  "glass coffe table": "Glass coffe table round",
  "glass coffe table rect": "Glass coffe table",
}

export function displayName(name: string): string {
  return DISPLAY[name.trim().toLowerCase()] ?? name
}
