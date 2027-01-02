"use client";

import {
  Suspense,
  useRef,
  useEffect,
  useMemo,
  useState,
  useCallback,
  Component,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  useGLTF,
  Html,
  useProgress,
  PerspectiveCamera,
  Environment,
} from "@react-three/drei";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  RefreshCw,
  ArrowLeft,
  MessageCircle,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import LangSwitch from "@/components/lang-switch";
import MouseHint from "./mouse-hint";
import BuildStandGallery from "./build-stand-gallery";
import SceneLighting from "./three/scene-lighting";
import StudioFloor from "./three/studio-floor";
import BloomEffect from "./three/bloom-effect";
import { enhanceModelMaterials } from "@/lib/three/enhance-model-materials";
import { WHATSAPP_NUMBER } from "@/lib/contact";
import BuildSidePanel, { type CarpetOption, type PanelItem } from "./build-side-panel";
import PlacedFurniture, {
  type Pose,
  type FurnitureSize,
} from "./three/placed-furniture";
import {
  extractCarpetTriangles,
  extractTriangles,
} from "@/lib/furniture/extract-triangles";
import {
  DARK_CARPET_SWATCH,
  carpetSwatch,
  displayName,
  furnitureKind,
  isCarpetName,
  sortCarpets,
  sortFurnitureNames,
} from "@/lib/furniture/catalog";
import { slotPoses } from "@/lib/furniture/slots";
import {
  buildFootprint,
  buildBandMap,
  detectBack,
  findFreeSpot,
  findHangSpot,
  withCarpet,
  isFree,
  moveWithSlide,
  rotFromIndex,
  ROT_STEPS,
  type Box,
  type Footprint,
} from "@/lib/furniture/placement";

interface StandTemplate {
  id: string;
  name: string;
  stand_type: string;
  stand_category: string;
  area: string;
  model_file_path: string;
  thumbnail_path: string | null;
  created_at: string;
}

function GlobalLoader() {
  const t = useLang().t;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-50">
      <div className="flex flex-col items-center gap-4 p-6 bg-black/80 text-white rounded-lg shadow-lg">
        <MouseHint />
        <Loader2 className="h-10 w-10 animate-spin text-primary mt-8" />
        <p className="text-lg font-medium">{t("Loading model...")}</p>
      </div>
    </div>
  );
}

function WebGLErrorFallback({ onRetry }: { onRetry: () => void }) {
  const t = useLang().t;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black z-50">
      <div className="max-w-md p-6 bg-red-900/80 border border-red-700 text-white rounded-lg text-center">
        <h3 className="text-lg font-medium text-red-200 mb-2">
          {t("3D Rendering Error")}
        </h3>
        <p className="text-red-100 mb-4">
          {t("WebGL context lost. This may be caused by browser limitations or GPU issues.")}
        </p>
        <Button variant="outline" className="w-full" onClick={onRetry}>
          <RefreshCw className="h-4 w-4 mr-2" />
          {t("Try again")}
        </Button>
      </div>
    </div>
  );
}

class ModelErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function BuildModel({
  url,
  scale = 1,
  position = [0, 0, 0] as [number, number, number],
  visible = true,
  isBase = false,
  standId,
  hideCarpet = false,
  onLoad,
}: {
  hideCarpet?: boolean;
  url: string;
  scale?: number;
  position?: [number, number, number];
  visible?: boolean;
  isBase?: boolean;
  standId?: string;
  onLoad?: (
    scene: THREE.Group,
    hasGlow: boolean,
    isBase: boolean,
    standId?: string
  ) => void;
}) {
  const { scene } = useGLTF(url, undefined);
  const modelRef = useRef<THREE.Group>(null);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    if (!onLoad || !clonedScene) return;

    const hasGlow = enhanceModelMaterials(clonedScene);
    clonedScene.traverse((node) => {
      node.visible = true;
    });
    // traverse выше включил и корень модели — возвращаем то, что просили
    clonedScene.visible = visibleRef.current;

    setTimeout(() => onLoad(clonedScene, hasGlow, isBase, standId), 0);
  }, [onLoad, clonedScene, isBase, standId]);

  // Ковёр базы (часть «… (carpet)») прячем, когда выбран другой цвет
  useEffect(() => {
    clonedScene.traverse((n) => {
      if (/\(carpet\)$/.test(n.name)) { n.visible = !hideCarpet;}
    });
  }, [clonedScene, hideCarpet, onLoad]);

  return (
    <primitive
      ref={modelRef}
      object={clonedScene}
      scale={scale}
      position={position}
      visible={visible}
    />
  );
}

function Loader() {
  const { progress, errors } = useProgress();

  if (errors.length > 0) {
    return (
      <Html center>
        <div className="p-4 bg-red-900/80 border border-red-700 text-white rounded-lg">
          <p className="text-red-200 font-medium">Error loading model</p>
        </div>
      </Html>
    );
  }

  return (
    <Html center>
      <div className="flex flex-col items-center justify-center p-6 bg-black/80 backdrop-blur-sm rounded-lg shadow-lg text-white">
        <div className="w-40 h-3 bg-gray-700 rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-primary"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <p className="text-sm font-medium">{progress.toFixed(0)}% loaded</p>
        </div>
      </div>
    </Html>
  );
}

function SceneControls() {
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.1}
      minDistance={1}
      maxDistance={100}
      enablePan
      autoRotate={false}
      target={[0, 1, 0]}
    />
  );
}

function EmptyStandPlaceholder() {
  const t = useLang().t;
  return (
    <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
      <div className="text-center text-gray-500 p-8">
        <p className="text-xl font-medium mb-2">{t("No stand available")}</p>
        <p className="text-sm">{t("Select a different type or category")}</p>
      </div>
    </div>
  );
}

const BASE_CATEGORY = "BASE";
const NOTICE_MS = 3500;
const MAX_COPIES = 6;
const isZoneKind = (name: string) => {
  const k = furnitureKind(name);
  return k === "sofa" || k === "coffee";
};
// Экземпляр мебели = «категория#номер». Одна категория (слой) может стоять несколько раз.
const catOf = (key: string) => key.slice(0, key.lastIndexOf("#"));

export default function BuildStandViewer({ area }: { area: string }) {
  const { t, area: areaName, lang } = useLang();
  // Вкладки больше не фиксированные: их названия берутся из загруженных
  // шаблонов (поле stand_type), каждая вкладка — свой набор моделей и слоёв.
  const [activeType, setActiveType] = useState<string>("");
  const [instances, setInstances] = useState<string[]>([]);
  const instSeq = useRef(0);
  const [groundMinY, setGroundMinY] = useState(0); // низ базы в координатах модели
  const [allStands, setAllStands] = useState<StandTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCanvasLoading, setIsCanvasLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [webGLContextLost, setWebGLContextLost] = useState(false);
  const [modelScale, setModelScale] = useState(1);
  const [modelPosition, setModelPosition] = useState<[number, number, number]>([
    0, 0, 0,
  ]);
  const fitDoneRef = useRef(false);
  const hasBaseRef = useRef(false);
  // Bloom — дорогой двойной проход рендера; включаем только если хотя бы
  // у одной из загруженных моделей (базовой или аддона) реально есть
  // emissive-свечение, иначе это просто лишняя нагрузка на кадр без эффекта.
  const [hasGlow, setHasGlow] = useState(false);
  const [cameraReady, setCameraReady] = useState<
    [number, number, number] | null
  >(null);
  const [cameraVersion, setCameraVersion] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // --- Мебель: слои-опции вкладки, которые клиент ставит, двигает и крутит ---
  const [poses, setPoses] = useState<Record<string, Pose>>({});
  const [sizes, setSizes] = useState<Record<string, FurnitureSize>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [blockedId, setBlockedId] = useState<string | null>(null);
  const [footprint, setFootprint] = useState<Footprint | null>(null);
  const [trisVersion, setTrisVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const posesRef = useRef<Record<string, Pose>>({});
  const sizesRef = useRef<Record<string, FurnitureSize>>({});
  const footprintRef = useRef<Footprint | null>(null);
  const trisRef = useRef<Map<string, Float32Array>>(new Map());
  const carpetRef = useRef<Map<string, Float32Array | null>>(new Map());
  // Предметы, стоящие на месте «из файла» (как в Archicad). Такие предметы
  // разных видов (стул и стол) между собой не конфликтуют: вы поставили их рядом.
  const approvedRef = useRef<Set<string>>(new Set());
  const pendingRef = useRef<Map<string, Pose>>(new Map()); // ключ экземпляра -> поза из ссылки
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  sizesRef.current = sizes;
  footprintRef.current = footprint;

  // Вкладки: уникальные названия в порядке загрузки (кто создан раньше — левее)
  const tabs = useMemo(() => {
    const sorted = [...allStands].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    const order: string[] = [];
    sorted.forEach((s) => {
      if (!order.includes(s.stand_type)) order.push(s.stand_type);
    });
    return order;
  }, [allStands]);

  const stands = useMemo(
    () => allStands.filter((s) => s.stand_type === activeType),
    [allStands, activeType]
  );

  const categories = useMemo(
    () => [...new Set(stands.map((s) => s.stand_category))],
    [stands]
  );

  const baseStand = useMemo(
    () => stands.find((s) => s.stand_category.toUpperCase() === BASE_CATEGORY),
    [stands]
  );

  const addonCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.toUpperCase() !== BASE_CATEGORY && !isCarpetName(c)
      ),
    [categories]
  );

  // Цвета ковра: тёмно-серый — из базы, остальные — отдельные файлы «Carpet …»
  const [carpet, setCarpet] = useState("");
  const carpetOptions = useMemo<CarpetOption[]>(() => {
    const cats = sortCarpets(categories.filter((c) => isCarpetName(c)));
    if (cats.length === 0) return [];
    return [
      { id: "", name: "Dark grey", color: DARK_CARPET_SWATCH, urls: [] },
      ...cats.map((c) => ({
        id: c,
        name: displayName(c),
        color: carpetSwatch(c),
        urls: stands.filter((s) => s.stand_category === c).map((s) => s.model_file_path),
      })),
    ];
  }, [categories, stands]);
  const carpetUrls = useMemo(
    () => carpetOptions.find((c) => c.id === carpet)?.urls ?? [],
    [carpetOptions, carpet]
  );

  // Каждая категория-опция вкладки — предмет, который можно поставить на стенд.
  // Если в категории несколько файлов, они двигаются вместе как один предмет.
  const furnitureItems = useMemo<PanelItem[]>(
    () =>
      sortFurnitureNames(addonCategories).map((cat) => {
        const tpls = stands.filter((s) => s.stand_category === cat);
        return {
          id: cat,
          name: displayName(cat),
          thumbnail: tpls.find((t) => t.thumbnail_path)?.thumbnail_path ?? null,
          urls: tpls.map((t) => t.model_file_path),
        };
      }),
    [addonCategories, stands]
  );
  const itemsById = useMemo(
    () => Object.fromEntries(furnitureItems.map((i) => [i.id, i])),
    [furnitureItems]
  );

  hasBaseRef.current = !!baseStand;

  const hasAnything = stands.length > 0;

  const fetchStands = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({ area });
      const res = await fetch(`/api/stands?${params}`);
      const data = await res.json();
      const fetched: StandTemplate[] = data.stands || [];
      setAllStands(fetched);

      // Открываем первую вкладку (самую раннюю по порядку загрузки)
      const first = [...fetched].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )[0];

      // Если открыта ссылка из заявки клиента (?tab=...&layer=...), показываем
      // именно ту конфигурацию, которую он собрал.
      const sp = new URLSearchParams(window.location.search);
      const wantedTab = sp.get("tab");
      const startTab =
        wantedTab && fetched.some((s) => s.stand_type === wantedTab)
          ? wantedTab
          : first
            ? first.stand_type
            : "";
      const availableLayers = new Set(
        fetched
          .filter((s) => s.stand_type === startTab)
          .map((s) => s.stand_category)
      );
      setActiveType(startTab);
      const layers = sp
        .getAll("layer")
        .filter(
          (l) => availableLayers.has(l) && l.toUpperCase() !== BASE_CATEGORY
        );
      // Расстановка из ссылки: furn=<категория>~x~z~поворот (x, z в сантиметрах),
      // запись повторяется для каждой копии предмета.
      pendingRef.current.clear();
      const fromLink: Record<string, Pose[]> = {};
      sp.getAll("furn").forEach((entry) => {
        const [rawName, x, z, r] = entry.split("~");
        let name = rawName;
        try {
          name = decodeURIComponent(rawName);
        } catch {}
        const px = Number(x) / 100;
        const pz = Number(z) / 100;
        const ri = Math.round(Number(r));
        if (!layers.includes(name) || !isFinite(px) || !isFinite(pz) || !isFinite(ri))
          return;
        (fromLink[name] ||= []).push({
          x: px,
          z: pz,
          rotIdx: ((ri % ROT_STEPS) + ROT_STEPS) % ROT_STEPS,
        });
      });
      const restored: string[] = [];
      layers.forEach((cat) => {
        const poses0 = (fromLink[cat] ?? []).slice(0, MAX_COPIES);
        if (poses0.length === 0) {
          restored.push(`${cat}#${++instSeq.current}`);
        } else {
          poses0.forEach((pose) => {
            const key = `${cat}#${++instSeq.current}`;
            pendingRef.current.set(key, pose);
            restored.push(key);
          });
        }
      });
      setInstances(restored);
      const wantedCarpet = sp.get("carpet");
      setCarpet(
        wantedCarpet && availableLayers.has(wantedCarpet) && isCarpetName(wantedCarpet)
          ? wantedCarpet
          : ""
      );
    } catch (err) {
      console.error("Error fetching stands:", err);
    } finally {
      setIsLoading(false);
    }
  }, [area]);

  useEffect(() => {
    fetchStands();
  }, [fetchStands]);

  const handleTypeChange = (type: string) => {
    if (type === activeType) return;
    setActiveType(type);
    setInstances([]);
    // мебель принадлежит вкладке: у другой вкладки другая база и другие предметы
    pendingRef.current.clear();
    posesRef.current = {};
    setPoses({});
    setSizes({});
    setSelectedId(null);
    setFootprint(null);
    setIsCanvasLoading(true);
    // Масштаб и ракурс камеры специально НЕ сбрасываем: при переключении
    // вкладок стенд остаётся в том же виде, меняется только содержимое.
  };

  const handleModelLoad = useCallback(
    (
      scene: THREE.Group,
      modelHasGlow: boolean = false,
      isBase = true,
      standId?: string
    ) => {
      // Запоминаем геометрию базы: по ней считаем, где на полу стены и стойки
      if (standId && isBase) {
        try {
          const tris = extractTriangles(scene);
          trisRef.current.set(standId, tris);
          carpetRef.current.set(standId, extractCarpetTriangles(scene));
          // Самая нижняя точка базы: пол сцены опускаем до неё
          let minY = Infinity;
          for (let i = 1; i < tris.length; i += 3) if (tris[i] < minY) minY = tris[i];
          setGroundMinY(isFinite(minY) ? minY : 0);
          setTrisVersion((v) => v + 1);
        } catch (err) {
          console.error("Footprint extraction failed:", err);
        }
      }
      setIsCanvasLoading(false);
      setHasLoadedOnce(true);
      if (modelHasGlow) setHasGlow(true);
      // Масштаб подгоняем по базовой модели вкладки (если базы нет — по первой
      // загрузившейся), а не по случайной: так слои не «прыгают» в размере.
      if (!fitDoneRef.current && (isBase || !hasBaseRef.current)) {
        const box = new THREE.Box3().setFromObject(scene);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0.1) {
          const targetSize = 5;
          const newScale = Math.max(0.01, Math.min(targetSize / maxDim, 10));
          setModelScale(newScale);
          setModelPosition([0, 0, 0]);
          const scaledMax = maxDim * newScale;
          const d = Math.max(scaledMax * 2.2, 8);
          setCameraReady([-d * 0.3, d * 0.7, d]);
          setCameraVersion((v) => v + 1);
        }
        fitDoneRef.current = true;
      }
    },
    []
  );

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), NOTICE_MS);
  }, []);
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    []
  );

  const commitPoses = useCallback((next: Record<string, Pose>) => {
    posesRef.current = next;
    setPoses(next);
  }, []);

  // Навесные предметы (телевизор: низ файла заметно выше пола) висят на стене.
  // Для них считаем карту стен на их высоте; ставить можно только к стене.
  const wallCacheRef = useRef<{ fp: Footprint | null; maps: Map<string, Uint8Array> }>({
    fp: null,
    maps: new Map(),
  });
  const backCacheRef = useRef<{ fp: Footprint | null; map: Map<string, 1 | -1> }>({
    fp: null,
    map: new Map(),
  });
  const hangOf = (
    id: string
  ): { hang?: boolean; wall?: Uint8Array; back?: 1 | -1; k?: "chair" | "table" } => {
    const fp = footprintRef.current;
    const size = sizesRef.current[id];
    const bid = baseStand?.id;
    const kind = furnitureKind(catOf(id));
    const k = kind === "chair" || kind === "table" ? kind : undefined;
    if (!fp || !size || !bid) return { k };
    if (size.minY - fp.floorY < 0.6) return { k };
    const tris = trisRef.current.get(bid);
    if (!tris) return {};
    if (wallCacheRef.current.fp !== fp) wallCacheRef.current = { fp, maps: new Map() };
    const key = `${size.minY.toFixed(3)}|${size.height.toFixed(3)}`;
    let wall = wallCacheRef.current.maps.get(key);
    if (!wall) {
      wall = buildBandMap(tris, fp, size.minY + 0.05, size.minY + Math.max(0.1, size.height - 0.05));
      wallCacheRef.current.maps.set(key, wall);
    }
    // С какой стороны у телевизора стена, берём из того, как он висит в файле
    if (backCacheRef.current.fp !== fp) backCacheRef.current = { fp, map: new Map() };
    const bkey = `${size.cx.toFixed(3)}|${size.cz.toFixed(3)}|${size.hx.toFixed(3)}|${size.hz.toFixed(3)}`;
    let back = backCacheRef.current.map.get(bkey);
    if (!back) {
      back = detectBack(fp, {
        x: size.cx,
        z: size.cz,
        rot: 0,
        hx: size.hx,
        hz: size.hz,
        hang: true,
        wall,
      });
      backCacheRef.current.map.set(bkey, back);
    }
    return { hang: true, wall, back };
  };

  // Прямоугольники всех поставленных предметов (кроме exceptId)
  const otherBoxes = (exceptId: string | null): Box[] => {
    const out: Box[] = [];
    for (const [id, pose] of Object.entries(posesRef.current)) {
      const size = sizesRef.current[id];
      if (id === exceptId || !size) continue;
      out.push({
        x: pose.x,
        z: pose.z,
        rot: rotFromIndex(pose.rotIdx),
        hx: size.hx,
        hz: size.hz,
        ...hangOf(id),
      });
    }
    return out;
  };

  // Модели опций грузим заранее, чтобы клик срабатывал мгновенно
  useEffect(() => {
    furnitureItems.forEach((i) => i.urls.forEach((u) => useGLTF.preload(u)));
  }, [furnitureItems]);

  // Карта пола по базе стенда (стены, стойки, всё, что торчит над полом)
  const baseStandId = baseStand?.id;
  useEffect(() => {
    if (!baseStandId) {
      setFootprint(null);
      return;
    }
    const base = trisRef.current.get(baseStandId);
    if (!base) return; // база ещё грузится — карта появится после загрузки
    const fp0 = buildFootprint(base);
    const carpet = carpetRef.current.get(baseStandId);
    setFootprint(fp0 && carpet ? withCarpet(fp0, carpet) : fp0);
  }, [baseStandId, trisVersion]);

  // Ставит новые предметы и проверяет стоящие. Новый предмет появляется на том
  // месте, где он стоит в самом файле (как вы его поставили в Archicad); если
  // там занято — на ближайшем свободном. Несколько копий предмета (например,
  // стулья) встают на места, заданные в файле (4 стула вокруг стола).
  // Телевизор (навесной предмет) всегда ищет стену: одна стена — один телевизор.
  useEffect(() => {
    const fp = footprint;
    if (!fp) return;
    const next = { ...posesRef.current };
    const removed: string[] = [];
    let changed = false;

    const boxOf = (id: string, pose: Pose): Box => ({
      x: pose.x,
      z: pose.z,
      rot: rotFromIndex(pose.rotIdx),
      hx: sizes[id].hx,
      hz: sizes[id].hz,
      ...hangOf(id),
    });
    const othersOf = (id: string, approvedMode = false, zoneOnly = false): Box[] =>
      instances
        .filter(
          (o) =>
            o !== id &&
            (!zoneOnly || isZoneKind(catOf(o))) &&
            next[o] &&
            sizes[o] &&
            !(
              approvedMode &&
              approvedRef.current.has(o) &&
              furnitureKind(catOf(o)) !== furnitureKind(catOf(id)) &&
              // диваны и журнальные столы не перекрываются ни с чем: в файле это
              // отдельная зона, а стулья/столы там стоять не должны
              !isZoneKind(catOf(o)) &&
              !isZoneKind(catOf(id))
            )
        )
        .map((o) => boxOf(o, next[o]));

    for (let pass = 0; pass < 2; pass++)
    for (const id of instances) {
      if (removed.includes(id)) continue;
      const size = sizes[id];
      if (!size) continue;
      const cur = next[id];
      if (cur) {
        const others = othersOf(id);
        const curBox = boxOf(id, cur);
        // «Места из Archicad» (у самой стены) считаются верными, поэтому
        // стоящие предметы проверяем без зазора до стен.
        const approved = approvedRef.current.has(id);
        if (isFree(fp, curBox, approved ? othersOf(id, true) : others, true)) continue;
        approvedRef.current.delete(id);
        const spot = curBox.hang
          ? findHangSpot(fp, curBox, cur.rotIdx, others, cur, 3)
          : findFreeSpot(fp, curBox, others, cur, 2);
        if (spot) {
          next[id] = {
            x: spot.x,
            z: spot.z,
            rotIdx: "rotIdx" in spot ? (spot as { rotIdx: number }).rotIdx : cur.rotIdx,
          };
        } else {
          delete next[id];
          removed.push(id);
        }
        changed = true;
      } else {
        const pending = pendingRef.current.get(id);
        pendingRef.current.delete(id);
        const rotIdx = pending?.rotIdx ?? 0;
        const home = pending ?? { x: size.cx, z: size.cz };
        const probe: Box = {
          x: home.x,
          z: home.z,
          rot: rotFromIndex(rotIdx),
          hx: size.hx,
          hz: size.hz,
          ...hangOf(id),
        };
        const others = othersOf(id);
        // Диван и журнальный стол встают на свои места из файла первыми: предметы,
        // которые там уже стоят, сдвигаются (их проверит второй проход).
        const homeOthers = isZoneKind(catOf(id)) ? othersOf(id, true, true) : othersOf(id, true);
        let spot: { x: number; z: number; rotIdx: number } | null = null;
        let atHome = false;

        // 1) места из файла для нескольких копий (стулья вокруг стола)
        if (!pending && !probe.hang && size.slots && size.slots.length > 1) {
          for (const sl of slotPoses(size.cx, size.cz, size.slots)) {
            const c = { ...probe, x: sl.x, z: sl.z, rot: rotFromIndex(sl.rotIdx) };
            if (isFree(fp, c, homeOthers, true)) {
              spot = { x: sl.x, z: sl.z, rotIdx: sl.rotIdx };
              atHome = true;
              break;
            }
          }
        }
        // 2) место из файла (или из ссылки)
        if (!spot && isFree(fp, probe, homeOthers, true)) {
          spot = { x: home.x, z: home.z, rotIdx };
          atHome = !pending;
        }
        // Координаты в ссылке округлены до см — пробуем соседние точки,
        // чтобы предмет у стены не «отскакивал» на 10 см
        for (let d = 1; !spot && pending && d <= 3; d++) {
          for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) {
            const c = { ...probe, x: home.x + dx / 100, z: home.z + dz / 100 };
            if (isFree(fp, c, others, true)) {
              spot = { x: c.x, z: c.z, rotIdx };
              break;
            }
          }
        }
        // 3) ближайшее свободное (телевизору — ближайшая свободная стена)
        if (!spot) {
          if (probe.hang) {
            spot = findHangSpot(fp, probe, rotIdx, others, home, 8);
          } else {
            const f = findFreeSpot(fp, probe, others, home);
            if (f) spot = { x: f.x, z: f.z, rotIdx };
          }
        }
        if (spot) {
          next[id] = { x: spot.x, z: spot.z, rotIdx: spot.rotIdx };
          if (atHome) approvedRef.current.add(id);
          changed = true;
        } else {
          removed.push(id);
        }
      }
    }

    if (changed) commitPoses(next);
    if (removed.length > 0) {
      setInstances((prev) => prev.filter((id) => !removed.includes(id)));
      setSelectedId((cur) => (cur && removed.includes(cur) ? null : cur));
      const first = removed[0];
      showNotice(
        removed.length > 1
          ? t("Not enough room for some of the furniture")
          : furnitureKind(catOf(first)) === "tv"
            ? t("No free wall wide enough for the TV")
            : t("Not enough room for “{name}”", { name: t(displayName(catOf(first))) })
      );
    }
  }, [footprint, instances, sizes, commitPoses, showNotice]);

  // «+» : ещё одна копия предмета (до MAX_COPIES)
  const addCopy = (cat: string) => {
    if (!baseStand) {
      showNotice(t("This tab has no base stand"));
      return;
    }
    if (instances.filter((k) => catOf(k) === cat).length >= MAX_COPIES) {
      showNotice(t("Maximum {n} pcs", { n: MAX_COPIES }));
      return;
    }
    const key = `${cat}#${++instSeq.current}`;
    setInstances((prev) => [...prev, key]);
    setSelectedId(key);
  };

  const removeKeys = (keys: string[]) => {
    if (keys.length === 0) return;
    setInstances((prev) => prev.filter((k) => !keys.includes(k)));
    const next = { ...posesRef.current };
    keys.forEach((k) => delete next[k]);
    commitPoses(next);
    setSelectedId((cur) => (cur && keys.includes(cur) ? null : cur));
  };
  // «−» : убирает одну копию (выбранную этой категории, иначе последнюю добавленную);
  // когда копия одна — позиция убирается полностью
  const removeCategory = (cat: string) => {
    const list = instances.filter((k) => catOf(k) === cat);
    if (list.length === 0) return;
    const key = selectedId && list.includes(selectedId) ? selectedId : list[list.length - 1];
    removeKeys([key]);
  };
  // корзина на панели выбранного предмета: только эта копия
  const removeInstance = (key: string) => removeKeys([key]);

  const handleMeasured = useCallback(
    (id: string, size: FurnitureSize, glow: boolean) => {
      setSizes((prev) => ({ ...prev, [id]: size }));
      if (glow) setHasGlow(true);
    },
    []
  );

  const handleFurnitureFail = useCallback(
    (id: string) => {
      const cat = catOf(id);
      setInstances((prev) => prev.filter((x) => catOf(x) !== cat));
      showNotice(t("Could not load the model"));
    },
    [showNotice]
  );

  const handleDrag = useCallback(
    (id: string, targetX: number, targetZ: number) => {
      const fp = footprintRef.current;
      const pose = posesRef.current[id];
      const size = sizesRef.current[id];
      if (!fp || !pose || !size) return;
      approvedRef.current.delete(id);
      const dragBox: Box = {
        x: pose.x,
        z: pose.z,
        rot: rotFromIndex(pose.rotIdx),
        hx: size.hx,
        hz: size.hz,
        ...hangOf(id),
      };
      if (dragBox.hang) {
        // Телевизор: ближайшее к курсору место на любой свободной стене
        const spot = findHangSpot(
          fp,
          dragBox,
          pose.rotIdx,
          otherBoxes(id),
          { x: targetX, z: targetZ },
          0.8
        );
        setBlockedId(spot ? null : id);
        if (spot) {
          commitPoses({
            ...posesRef.current,
            [id]: { x: spot.x, z: spot.z, rotIdx: spot.rotIdx },
          });
        }
        return;
      }
      const res = moveWithSlide(
        fp,
        dragBox,
        targetX,
        targetZ,
        otherBoxes(id)
      );
      // страховка: на ковёр и в свободное место, иначе остаёмся на прежнем месте
      if (
        !isFree(fp, { ...dragBox, x: res.x, z: res.z }, otherBoxes(id), true)
      ) {
        setBlockedId(id);
        return;
      }
      setBlockedId(res.blocked ? id : null);
      commitPoses({ ...posesRef.current, [id]: { ...pose, x: res.x, z: res.z } });
    },
    // otherBoxes читает только ref'ы
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commitPoses]
  );

  const handleDragEnd = useCallback(() => setBlockedId(null), []);

  const rotateItem = (id: string, dir: number) => {
    const fp = footprintRef.current;
    const pose = posesRef.current[id];
    const size = sizesRef.current[id];
    if (!fp || !pose || !size) return;
    approvedRef.current.delete(id);
    const rotIdx = (pose.rotIdx + dir + ROT_STEPS) % ROT_STEPS;
    const box: Box = {
      x: pose.x,
      z: pose.z,
      rot: rotFromIndex(rotIdx),
      hx: size.hx,
      hz: size.hz,
      ...hangOf(id),
    };
    const others = otherBoxes(id);
    if (box.hang) {
      // Телевизор поворачивается на 90° и переходит на ближайшую свободную стену:
      // сначала в сторону нажатия, затем в другую сторону, затем на 180°
      let w: { x: number; z: number; rotIdx: number } | null = null;
      for (const off of [dir * 3, -dir * 3, 6]) {
        const turn = (pose.rotIdx + off + ROT_STEPS * 2) % ROT_STEPS;
        w = findHangSpot(
          fp,
          { ...box, rot: rotFromIndex(turn) },
          turn,
          others,
          pose,
          6,
          false
        );
        if (w) break;
      }
      if (!w) {
        setBlockedId(id);
        setTimeout(() => setBlockedId((cur) => (cur === id ? null : cur)), 700);
        showNotice(t("No free wall wide enough"));
        return;
      }
      commitPoses({
        ...posesRef.current,
        [id]: { x: w.x, z: w.z, rotIdx: w.rotIdx },
      });
      return;
    }
    // Если после поворота предмет упирается в стену — чуть сдвигаем его
    const spot = isFree(fp, box, others)
      ? { x: pose.x, z: pose.z }
      : findFreeSpot(fp, box, others, pose, 0.6);
    if (!spot) {
      setBlockedId(id);
      setTimeout(() => setBlockedId((cur) => (cur === id ? null : cur)), 700);
      showNotice(t("No room to rotate here — move the item first"));
      return;
    }
    commitPoses({
      ...posesRef.current,
      [id]: { x: spot.x, z: spot.z, rotIdx },
    });
  };

  // Клавиши: Q / E — повернуть, Delete — убрать, Esc — снять выделение
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selectedId) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const k = e.key.toLowerCase();
      if (k === "q") rotateItem(selectedId, 1);
      else if (k === "e") rotateItem(selectedId, -1);
      else if (k === "delete" || k === "backspace") removeInstance(selectedId);
      else if (k === "escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // обработчики читают актуальные данные из ref'ов
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, instances, baseStand]);

  const selectedItem = selectedId ? itemsById[catOf(selectedId)] : null;
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    instances.forEach((k) => {
      c[catOf(k)] = (c[catOf(k)] ?? 0) + 1;
    });
    return c;
  }, [instances]);
  const activeCats = Object.keys(counts);
  const hasPanel = furnitureItems.length > 0 || carpetOptions.length > 1;

  useEffect(() => {
    const handleContextLost = () => setWebGLContextLost(true);
    window.addEventListener("webglcontextlost", handleContextLost, false);
    return () =>
      window.removeEventListener("webglcontextlost", handleContextLost);
  }, []);

  // Заявка в WhatsApp: площадь, вкладка, выбранные слои и ссылка, по которой
  // вы откроете ровно ту же конфигурацию.
  const handleSendRequest = () => {
    const params = new URLSearchParams();
    if (activeType) params.set("tab", activeType);
    activeCats.forEach((c) => params.append("layer", c));
    if (carpet) params.set("carpet", carpet);
    instances.forEach((k) => {
      const p = poses[k];
      if (!p) return;
      params.append(
        "furn",
        `${encodeURIComponent(catOf(k))}~${Math.round(p.x * 100)}~${Math.round(p.z * 100)}~${p.rotIdx}`
      );
    });
    const link = `${window.location.origin}/build/${encodeURIComponent(area)}/?${params.toString()}`;

    const ru = lang === "ru";
    const names = (c: string) => t(displayName(c));
    const lines = ru
      ? [
          "Здравствуйте! Хочу заказать выставочный стенд.",
          "",
          `Площадь: ${areaName(area)}`,
          activeType ? `Вариант: ${t(activeType)}` : "",
          activeCats.length > 0
            ? `Опции: ${activeCats
                .map((c) => (counts[c] > 1 ? `${names(c)} × ${counts[c]}` : names(c)))
                .join(", ")}`
            : "Опции: без дополнительных",
          "",
          carpet ? `Цвет ковра: ${t(displayName(carpet))}` : "",
          `Моя конфигурация: ${link}`,
        ]
      : [
          "Hello! I would like to order an exhibition stand.",
          "",
          `Area: ${area}`,
          activeType ? `Option: ${activeType}` : "",
          activeCats.length > 0
            ? `Options: ${activeCats
                .map((c) => (counts[c] > 1 ? `${displayName(c)} × ${counts[c]}` : displayName(c)))
                .join(", ")}`
            : "Options: no extras",
          "",
          carpet ? `Carpet colour: ${displayName(carpet)}` : "",
          `My configuration: ${link}`,
        ];
    const text = lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleRetry = () => {
    setWebGLContextLost(false);
    setIsCanvasLoading(true);
    fitDoneRef.current = false;
    window.location.reload();
  };

  const showFallback = webGLContextLost;

  return (
    <div
      className="relative w-full h-screen bg-black overflow-hidden"
      style={{ height: "100dvh" }}
    >
      {/* Полный экран загрузки — только при первом открытии. При смене вкладки
          — маленький индикатор, чтобы не перекрывать вид стенда. */}
      {isCanvasLoading && !showFallback && hasAnything && !hasLoadedOnce && (
        <GlobalLoader />
      )}
      {isCanvasLoading && !showFallback && hasAnything && hasLoadedOnce && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-full text-white text-xs">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {t("Loading…")}
        </div>
      )}
      {showFallback && <WebGLErrorFallback onRetry={handleRetry} />}

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-20 px-3 py-2 md:px-4 md:py-3">
        {/* Row 1: back + all models */}
        <div className="flex items-center justify-between mb-2 md:mb-0 md:absolute md:top-3 md:left-4 md:right-4">
          <div className="flex items-center gap-2">
            <Link
              href="/build"
              className="flex items-center gap-1.5 px-2.5 py-1.5 md:px-3 md:py-2 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg hover:bg-gray-800 text-white text-xs md:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5 md:h-4 md:w-4" />
              {t("Build Your Stand")}
            </Link>
            <BuildStandGallery area={area} standType={activeType} />
          </div>
          <LangSwitch />
        </div>
        {/* Row 2 (mobile) / Center (desktop): вкладки — названия задаются в админке */}
        {tabs.length > 0 && (
          <div className="flex justify-center md:mt-0">
            <div className="flex gap-0.5 md:gap-1 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg p-0.5 md:p-1 max-w-full overflow-x-auto">
              {tabs.map((type) => (
                <button
                  key={type}
                  onClick={() => handleTypeChange(type)}
                  className={`px-2.5 py-1.5 md:px-4 md:py-2 rounded-md text-xs md:text-sm font-medium whitespace-nowrap transition-colors ${
                    activeType === type
                      ? "bg-white text-black"
                      : "text-gray-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {t(type)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <BuildSidePanel
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        items={furnitureItems}
        carpets={carpetOptions}
        carpet={carpet}
        onCarpet={setCarpet}
        counts={counts}
        loadingIds={activeCats.filter((c) =>
          instances.some((k) => catOf(k) === c && !poses[k])
        )}
        max={MAX_COPIES}
        onAdd={addCopy}
        onRemoveAll={removeCategory}
      />

      {/* Empty state */}
      {!hasAnything && !isLoading && <EmptyStandPlaceholder />}

      {/* Loading state */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      )}

      {/* 3D Canvas — stays mounted, addons toggle via visibility */}
      {!showFallback && hasAnything && (
        <div
          className={`w-full h-full ${
            sidebarOpen && hasPanel
              ? "max-md:pb-[calc(13.5rem+env(safe-area-inset-bottom,0px))]"
              : ""
          }`}
        >
          <Canvas
            shadows={false}
            // При активном bloom сцена и так рендерится дважды каждый кадр
            // (см. BloomEffect) — ограничиваем dpr, иначе на retina-экранах
            // вращение/зум заметно лагают.
            dpr={hasGlow ? 1 : [1, 2]}
            onPointerMissed={() => setSelectedId(null)}
            gl={{
              antialias: true,
              // PBR Neutral (Khronos) вместо ACES Filmic — менее контрастно/
              // насыщенно, ближе к тому, как модель выглядит в glTF Sample
              // Viewer (github.khronos.org), точнее передаёт цвета текстур.
              toneMapping: THREE.NeutralToneMapping,
              logarithmicDepthBuffer: true, // борьба с z-fighting/дрожанием граней на близко расположенных поверхностях
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.toneMapping = THREE.NeutralToneMapping;
              gl.toneMappingExposure = 1.0;
              canvasRef.current = gl.domElement;
            }}
          >
            <PerspectiveCamera
              makeDefault
              position={[-3, 9, 12]}
              fov={30}
              near={0.1}
              far={200}
            />
            <StudioFloor y={groundMinY * modelScale + modelPosition[1]} />
            <Suspense>
              <SceneLighting />
              <Environment
                files="/hdrs/venice_sunset_1k.hdr"
                background={false}
                environmentIntensity={0.9}
              />
              {/* Base stand — always visible */}
              {baseStand && (
                <ModelErrorBoundary key={`eb-${baseStand.id}`}>
                  <BuildModel
                    key={baseStand.id}
                    isBase
                    standId={baseStand.id}
                    url={baseStand.model_file_path}
                    scale={modelScale}
                    position={modelPosition}
                    hideCarpet={carpetUrls.length > 0}
                    onLoad={handleModelLoad}
                  />
                </ModelErrorBoundary>
              )}
              {/* Мебель и опции: та же система координат, что у базы */}
              <group scale={modelScale} position={modelPosition}>
                {carpetUrls.map((u) => (
                  <ModelErrorBoundary key={`carpet-${u}`}>
                    <BuildModel url={u} />
                  </ModelErrorBoundary>
                ))}
                {instances.map((id) => {
                  const item = itemsById[catOf(id)];
                  if (!item) return null;
                  return (
                    <PlacedFurniture
                      key={id}
                      id={id}
                      urls={item.urls}
                      pose={poses[id] ?? null}
                      selected={selectedId === id}
                      blocked={blockedId === id}
                      onMeasured={handleMeasured}
                      onSelect={setSelectedId}
                      onDrag={handleDrag}
                      onDragEnd={handleDragEnd}
                      onFail={handleFurnitureFail}
                    />
                  );
                })}
              </group>
              <SceneControls />
              {hasGlow && <BloomEffect />}
            </Suspense>
          </Canvas>
        </div>
      )}

      {/* Подсказка (например, «не хватает места») */}
      {notice && (
        <div
          data-testid="notice"
          className="absolute left-1/2 top-24 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg border border-amber-500/50 bg-black/90 px-4 py-2 text-sm text-amber-200 shadow-lg md:top-20"
        >
          {notice}
        </div>
      )}

      {/* Панель выбранного предмета: поворот на 30° и удаление */}
      {selectedItem && selectedId && poses[selectedId] && (
        <div
          data-testid="furniture-toolbar"
          className={`absolute bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-gray-700 bg-black/85 px-2 py-1.5 text-white backdrop-blur-sm ${
            sidebarOpen && hasPanel ? "max-md:bottom-[17rem]" : ""
          }`}
        >
          <span className="max-w-[140px] truncate px-2 text-xs text-gray-300">
            {t(selectedItem.name)}
          </span>
          <button
            type="button"
            data-testid="rotate-left"
            onClick={() => rotateItem(selectedId, 1)}
            className="rounded-full p-2 hover:bg-white/10"
            title={t("Rotate 30° counter-clockwise (Q)")}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            data-testid="rotate-right"
            onClick={() => rotateItem(selectedId, -1)}
            className="rounded-full p-2 hover:bg-white/10"
            title={t("Rotate 30° clockwise (E)")}
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            data-testid="remove-furniture"
            onClick={() => removeInstance(selectedId!)}
            className="rounded-full p-2 text-red-300 hover:bg-red-500/20"
            title={t("Remove from stand (Delete)")}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Кнопка заявки в WhatsApp */}
      {hasAnything && !showFallback && (
        <button
          data-testid="send-request"
          onClick={handleSendRequest}
          className={`absolute left-1/2 -translate-x-1/2 bottom-4 z-40 flex items-center gap-2 px-4 py-2.5 md:px-5 md:py-3 bg-[#25D366] hover:bg-[#1ebe5b] text-black font-semibold text-sm md:text-base rounded-full shadow-lg transition-colors ${
            sidebarOpen && hasPanel ? "max-md:bottom-[14.5rem]" : ""
          }`}
        >
          <MessageCircle className="h-4 w-4 md:h-5 md:w-5" />
          {t("Send request")}
        </button>
      )}

      {/* Stand info at bottom — on mobile hidden (area and tab are already in the top bar) */}
      {hasAnything && (
        <div
          className={`absolute bottom-4 left-4 z-10 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg px-3 py-2 md:px-4 md:py-3 ${
            "hidden md:block"
          }`}
        >
          <p className="text-white font-medium text-xs md:text-base">
            {t(activeType)} · {areaName(area)}
          </p>
          {activeCats.length > 0 && (
            <p className="text-gray-400 text-xs md:text-sm">
              {activeCats
                .map((c) => (counts[c] > 1 ? `${t(displayName(c))} × ${counts[c]}` : t(displayName(c))))
                .join(" + ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
