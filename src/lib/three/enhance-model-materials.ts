import * as THREE from "three";
import { BLOOM_LAYER } from "./bloom-layer";

// Приводит материалы модели к единому "студийному" виду: чинит стекло,
// хром/металл и обычные PBR-материалы, которые часто криво экспортируются
// из Blender (плоские нормали, отсутствующая цветовая модель sRGB, backface-culling).
// Возвращает true, если в модели реально нашлось emissive-свечение — по
// этому флагу включается (дорогой) bloom-проход, чтобы не тратить его
// впустую на моделях без светящихся элементов.
export function enhanceModelMaterials(root: THREE.Object3D): boolean {
  let hasEmissive = false;

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.material) return;

    node.castShadow = true;
    node.receiveShadow = true;

    // Если у геометрии нет нормалей (или они битые), пересчитываем их.
    // Не делаем это безусловно, чтобы не "смыть" уже корректные hard-edge нормали.
    if (!node.geometry.attributes.normal) {
      node.geometry.computeVertexNormals();
    }

    const materials = Array.isArray(node.material)
      ? node.material
      : [node.material];

    const nextMaterials = materials.map((mat) => {
      const name = mat.name?.toLowerCase() || "";
      const standardSrc = mat as THREE.MeshStandardMaterial;

      const isGlassByName =
        name.includes("glass") ||
        name.includes("стекло") ||
        name.includes("steklo");
      // GLTF, экспортированный с KHR_materials_transmission, уже приходит
      // как MeshPhysicalMaterial с transmission > 0 — доверяем этому,
      // даже если материал не назван "glass". Только этому и доверяем
      // физически точную рефракцию (thickness/ior и т.п.): она требует
      // "правильной" геометрии (замкнутый объём нужной толщины), а просто
      // названный "стекло" плоский плафон/накладка под ней может давать
      // видимые артефакты (двоение, странные блики под углом), если
      // навязать ему толстую линзу.
      const isGlassByData =
        mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0;
      // Материал назван "стекло", но в файле нет реального
      // KHR_materials_transmission — почти всегда это просто плоская
      // полупрозрачная (alphaMode: BLEND) накладка, а не линза. GLTFLoader
      // уже корректно выставил transparent/opacity из файла — трогать не
      // нужно, только починить металличность/цвет ниже (общая ветка).
      const isGlass = isGlassByData;
      const isFlatGlassByName = isGlassByName && !isGlassByData;

      // Определяем хром по имени материала — но только по словам, которые
      // однозначно означают зеркальную/хромированную отделку. "metal" /
      // "steel" / "silver" / "металл" убраны: это слова про материал-основу
      // (сталь, металл), а не про глянец — обычная белая крашеная
      // металлическая полка тоже подходит под "metal" по имени, и раньше
      // становилась зеркальным хромом. "chrome"/"хром"/"mirror"/"зеркал" —
      // однозначно про глянцевую отражающую поверхность.
      const isChrome =
        !isGlass &&
        !isFlatGlassByName &&
        (name.includes("chrome") ||
          name.includes("хром") ||
          name.includes("mirror") ||
          name.includes("зеркал"));

      // Если у "хрома"/"стекла" была своя диффузная текстура (например,
      // напечатанный на металле логотип/надпись), обязательно сохраняем
      // её — иначе текст просто пропадает при замене на новый материал.
      const originalMap = standardSrc.map ?? null;
      if (originalMap) {
        originalMap.colorSpace = THREE.SRGBColorSpace;
        originalMap.anisotropy = 8;
        originalMap.needsUpdate = true;
      }

      if (isGlass) {
        return new THREE.MeshPhysicalMaterial({
          name: mat.name,
          map: originalMap,
          color: originalMap
            ? (standardSrc.color ?? new THREE.Color(0xffffff))
            : new THREE.Color(0xffffff),
          metalness: 0,
          roughness: 0.1,
          // Тонкое листовое стекло (столешница, акрил): раньше стояло thickness 0.4
          // и DoubleSide - дальняя грань листа рефрактилась второй раз, и казалось,
          // что стекло двойное. Теперь лист считается тонким, видна только
          // передняя грань, блик от clearcoat слабый.
          transmission: 0.92,
          thickness: 0.02,
          ior: 1.25,
          // Отражение HDRI-окружения намеренно выключено (envMapIntensity=0) —
          // иначе на стекле читается сам фон HDRI (например, гора/небо),
          // что выглядит чужеродно. Блики от прямых источников света
          // (не завязаны на envMap) при этом остаются.
          envMapIntensity: 0,
          clearcoat: 0.25,
          clearcoatRoughness: 0.05,
          transparent: true,
          opacity: 1,
          side: THREE.FrontSide,
          depthWrite: false,
        });
      }

      if (isChrome) {
        return new THREE.MeshPhysicalMaterial({
          name: mat.name,
          map: originalMap,
          color: originalMap
            ? (standardSrc.color ?? new THREE.Color(0xffffff))
            : new THREE.Color(0xffffff),
          metalness: 1,
          roughness: 0.1,
          envMapIntensity: 1.6,
          clearcoat: 0.5,
          clearcoatRoughness: 0.15,
          side: THREE.DoubleSide,
        });
      }

      const standard = standardSrc;

      // .map уже приведён к sRGB выше (переменная originalMap).
      // Свечение (emissive) не трогаем — если оно задано в модели (экраны,
      // индикаторы, неон), оно должно остаться видимым как есть; чиним
      // только цветовое пространство текстуры свечения.
      if (standard.emissiveMap) {
        standard.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }
      // Но саму силу свечения ограничиваем сверху: некоторые экспорты
      // (KHR_materials_emissive_strength) задают огромный множитель —
      // даже без bloom это уже белое выжженное пятно, а с bloom поверх
      // становится совсем нечитаемым ("режет глаза"). Не гасим свечение
      // полностью, просто не даём ему быть настолько ярче, чем нужно.
      if (standard.emissiveIntensity > 2) {
        standard.emissiveIntensity = 5;
      }

      standard.side = THREE.DoubleSide;
      standard.flatShading = false;
      // Плоские "стеклянные" накладки (alphaMode: BLEND, без реального
      // transmission) — GLTFLoader уже корректно выставил transparent/
      // opacity из файла, форсить opacity=1 сюда нельзя, иначе стекло
      // становится непрозрачным.
      if (!isFlatGlassByName) {
        standard.transparent = false;
        standard.opacity = 1;
      }
      if ("envMapIntensity" in standard) standard.envMapIntensity = 0.7;
      // Многие glTF-экспортёры не пишут metallicFactor в файл вообще, а по
      // спецификации отсутствующее значение по умолчанию = 1.0 (то есть
      // "полный металл"!). Именно из-за этого обычные крашеные панели без
      // явного metallicFactor грузились как металл и блестели — roughness
      // тут ни при чём, дело было в metalness. Поэтому для всего, что не
      // распознано явно как хром/зеркало по имени, металличность
      // принудительно отключаем: настоящий блеск/отражение остаётся только
      // там, где материал так и назван (хром, зеркало) — например, на
      // ножках стульев/столов, если они хромированные.
      standard.metalness = 0;
      // Плоское "стекло" не приглушаем до матового порога — оно и должно
      // быть глянцевым (даёт лёгкий блик), просто без физической рефракции.
      standard.roughness = isFlatGlassByName
        ? (standard.roughness ?? 0.1)
        : Math.max(standard.roughness ?? 0.5, 0.4);
      standard.needsUpdate = true;
      return standard;
    });

    node.material = Array.isArray(node.material)
      ? nextMaterials
      : nextMaterials[0];

    // Помечаем меш для селективного bloom, только если у него реально есть
    // свечение (emissive задан в самой модели) — просто ярко освещённые
    // светлые поверхности слоем не помечаются и не будут "гало"-эффекта.
    const hasRealEmissive = nextMaterials.some(
      (m) =>
        m instanceof THREE.MeshStandardMaterial &&
        m.emissive &&
        m.emissive.getHex() !== 0x000000
    );
    if (hasRealEmissive) {
      node.layers.enable(BLOOM_LAYER);
      hasEmissive = true;
    }
  });

  return hasEmissive;
}
