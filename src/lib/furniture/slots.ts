import { ROT_STEPS } from "./placement"

export interface Slot {
  x: number
  z: number
  yaw: number // градусы, как в Archicad / three.js (вокруг оси Y)
}

/**
 * Места для копий предмета, заданные в самом GLB (например, 4 стула вокруг стола).
 * Слот — положение исходной точки предмета и его поворот. Файл содержит копию №1
 * (слот 0), поэтому для остальных считаем, где окажется центр габарита предмета
 * после переноса и поворота относительно слота 0.
 * Возвращает положение центра и индекс поворота (шаг 30°).
 */
export function slotPoses(
  cx: number,
  cz: number,
  slots: Slot[]
): { x: number; z: number; rotIdx: number }[] {
  if (slots.length === 0) return []
  const o0 = slots[0]
  const vx = cx - o0.x
  const vz = cz - o0.z
  return slots.map((s) => {
    const d = ((s.yaw - o0.yaw) * Math.PI) / 180
    const c = Math.cos(d)
    const sn = Math.sin(d)
    const rx = vx * c + vz * sn
    const rz = -vx * sn + vz * c
    const rotIdx =
      ((Math.round(((s.yaw - o0.yaw) / 360) * ROT_STEPS) % ROT_STEPS) + ROT_STEPS) %
      ROT_STEPS
    return { x: s.x + rx, z: s.z + rz, rotIdx }
  })
}
