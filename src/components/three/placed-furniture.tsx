"use client";

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { enhanceModelMaterials } from "@/lib/three/enhance-model-materials";
import { rotFromIndex } from "@/lib/furniture/placement";
import { furnitureKind } from "@/lib/furniture/catalog";

// Поле предмета (для столкновений и рамки) чуть меньше габарита модели:
// у стульев в габарит попадают разваленные ножки и спинка
const FIELD_SCALE: Record<string, number> = { chair: 0.78, stool: 0.85, table: 0.92 };

// Положение предмета: x, z — центр на полу (в единицах модели), rotIdx — поворот
// вокруг центра в шагах по 30°.
export interface Pose {
  x: number;
  z: number;
  rotIdx: number;
}

// Размеры предмета и его исходное место (там, где он стоит в самом GLB —
// то есть там, где вы его поставили в Archicad).
export interface FurnitureSize {
  hx: number; // половина ширины
  hz: number; // половина глубины
  height: number;
  cx: number; // исходный центр в плане
  cz: number;
  minY: number; // высота основания предмета
  // Места «как в Archicad» для нескольких копий (например, 4 стула вокруг стола):
  // положение исходной точки и поворот в градусах. Читаются из файла (asset.extras).
  slots?: { x: number; z: number; yaw: number }[];
}

interface Props {
  id: string;
  urls: string[];
  pose: Pose | null; // null — размеры измерены, место ещё ищется
  selected: boolean;
  blocked: boolean;
  onMeasured: (id: string, size: FurnitureSize, hasGlow: boolean) => void;
  onSelect: (id: string) => void;
  onDrag: (id: string, targetX: number, targetZ: number) => void;
  onDragEnd: (id: string) => void;
  onFail: (id: string) => void;
}

class FurnitureErrorBoundary extends Component<
  { id: string; onFail: (id: string) => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail(this.props.id);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Рамка по контуру предмета на полу: зелёная — всё хорошо, красная — предмет
// упёрся в стену или другой предмет.
function FootprintMarker({
  hx,
  hz,
  y,
  color,
}: {
  hx: number;
  hz: number;
  y: number;
  color: string;
}) {
  const line = useMemo(
    () =>
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-hx, 0.012, -hz),
        new THREE.Vector3(hx, 0.012, -hz),
        new THREE.Vector3(hx, 0.012, hz),
        new THREE.Vector3(-hx, 0.012, hz),
      ]),
    [hx, hz]
  );
  const noRaycast = useCallback(() => null, []);
  return (
    <group position={[0, y, 0]}>
      <lineLoop geometry={line} raycast={noRaycast}>
        <lineBasicMaterial color={color} />
      </lineLoop>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[hx * 2 + 0.04, hz * 2 + 0.04]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function FurnitureModel({
  id,
  urls,
  pose,
  selected,
  blocked,
  onMeasured,
  onSelect,
  onDrag,
  onDragEnd,
}: Omit<Props, "onFail">) {
  const gltfs = useGLTF(urls) as unknown as { scene: THREE.Group }[];
  const { camera, gl } = useThree();
  const controls = useThree((s) => s.controls) as unknown as {
    enabled: boolean;
  } | null;
  const groupRef = useRef<THREE.Group>(null);
  const urlKey = urls.join("|");

  // Центр предмета переносим в начало координат группы: поворот идёт вокруг
  // центра, а положение pose — это положение центра на полу. Высоту не трогаем:
  // предмет остаётся на той высоте, на какой стоит в GLB.
  const prepared = useMemo(() => {
    const wrapper = new THREE.Group();
    const box = new THREE.Box3();
    let hasGlow = false;
    for (const g of gltfs) {
      const clone = g.scene.clone(true);
      hasGlow = enhanceModelMaterials(clone) || hasGlow;
      clone.updateMatrixWorld(true);
      box.union(new THREE.Box3().setFromObject(clone, true));
      wrapper.add(clone);
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    wrapper.position.set(-center.x, 0, -center.z);
    const fieldScale = FIELD_SCALE[furnitureKind(id.slice(0, id.lastIndexOf("#")))] ?? 1;
    let slots: FurnitureSize["slots"];
    try {
      const raw = (
        gltfs[0] as unknown as {
          asset?: { extras?: { furnitureSlots?: unknown } };
        }
      )?.asset?.extras?.furnitureSlots;
      if (Array.isArray(raw)) {
        const ok = raw.filter(
          (r) =>
            r &&
            isFinite(Number(r.x)) &&
            isFinite(Number(r.z)) &&
            isFinite(Number(r.yaw))
        ) as { x: number; z: number; yaw: number }[];
        if (ok.length > 0) slots = ok;
      }
    } catch {}
    return {
      wrapper,
      hasGlow,
      size: {
        hx: (size.x / 2) * fieldScale,
        hz: (size.z / 2) * fieldScale,
        height: size.y,
        cx: center.x,
        cz: center.z,
        minY: box.min.y,
        slots,
      } as FurnitureSize,
    };
    // gltfs для одного набора адресов берутся из кэша и не меняются
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  useEffect(() => {
    onMeasured(id, prepared.size, prepared.hasGlow);
  }, [id, prepared, onMeasured]);

  // Точка под курсором на плоскости основания предмета, в координатах модели
  const floorPoint = useCallback(
    (clientX: number, clientY: number): THREE.Vector3 | null => {
      const frame = groupRef.current?.parent;
      if (!frame) return null;
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      frame.updateWorldMatrix(true, false);
      const origin = frame.localToWorld(
        new THREE.Vector3(0, prepared.size.minY, 0)
      );
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -origin.y);
      const hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(plane, hit)) return null;
      return frame.worldToLocal(hit);
    },
    [camera, gl, prepared]
  );

  const cleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanupRef.current?.(), []);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    onSelect(id);
    if (!pose) return;
    const start = floorPoint(e.nativeEvent.clientX, e.nativeEvent.clientY);
    if (!start) return;
    const offX = pose.x - start.x;
    const offZ = pose.z - start.z;

    if (controls) controls.enabled = false; // пока тащим — камера не вращается
    document.body.style.cursor = "grabbing";

    const move = (ev: PointerEvent) => {
      const p = floorPoint(ev.clientX, ev.clientY);
      if (p) onDrag(id, p.x + offX, p.z + offZ);
    };
    const up = () => {
      cleanupRef.current?.();
      onDragEnd(id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    cleanupRef.current = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (controls) controls.enabled = true;
      document.body.style.cursor = "";
      cleanupRef.current = null;
    };
  };

  if (!pose) return null;

  return (
    <group
      ref={groupRef}
      position={[pose.x, 0, pose.z]}
      rotation={[0, rotFromIndex(pose.rotIdx), 0]}
      onPointerDown={handlePointerDown}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!cleanupRef.current) document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        if (!cleanupRef.current) document.body.style.cursor = "";
      }}
    >
      <primitive object={prepared.wrapper} />
      {selected && (
        <FootprintMarker
          hx={prepared.size.hx}
          hz={prepared.size.hz}
          y={prepared.size.minY}
          color={blocked ? "#f87171" : "#4ade80"}
        />
      )}
    </group>
  );
}

// Свой Suspense на каждый предмет: пока он грузится, остальная сцена
// (база стенда и другие предметы) не пропадает.
export default function PlacedFurniture(props: Props) {
  return (
    <FurnitureErrorBoundary id={props.id} onFail={props.onFail}>
      <Suspense fallback={null}>
        <FurnitureModel {...props} />
      </Suspense>
    </FurnitureErrorBoundary>
  );
}
