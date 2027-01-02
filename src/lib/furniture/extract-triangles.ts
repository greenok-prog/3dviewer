import * as THREE from "three"

// Достаёт треугольники всех видимых мешей в «модельных единицах» — то есть в
// системе координат самого GLB, без масштаба и сдвига, которые сайт применяет
// к корню модели. Именно в ней считается расстановка мебели.
export function extractTriangles(root: THREE.Object3D): Float32Array {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  const meshes: { mesh: THREE.Mesh; m: THREE.Matrix4 }[] = []
  let total = 0

  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh || !mesh.visible || (mesh as THREE.InstancedMesh).isInstancedMesh) return
    const pos = mesh.geometry?.attributes?.position
    if (!pos) return
    const count = mesh.geometry.index ? mesh.geometry.index.count : pos.count
    total += Math.floor(count / 3)
    meshes.push({ mesh, m: inv.clone().multiply(mesh.matrixWorld) })
  })

  const out = new Float32Array(total * 9)
  const v = new THREE.Vector3()
  let o = 0
  for (const { mesh, m } of meshes) {
    const geo = mesh.geometry
    const pos = geo.attributes.position
    const idx = geo.index
    const count = idx ? idx.count : pos.count
    for (let i = 0; i + 2 < count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getX(i + k) : i + k
        v.fromBufferAttribute(pos, vi).applyMatrix4(m)
        out[o++] = v.x
        out[o++] = v.y
        out[o++] = v.z
      }
    }
  }
  return out
}

const CARPET_RE = /ков[её]р|carpet/i
// Ковёр стенда не больше этой площади (по габаритам в плане): большое «Ковер светлый»
// под всей площадкой — это пол павильона, а не ковёр стенда.
const CARPET_MAX_AREA = 30

/**
 * Треугольники ковра стенда: меши, у которых в названии материала есть «ковер»
 * (carpet). Если цвет ковра потом поменяют на другой («Ковер красный»), он
 * найдётся так же. Возвращает null, если ковра в базе нет.
 */
export function extractCarpetTriangles(root: THREE.Object3D): Float32Array | null {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  const groups = new Map<string, { tris: number[]; min: [number, number]; max: [number, number] }>()
  const v = new THREE.Vector3()

  // В новых файлах ковёр стенда лежит отдельной частью «… (carpet)»: берём только её.
  let explicit = false
  root.traverse((n) => {
    if ((n as THREE.Mesh).isMesh && /\(carpet\)$/.test(n.name)) explicit = true
  })

  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    const name = mat?.name ?? ""
    if (explicit ? !/\(carpet\)$/.test(node.name) : !CARPET_RE.test(name)) return
    const pos = mesh.geometry?.attributes?.position
    if (!pos) return
    const idx = mesh.geometry.index
    const count = idx ? idx.count : pos.count
    const m = inv.clone().multiply(mesh.matrixWorld)
    const g = groups.get(name) ?? { tris: [], min: [Infinity, Infinity], max: [-Infinity, -Infinity] }
    for (let i = 0; i + 2 < count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getX(i + k) : i + k
        v.fromBufferAttribute(pos, vi).applyMatrix4(m)
        g.tris.push(v.x, v.y, v.z)
        if (v.x < g.min[0]) g.min[0] = v.x
        if (v.x > g.max[0]) g.max[0] = v.x
        if (v.z < g.min[1]) g.min[1] = v.z
        if (v.z > g.max[1]) g.max[1] = v.z
      }
    }
    groups.set(name, g)
  })

  const keep: number[] = []
  for (const g of groups.values()) {
    const area = (g.max[0] - g.min[0]) * (g.max[1] - g.min[1])
    if (area > 0 && (explicit || area <= CARPET_MAX_AREA)) for (const x of g.tris) keep.push(x)
  }
  return keep.length > 0 ? new Float32Array(keep) : null
}
