// Логика расстановки мебели на полу стенда. Здесь нет three.js: на входе
// обычные числа, поэтому код можно проверять отдельно от сцены.
//
// Все координаты — в «единицах модели» (метры, как в GLB из Archicad), до
// масштабирования, которое сайт применяет для красоты. X и Z — плоскость пола,
// Y — вверх (как в glTF).
//
// Идея: по треугольникам базового стенда строится карта занятых клеток пола
// (стены, стойки, всё, что торчит над полом в диапазоне высот человека).
// Мебель — повёрнутый прямоугольник. Её можно поставить, если она целиком
// внутри пола стенда, не задевает занятые клетки и не пересекает другую мебель.

export const CELL = 0.05 // размер клетки карты, м
export const TUCK = 0.2 // насколько стул может заходить под стол, м
export const CLEARANCE = 0.03 // зазор между предметами и до стен, м
export const ROT_STEP = Math.PI / 6 // шаг поворота: 30°
export const ROT_STEPS = 12

// Диапазон высот над полом, в котором объекты базы считаются препятствиями.
const OBSTACLE_FROM = 0.08
const OBSTACLE_TO = 2.0

export interface Bounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface Footprint {
  floorY: number
  bounds: Bounds
  ox: number
  oz: number
  nx: number
  nz: number
  blocked: Uint8Array
  // Клетки ковра стенда (если в базе найден ковёр). Мебель можно ставить
  // только на ковёр; без него действует общая граница сцены.
  carpet?: Uint8Array
}

// Повёрнутый прямоугольник мебели. rot — угол вокруг оси Y, как у three.js
// (object.rotation.y): локальная точка (lx, lz) → мир:
//   x + lx*cos + lz*sin,  z - lx*sin + lz*cos
export interface Box {
  x: number
  z: number
  rot: number
  hx: number
  hz: number
  // Навесной предмет (телевизор): висит на стене, поэтому не стоит на полу.
  // wall - карта препятствий на высоте самого предмета (стены), строится
  // функцией buildBandMap. Такой предмет можно поставить только вплотную к стене
  // достаточной ширины, а предметы на полу ему не мешают.
  hang?: boolean
  wall?: Uint8Array
  // С какой стороны тонкой оси (в локальных координатах предмета, -1 или +1)
  // у навесного предмета стена. Определяется по тому, как он стоит в файле.
  back?: 1 | -1
  /** стул/стол: стул можно немного задвинуть под стол */
  k?: 'chair' | 'table'
}

export function rotFromIndex(i: number): number {
  return (((i % ROT_STEPS) + ROT_STEPS) % ROT_STEPS) * ROT_STEP
}

function markBand(
  tris: Float32Array | number[],
  blocked: Uint8Array,
  ox: number,
  oz: number,
  nx: number,
  nz: number,
  yFrom: number,
  yTo: number
) {
  const n = Math.floor(tris.length / 9)
  const step = CELL * 0.5
  for (let t = 0; t < n; t++) {
    const o = t * 9
    const y0 = tris[o + 1], y1 = tris[o + 4], y2 = tris[o + 7]
    const lo = Math.min(y0, y1, y2)
    const hi = Math.max(y0, y1, y2)
    if (hi < yFrom || lo > yTo) continue

    const x0 = tris[o], z0 = tris[o + 2]
    const x1 = tris[o + 3], z1 = tris[o + 5]
    const x2 = tris[o + 6], z2 = tris[o + 8]
    const e = Math.max(
      Math.hypot(x1 - x0, y1 - y0, z1 - z0),
      Math.hypot(x2 - x1, y2 - y1, z2 - z1),
      Math.hypot(x0 - x2, y0 - y2, z0 - z2)
    )
    const N = Math.min(400, Math.max(1, Math.ceil(e / step)))
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N - i; j++) {
        const u = i / N
        const v = j / N
        const w = 1 - u - v
        const py = u * y0 + v * y1 + w * y2
        if (py < yFrom || py > yTo) continue
        const px = u * x0 + v * x1 + w * x2
        const pz = u * z0 + v * z1 + w * z2
        const cx = Math.floor((px - ox) / CELL)
        const cz = Math.floor((pz - oz) / CELL)
        if (cx >= 0 && cx < nx && cz >= 0 && cz < nz) blocked[cz * nx + cx] = 1
      }
    }
  }
}

/** Карта стен на заданной высоте (для навесных предметов). Та же сетка, что у fp.blocked. */
export function buildBandMap(
  tris: Float32Array | number[],
  fp: Footprint,
  yFrom: number,
  yTo: number
): Uint8Array {
  const blocked = new Uint8Array(fp.nx * fp.nz)
  markBand(tris, blocked, fp.ox, fp.oz, fp.nx, fp.nz, yFrom, yTo)
  return blocked
}

/** Добавляет в карту пола ковёр: треугольники ковра растеризуются на ту же сетку. */
export function withCarpet(fp: Footprint, carpetTris: Float32Array | number[]): Footprint {
  const carpet = new Uint8Array(fp.nx * fp.nz)
  markBand(carpetTris, carpet, fp.ox, fp.oz, fp.nx, fp.nz, -1e9, 1e9)
  let n = 0
  for (const v of carpet) n += v
  return n > 0 ? { ...fp, carpet } : fp
}

function onCarpet(fp: Footprint, px: number, pz: number): boolean {
  if (!fp.carpet) return true
  const ix = Math.floor((px - fp.ox) / CELL)
  const iz = Math.floor((pz - fp.oz) / CELL)
  if (ix < 0 || ix >= fp.nx || iz < 0 || iz >= fp.nz) return false
  return fp.carpet[iz * fp.nx + ix] === 1
}

// ---------------------------------------------------------------- footprint

/**
 * tris — плоский массив координат треугольников в модельных единицах,
 * по 9 чисел на треугольник (x0 y0 z0 x1 y1 z1 x2 y2 z2).
 */
export function buildFootprint(tris: Float32Array | number[]): Footprint | null {
  const n = Math.floor(tris.length / 9)
  if (n === 0) return null

  let minX = Infinity, maxX = -Infinity
  let minY = Infinity, maxY = -Infinity
  let minZ = Infinity, maxZ = -Infinity
  for (let i = 0; i < tris.length; i += 3) {
    const x = tris[i], y = tris[i + 1], z = tris[i + 2]
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  if (!isFinite(minX) || !isFinite(minY) || !isFinite(minZ)) return null

  // ---- 1. Уровень пола: самая большая по площади горизонтальная
  // поверхность, смотрящая вверх, в нижних 40 см модели (пол/подиум/ковёр).
  const BIN = 0.01
  const areaByBin = new Map<number, number>()
  const upFacingFlat: number[] = [] // индексы подходящих треугольников
  for (let t = 0; t < n; t++) {
    const o = t * 9
    const ax = tris[o + 3] - tris[o], ay = tris[o + 4] - tris[o + 1], az = tris[o + 5] - tris[o + 2]
    const bx = tris[o + 6] - tris[o], by = tris[o + 7] - tris[o + 1], bz = tris[o + 8] - tris[o + 2]
    const cx = ay * bz - az * by
    const cy = az * bx - ax * bz
    const cz = ax * by - ay * bx
    const len = Math.sqrt(cx * cx + cy * cy + cz * cz)
    if (len < 1e-9) continue
    if (cy / len < 0.9) continue
    const y0 = tris[o + 1], y1 = tris[o + 4], y2 = tris[o + 7]
    if (Math.max(y0, y1, y2) - Math.min(y0, y1, y2) > 0.01) continue
    const y = (y0 + y1 + y2) / 3
    if (y > minY + 0.4) continue
    const key = Math.floor(y / BIN)
    areaByBin.set(key, (areaByBin.get(key) ?? 0) + len / 2)
    upFacingFlat.push(t)
  }

  let floorY = minY
  let floorRect: Bounds | null = null
  let floorArea = 0
  if (areaByBin.size > 0) {
    let bestKey = 0
    let bestScore = -1
    for (const [k, a] of areaByBin) {
      // соседние ячейки складываем: пол на границе ячеек не должен «делиться»
      const score = a + (areaByBin.get(k - 1) ?? 0) + (areaByBin.get(k + 1) ?? 0)
      if (score > bestScore) {
        bestScore = score
        bestKey = k
      }
    }
    let sumY = 0
    let sumA = 0
    let rx0 = Infinity, rx1 = -Infinity, rz0 = Infinity, rz1 = -Infinity
    for (const t of upFacingFlat) {
      const o = t * 9
      const y = (tris[o + 1] + tris[o + 4] + tris[o + 7]) / 3
      const key = Math.floor(y / BIN)
      if (key < bestKey - 1 || key > bestKey + 1) continue
      const ax = tris[o + 3] - tris[o], az = tris[o + 5] - tris[o + 2]
      const bx = tris[o + 6] - tris[o], bz = tris[o + 8] - tris[o + 2]
      const area = Math.abs(ax * bz - az * bx) / 2
      sumY += y * area
      sumA += area
      for (let k = 0; k < 9; k += 3) {
        const x = tris[o + k], z = tris[o + k + 2]
        if (x < rx0) rx0 = x
        if (x > rx1) rx1 = x
        if (z < rz0) rz0 = z
        if (z > rz1) rz1 = z
      }
    }
    if (sumA > 0) {
      floorY = sumY / sumA
      floorArea = sumA
      floorRect = { minX: rx0, maxX: rx1, minZ: rz0, maxZ: rz1 }
    }
  }

  const bboxArea = (maxX - minX) * (maxZ - minZ)
  const bounds: Bounds =
    floorRect && floorArea >= 0.25 * bboxArea
      ? floorRect
      : { minX, maxX, minZ, maxZ }

  // ---- 2. Карта препятствий
  const PAD = 0.25
  const ox = bounds.minX - PAD
  const oz = bounds.minZ - PAD
  const nx = Math.max(1, Math.ceil((bounds.maxX - bounds.minX + 2 * PAD) / CELL))
  const nz = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ + 2 * PAD) / CELL))
  const blocked = new Uint8Array(nx * nz)

  markBand(tris, blocked, ox, oz, nx, nz, floorY + OBSTACLE_FROM, floorY + OBSTACLE_TO)

  return { floorY, bounds, ox, oz, nx, nz, blocked }
}

// ---------------------------------------------------------------- проверки

function corners(b: Box): [number, number][] {
  const c = Math.cos(b.rot)
  const s = Math.sin(b.rot)
  const out: [number, number][] = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * b.hx
      const lz = sz * b.hz
      out.push([b.x + lx * c + lz * s, b.z - lx * s + lz * c])
    }
  }
  return out
}

function overlapBoxes(a: Box, b: Box, gap: number): boolean {
  const ahx = a.hx + gap / 2, ahz = a.hz + gap / 2
  const bhx = b.hx + gap / 2, bhz = b.hz + gap / 2
  const ac = Math.cos(a.rot), as = Math.sin(a.rot)
  const bc = Math.cos(b.rot), bs = Math.sin(b.rot)
  // направления локальных осей X и Z в мире
  const axes: [number, number][] = [
    [ac, -as], [as, ac],
    [bc, -bs], [bs, bc],
  ]
  const dx = b.x - a.x
  const dz = b.z - a.z
  for (const [ux, uz] of axes) {
    const rA =
      ahx * Math.abs(ux * ac + uz * -as) + ahz * Math.abs(ux * as + uz * ac)
    const rB =
      bhx * Math.abs(ux * bc + uz * -bs) + bhz * Math.abs(ux * bs + uz * bc)
    if (Math.abs(dx * ux + dz * uz) > rA + rB) return false // нашли разделяющую ось
  }
  return true
}

/** Можно ли поставить предмет: внутри пола, не в стене, не на другом предмете. */
/**
 * lenient: «место из Archicad». Предмет, который вы поставили у самой стены в
 * проекте, считается стоящим правильно: зазор до стен не требуем (стену можно
 * задевать на пару сантиметров). Ковёр и другие предметы проверяются так же.
 */
export function isFree(
  fp: Footprint,
  box: Box,
  others: Box[] = [],
  lenient = false
): boolean {
  const pts = corners(box)
  const { bounds } = fp
  const margin = box.hang || lenient ? 0 : CLEARANCE
  for (const [px, pz] of pts) {
    if (
      px < bounds.minX + margin ||
      px > bounds.maxX - margin ||
      pz < bounds.minZ + margin ||
      pz > bounds.maxZ - margin
    )
      return false
  }

  // Только в пределах ковра стенда
  if (fp.carpet && !box.hang) {
    for (const [px, pz] of pts) if (!onCarpet(fp, px, pz)) return false
  }

  const map = box.hang && box.wall ? box.wall : fp.blocked
  const inflate = box.hang ? 0 : lenient ? -0.03 : CLEARANCE + CELL * 0.5
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const [px, pz] of pts) {
    if (px < x0) x0 = px
    if (px > x1) x1 = px
    if (pz < z0) z0 = pz
    if (pz > z1) z1 = pz
  }
  const cx0 = Math.max(0, Math.floor((x0 - inflate - fp.ox) / CELL))
  const cx1 = Math.min(fp.nx - 1, Math.floor((x1 + inflate - fp.ox) / CELL))
  const cz0 = Math.max(0, Math.floor((z0 - inflate - fp.oz) / CELL))
  const cz1 = Math.min(fp.nz - 1, Math.floor((z1 + inflate - fp.oz) / CELL))
  // у навесного предмета «толщину» почти не учитываем: он висит вплотную к стене
  const thinIsX = box.hx <= box.hz
  const ehx = box.hang && thinIsX ? Math.min(box.hx, 0.01) : box.hx
  const ehz = box.hang && !thinIsX ? Math.min(box.hz, 0.01) : box.hz
  const c = Math.cos(box.rot)
  const s = Math.sin(box.rot)
  for (let iz = cz0; iz <= cz1; iz++) {
    for (let ix = cx0; ix <= cx1; ix++) {
      if (!map[iz * fp.nx + ix]) continue
      const dx = fp.ox + (ix + 0.5) * CELL - box.x
      const dz = fp.oz + (iz + 0.5) * CELL - box.z
      const lx = dx * c - dz * s
      const lz = dx * s + dz * c
      if (Math.abs(lx) <= ehx + inflate && Math.abs(lz) <= ehz + inflate)
        return false
    }
  }
  if (fp.carpet && !box.hang) {
    for (let iz = cz0; iz <= cz1; iz++) {
      for (let ix = cx0; ix <= cx1; ix++) {
        if (fp.carpet[iz * fp.nx + ix]) continue
        const dx = fp.ox + (ix + 0.5) * CELL - box.x
        const dz = fp.oz + (iz + 0.5) * CELL - box.z
        const lx = dx * c - dz * s
        const lz = dx * s + dz * c
        if (Math.abs(lx) <= box.hx - CELL * 0.5 && Math.abs(lz) <= box.hz - CELL * 0.5)
          return false
      }
    }
  }

  // Навесной предмет: тонкой стороной (спиной) прилегает к стене по всей ширине,
  // сам висит внутри стенда (над ковром) и не дальше нескольких сантиметров от стены
  if (box.hang) {
    if (!box.wall) return false
    if (!hasWallBehind(fp, box)) return false
  }

  for (const o of others) {
    if (!!o.hang !== !!box.hang) continue // навесное и напольное друг другу не мешают
    if (box.hang) {
      // На одной стене — один навесной предмет
      if (sameWall(box, o)) return false
    }
    // стул можно придвинуть к столу: сиденье заходит под столешницу
    const tuck = box.k && o.k && box.k !== o.k
    if (overlapBoxes(box, o, tuck ? -TUCK : CLEARANCE)) return false
  }
  return true
}

// Нормаль стены у навесного предмета (мировая): тонкая локальная ось, повёрнутая на rot
function wallNormal(b: Box): [number, number] {
  const c = Math.cos(b.rot)
  const s = Math.sin(b.rot)
  return b.hx <= b.hz ? [c, -s] : [s, c]
}

/** Висят ли два навесных предмета на одной стене (параллельны и в одной плоскости). */
function sameWall(a: Box, b: Box): boolean {
  const [ax, az] = wallNormal(a)
  const [bx, bz] = wallNormal(b)
  if (Math.abs(ax * bx + az * bz) < 0.9) return false
  const d = Math.abs((a.x - b.x) * ax + (a.z - b.z) * az)
  return d < 0.3
}

/** Есть ли стена вплотную за тонкой стороной навесного предмета по всей его ширине. */
function hasWallBehind(fp: Footprint, box: Box): boolean {
  const wall = box.wall as Uint8Array
  const thinX = box.hx <= box.hz
  const half = thinX ? box.hx : box.hz // полутолщина
  const span = thinX ? box.hz : box.hx // полуширина вдоль стены
  const c = Math.cos(box.rot)
  const s = Math.sin(box.rot)
  const toWorld = (lx: number, lz: number): [number, number] => [
    box.x + lx * c + lz * s,
    box.z - lx * s + lz * c,
  ]
  const cellAt = (px: number, pz: number) => {
    const ix = Math.floor((px - fp.ox) / CELL)
    const iz = Math.floor((pz - fp.oz) / CELL)
    if (ix < 0 || ix >= fp.nx || iz < 0 || iz >= fp.nz) return false
    return wall[iz * fp.nx + ix] === 1
  }
  const samples = Math.max(3, Math.ceil((span * 2) / CELL))
  // сам предмет не должен висеть над краем ковра (то есть снаружи стенда)
  for (let k = 0; k < samples; k++) {
    const t = -span + ((k + 0.5) / samples) * span * 2
    const [px, pz] = thinX ? toWorld(0, t) : toWorld(t, 0)
    if (!onCarpet(fp, px, pz)) return false
  }
  const sides: (1 | -1)[] = box.back ? [box.back] : [-1, 1]
  for (const side of sides) {
    // лицевая сторона должна быть свободной: предмет не «внутри» стены и не лицом к ней
    let frontBlocked = 0
    for (let k = 0; k < samples; k++) {
      const t = -span + ((k + 0.5) / samples) * span * 2
      let bad = false
      // крайние отсчёты не считаем: у угла сбоку может быть соседняя стена,
      // а вот пересекать конструкцию (в том числе комнату) посередине нельзя
      const edge = k === 0 || k === samples - 1
      for (const d of edge ? [] : [0.02, 0.07, 0.12]) {
        const off = -side * (half + d)
        const [px, pz] = thinX ? toWorld(off, t) : toWorld(t, off)
        if (cellAt(px, pz) || !onCarpet(fp, px, pz)) bad = true
      }
      if (bad) frontBlocked++
    }
    if (frontBlocked > 0) continue
    let hit = 0
    for (let k = 0; k < samples; k++) {
      const t = -span + ((k + 0.5) / samples) * span * 2
      let ok = false
      for (const d of [0, 0.02, 0.04, 0.06]) {
        const off = side * (half + d)
        const [px, pz] = thinX ? toWorld(off, t) : toWorld(t, off)
        if (cellAt(px, pz)) {
          ok = true
          break
        }
      }
      if (ok) hit++
    }
    if (hit / samples >= 0.96) return true
  }
  return false
}

/**
 * Сторона навесного предмета, обращённая к стене в файле (как вы его повесили в
 * Archicad): смотрим, с какой стороны тонкой оси рядом с ним есть стена.
 */
export function detectBack(fp: Footprint, box: Box): 1 | -1 {
  const wall = box.wall
  if (!wall) return 1
  const thinX = box.hx <= box.hz
  const half = thinX ? box.hx : box.hz
  const span = thinX ? box.hz : box.hx
  const c = Math.cos(box.rot)
  const s = Math.sin(box.rot)
  const score = (side: 1 | -1) => {
    let n = 0
    const samples = Math.max(3, Math.ceil((span * 2) / CELL))
    for (let k = 0; k < samples; k++) {
      const t = -span + ((k + 0.5) / samples) * span * 2
      for (const d of [0, 0.03, 0.06, 0.1, 0.15]) {
        const off = side * (half + d)
        const [lx, lz] = thinX ? [off, t] : [t, off]
        const px = box.x + lx * c + lz * s
        const pz = box.z - lx * s + lz * c
        const ix = Math.floor((px - fp.ox) / CELL)
        const iz = Math.floor((pz - fp.oz) / CELL)
        if (ix >= 0 && ix < fp.nx && iz >= 0 && iz < fp.nz && wall[iz * fp.nx + ix]) {
          n++
          break
        }
      }
    }
    return n
  }
  return score(1) >= score(-1) ? 1 : -1
}

/**
 * Свободное место для навесного предмета на любой из четырёх стен: перебираем
 * повороты через 90° и берём ближайшее к желаемой точке.
 */
export function findHangSpot(
  fp: Footprint,
  box: Box,
  baseRotIdx: number,
  others: Box[],
  prefer: { x: number; z: number },
  maxRadius: number,
  rotates = true
): { x: number; z: number; rotIdx: number } | null {
  let best: { x: number; z: number; rotIdx: number; d: number } | null = null
  const steps = rotates ? [0, 3, 6, 9] : [0]
  for (const st of steps) {
    const rotIdx = (baseRotIdx + st) % ROT_STEPS
    const spot = findFreeSpot(
      fp,
      { ...box, rot: rotFromIndex(rotIdx) },
      others,
      prefer,
      best ? Math.min(maxRadius, best.d) : maxRadius
    )
    if (!spot) continue
    const d = Math.hypot(spot.x - prefer.x, spot.z - prefer.z)
    if (!best || d < best.d) best = { ...spot, rotIdx, d }
  }
  return best ? { x: best.x, z: best.z, rotIdx: best.rotIdx } : null
}

/** Ближайшее свободное место к желаемой точке (по кольцам вокруг неё). */
export function findFreeSpot(
  fp: Footprint,
  box: Box,
  others: Box[] = [],
  prefer?: { x: number; z: number },
  maxRadius?: number
): { x: number; z: number } | null {
  const { bounds } = fp
  const px = prefer?.x ?? (bounds.minX + bounds.maxX) / 2
  const pz = prefer?.z ?? (bounds.minZ + bounds.maxZ) / 2
  const limit =
    maxRadius ?? Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ)
  const STEP = box.hang ? 0.04 : 0.1
  for (let r = 0; r <= limit + 1e-9; r += STEP) {
    const count = r === 0 ? 1 : Math.ceil((2 * Math.PI * r) / STEP)
    for (let k = 0; k < count; k++) {
      const a = (k / count) * 2 * Math.PI
      const x = px + r * Math.cos(a)
      const z = pz + r * Math.sin(a)
      if (isFree(fp, { ...box, x, z }, others)) return { x, z }
    }
  }
  return null
}

/**
 * Перетаскивание: идём от текущего места к цели короткими шагами. Если шаг
 * упёрся — подтягиваемся вплотную к препятствию и пробуем скользить вдоль
 * него (сначала по X, потом по Z), поэтому предмет «едет» вдоль стены, а не
 * залипает и не останавливается за несколько сантиметров до неё.
 */
export function moveWithSlide(
  fp: Footprint,
  box: Box,
  targetX: number,
  targetZ: number,
  others: Box[] = []
): { x: number; z: number; blocked: boolean } {
  // Дальше всего, докуда можно дойти по прямой от (fx,fz) к (tx,tz).
  const advance = (fx: number, fz: number, tx: number, tz: number) => {
    if (isFree(fp, { ...box, x: tx, z: tz }, others)) return { x: tx, z: tz }
    let lo = 0
    let hi = 1
    for (let k = 0; k < 9; k++) {
      const mid = (lo + hi) / 2
      if (isFree(fp, { ...box, x: fx + (tx - fx) * mid, z: fz + (tz - fz) * mid }, others))
        lo = mid
      else hi = mid
    }
    return { x: fx + (tx - fx) * lo, z: fz + (tz - fz) * lo }
  }

  const dist = Math.hypot(targetX - box.x, targetZ - box.z)
  const steps = Math.max(1, Math.ceil(dist / 0.04))
  let cx = box.x
  let cz = box.z
  for (let i = 1; i <= steps; i++) {
    const px = box.x + ((targetX - box.x) * i) / steps
    const pz = box.z + ((targetZ - box.z) * i) / steps
    const p1 = advance(cx, cz, px, pz)
    if (p1.x === px && p1.z === pz) {
      cx = px
      cz = pz
      continue
    }
    const p2 = advance(p1.x, p1.z, px, p1.z)
    const p3 = advance(p2.x, p2.z, p2.x, pz)
    cx = p3.x
    cz = p3.z
  }
  const blocked = Math.hypot(cx - targetX, cz - targetZ) > 0.01
  return { x: cx, z: cz, blocked }
}
