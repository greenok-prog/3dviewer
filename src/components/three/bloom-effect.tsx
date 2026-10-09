"use client";

import { useEffect, useMemo, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { BLOOM_LAYER } from "@/lib/three/bloom-layer";

const bloomLayer = new THREE.Layers();
bloomLayer.set(BLOOM_LAYER);
const BLACK = new THREE.Color(0x000000);
const darkMaterial = new THREE.MeshBasicMaterial({ color: BLACK });

const mixShader = {
  uniforms: {
    baseTexture: { value: null as THREE.Texture | null },
    bloomTexture: { value: null as THREE.Texture | null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D baseTexture;
    uniform sampler2D bloomTexture;
    varying vec2 vUv;
    void main() {
      // Ореол добавляется не 1:1, а с весом — иначе он выжигает белым сам
      // исходный (уже эмиссивный) рисунок вместо того, чтобы мягко его
      // подсвечивать.
      gl_FragColor = texture2D(baseTexture, vUv) + 0.6 * texture2D(bloomTexture, vUv);
    }
  `,
};

// Селективный bloom: "светится" только то, что помечено BLOOM_LAYER
// (реально emissive-материалы, см. enhance-model-materials.ts), а не всё,
// что попало в кадр ярким — иначе просто ярко освещённые светлые
// поверхности (например белая модель под студийным светом) засвечивали бы
// всю картинку целиком. Техника: рендерим сцену дважды — один раз только
// bloom-слой (остальное закрашено чёрным) через размывающий UnrealBloomPass,
// второй раз обычную сцену целиком, и складываем оба результата.
export default function BloomEffect() {
  const { gl, scene, camera, size } = useThree();
  // Список затемнённых на текущий кадр мешей — храним сами объекты, а не
  // uuid, чтобы восстанавливать материалы прямым проходом по списку, без
  // второго полного scene.traverse() (дорого на тяжёлых сценах при
  // непрерывном вращении/зуме).
  const darkened = useRef<
    { obj: THREE.Mesh; material: THREE.Material | THREE.Material[] }[]
  >([]);

  const { bloomComposer, finalComposer } = useMemo(() => {
    const renderScene = new RenderPass(scene, camera);

    // Блюр-проходы UnrealBloomPass — самая дорогая часть эффекта, а результат
    // всё равно размыт, поэтому считаем его в половинном разрешении
    // (см. setSize ниже) — визуально незаметно, а нагрузка на кадр при
    // вращении/зуме падает в разы.
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width / 2, size.height / 2),
      0.25, // strength — сила свечения (было 0.5 — резало глаза на реальных emissive-моделях)
      0.2, // radius — размытие ореола (поменьше, чтобы не "съедало" цвет самого рисунка)
      0 // threshold=0: на этом проходе всё, что не в bloom-слое, уже чёрное
    );

    const bloomComposer = new EffectComposer(gl);
    bloomComposer.renderToScreen = false;
    bloomComposer.addPass(renderScene);
    bloomComposer.addPass(bloomPass);

    const mixPass = new ShaderPass(
      new THREE.ShaderMaterial({
        uniforms: {
          baseTexture: { value: null },
          bloomTexture: { value: bloomComposer.renderTarget2.texture },
        },
        vertexShader: mixShader.vertexShader,
        fragmentShader: mixShader.fragmentShader,
      }),
      "baseTexture"
    );

    const finalComposer = new EffectComposer(gl);
    finalComposer.addPass(renderScene);
    finalComposer.addPass(mixPass);
    finalComposer.addPass(new OutputPass());

    return { bloomComposer, finalComposer };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera]);

  useEffect(() => {
    const bw = Math.max(1, Math.floor(size.width / 2));
    const bh = Math.max(1, Math.floor(size.height / 2));
    bloomComposer.setSize(bw, bh);
    finalComposer.setSize(size.width, size.height);
  }, [bloomComposer, finalComposer, size.width, size.height]);

  useEffect(() => {
    return () => {
      bloomComposer.dispose();
      finalComposer.dispose();
    };
  }, [bloomComposer, finalComposer]);

  useFrame(() => {
    const list = darkened.current;

    // 1) Затемняем всё, что не на bloom-слое, и рендерим только "светящееся".
    scene.traverse((obj) => {
      if (
        (obj as THREE.Mesh).isMesh &&
        bloomLayer.test(obj.layers) === false
      ) {
        const mesh = obj as THREE.Mesh;
        list.push({ obj: mesh, material: mesh.material });
        mesh.material = darkMaterial;
      }
    });
    bloomComposer.render();

    // 2) Возвращаем настоящие материалы (без повторного traverse) и рендерим
    // обычную сцену + накладываем bloom.
    for (let i = 0; i < list.length; i++) {
      list[i].obj.material = list[i].material;
    }
    list.length = 0;
    finalComposer.render();
  }, 1);

  return null;
}
