import * as THREE from "three";

export function fixGLTFMaterials(
  root: THREE.Object3D,
  renderer?: THREE.WebGLRenderer
) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    obj.castShadow = true;
    obj.receiveShadow = true;

    const materials = Array.isArray(obj.material)
      ? obj.material
      : [obj.material];

    materials.forEach((mat: any) => {
      if (!mat) return;

      // -------------------------
      // 1️⃣ COLOR SPACE FIX (самое важное)
      // -------------------------
      if (mat.map) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
        mat.map.anisotropy = 8;
        mat.map.needsUpdate = true;
      }

      if (mat.emissiveMap) {
        mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }

      // -------------------------
      // 2️⃣ PBR NORMALIZATION
      // -------------------------
      if (mat instanceof THREE.MeshStandardMaterial ||
          mat instanceof THREE.MeshPhysicalMaterial) {

        mat.envMapIntensity ??= 1.2;

        if (mat.roughness === undefined) mat.roughness = 0.7;
        if (mat.metalness === undefined) mat.metalness = 0;

        // Blender часто экспортирует слишком тёмные материалы
        if (mat.color && mat.color.r < 0.02 &&
            mat.color.g < 0.02 &&
            mat.color.b < 0.02) {
          mat.color.setRGB(1, 1, 1);
        }
      }

      // -------------------------
      // 3️⃣ GLASS AUTO FIX
      // -------------------------
      const name = mat.name?.toLowerCase?.() || "";

      if (
        name.includes("glass") ||
        name.includes("steklo") ||
        name.includes("стекло")
      ) {
        mat.transparent = true;
        mat.opacity = 0.15;
        mat.transmission = 1;
        mat.roughness = 0;
        mat.metalness = 0;
        mat.ior = 1.1;
        mat.depthWrite = false;
      }

      // -------------------------
      // 4️⃣ DOUBLE SIDE FIX
      // -------------------------
      // Blender часто экспортирует flipped normals
      mat.side = THREE.DoubleSide;

      // -------------------------
      // 5️⃣ NORMAL MAP FIX
      // -------------------------
      if (mat.normalMap) {
        mat.normalScale = new THREE.Vector2(1, 1);
      }

      mat.needsUpdate = true;
    });

    // -------------------------
    // 6️⃣ GEOMETRY FIX
    // -------------------------
    obj.geometry.computeVertexNormals();
  });

  // -------------------------
  // 7️⃣ HDR ENVIRONMENT UPDATE
  // -------------------------
  if (renderer) {
    renderer.compile(root, new THREE.PerspectiveCamera());
  }
}