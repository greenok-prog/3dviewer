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
