// Порядок и названия плиток мебели в панели. Файлы и ссылки остаются с прежними
// именами (как вы их загрузили), здесь меняется только то, что видит клиент.

export type FurnitureKind =
  | "info"
  | "stool"
  | "literature"
  | "table"
  | "chair"
  | "tv"
  | "other"

export function furnitureKind(name: string): FurnitureKind {
  const n = name.toLowerCase()
  if (/\btv\b|телевиз|монитор|экран/.test(n)) return "tv"
  if (/stool|барн/.test(n)) return "stool"
  if (/chair|стул|кресл|armchair|sofa|диван/.test(n)) return "chair"
  if (/table|стол/.test(n)) return "table"
  if (/info|инфо|ресепш|reception|counter|стойк/.test(n)) return "info"
  if (/liter|брош|буклет|holder|журнал/.test(n)) return "literature"
  return "other"
}

// Порядок: Info, барные стулья, Literature, столы, стулья, остальное, ТВ в конце.
const ORDER: Record<FurnitureKind, number> = {
  info: 0,
  stool: 1,
  literature: 2,
  table: 3,
  chair: 4,
  other: 5,
  tv: 6,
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
}

export function displayName(name: string): string {
  return DISPLAY[name.trim().toLowerCase()] ?? name
}
