// Порядок отображения площадок стендов.
//
// 1) по площади (м²) по возрастанию: 3x3, 4x3, 5x3, 4x4 ...
// 2) внутри одной площади: corner left → inline → corner right → peninsula
// 3) всё, что не подошло под шаблон, идёт в конец и сортируется по алфавиту.
//
// Название площадки задаётся в админке вручную, например "3x3 corner left".
// Размер и тип берутся из самого названия, поэтому регистр, лишние пробелы
// и русская "х" вместо латинской "x" не мешают.

const TYPE_ORDER = ["corner left", "inline", "corner right", "peninsula"]

function normalize(size: string): string {
  return size
    .toLowerCase()
    .replace(/[\u0445\u0425]/g, "x") // кириллическая х → латинская x
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function parse(size: string) {
  const s = normalize(size)
  const m = s.match(/^(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*(.*)$/)
  if (!m) return { w: Infinity, h: Infinity, type: s, rank: TYPE_ORDER.length }
  const w = parseFloat(m[1].replace(",", "."))
  const h = parseFloat(m[2].replace(",", "."))
  const type = m[3].trim()
  const idx = TYPE_ORDER.indexOf(type)
  return { w, h, type, rank: idx === -1 ? TYPE_ORDER.length : idx }
}

export interface AreaLike {
  size: string
  sqm?: number
}

export function compareAreas(a: AreaLike, b: AreaLike): number {
  const pa = parse(a.size)
  const pb = parse(b.size)

  const sqmA = a.sqm ?? pa.w * pa.h
  const sqmB = b.sqm ?? pb.w * pb.h
  if (sqmA !== sqmB) return sqmA - sqmB

  // одинаковая площадь (например 4x3 и 6x2): меньшая сторона первой
  const minA = Math.min(pa.w, pa.h)
  const minB = Math.min(pb.w, pb.h)
  if (minA !== minB) return minA - minB

  if (pa.rank !== pb.rank) return pa.rank - pb.rank
  return a.size.localeCompare(b.size)
}

export function sortAreas<T extends AreaLike>(areas: T[]): T[] {
  return [...areas].sort(compareAreas)
}

// Для списков, где есть только строки названий.
export function compareAreaStrings(a: string, b: string): number {
  return compareAreas({ size: a }, { size: b })
}
