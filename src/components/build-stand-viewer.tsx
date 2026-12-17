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
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import Link from "next/link";
import MouseHint from "./mouse-hint";
import BuildStandGallery from "./build-stand-gallery";
import SceneLighting from "./three/scene-lighting";
import StudioFloor from "./three/studio-floor";
import BloomEffect from "./three/bloom-effect";
import { enhanceModelMaterials } from "@/lib/three/enhance-model-materials";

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
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-50">
      <div className="flex flex-col items-center gap-4 p-6 bg-black/80 text-white rounded-lg shadow-lg">
        <MouseHint />
        <Loader2 className="h-10 w-10 animate-spin text-primary mt-8" />
        <p className="text-lg font-medium">Loading model...</p>
      </div>
    </div>
  );
}

function WebGLErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black z-50">
      <div className="max-w-md p-6 bg-red-900/80 border border-red-700 text-white rounded-lg text-center">
        <h3 className="text-lg font-medium text-red-200 mb-2">
          3D Rendering Error
        </h3>
        <p className="text-red-100 mb-4">
          WebGL context lost. This may be caused by browser limitations or GPU
          issues.
        </p>
        <Button variant="outline" className="w-full" onClick={onRetry}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Try again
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
  onLoad,
}: {
  url: string;
  scale?: number;
  position?: [number, number, number];
  visible?: boolean;
  isBase?: boolean;
  onLoad?: (scene: THREE.Group, hasGlow: boolean, isBase: boolean) => void;
}) {
  const { scene } = useGLTF(url, undefined);
  const modelRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    if (!onLoad || !clonedScene) return;

    const hasGlow = enhanceModelMaterials(clonedScene);
    clonedScene.traverse((node) => {
      node.visible = true;
    });

    setTimeout(() => onLoad(clonedScene, hasGlow, isBase), 0);
  }, [onLoad, clonedScene, isBase]);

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
  return (
    <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
      <div className="text-center text-gray-500 p-8">
        <p className="text-xl font-medium mb-2">No stand available</p>
        <p className="text-sm">Select a different type or category</p>
      </div>
    </div>
  );
}

const BASE_CATEGORY = "BASE";

export default function BuildStandViewer({ area }: { area: string }) {
  // Вкладки больше не фиксированные: их названия берутся из загруженных
  // шаблонов (поле stand_type), каждая вкладка — свой набор моделей и слоёв.
  const [activeType, setActiveType] = useState<string>("");
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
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
    () => categories.filter((c) => c.toUpperCase() !== BASE_CATEGORY),
    [categories]
  );

  const addonStands = useMemo(
    () =>
      stands.filter(
        (s) =>
          s.stand_category.toUpperCase() !== BASE_CATEGORY &&
          activeCategories.includes(s.stand_category)
      ),
    [stands, activeCategories]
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
      setActiveType(first ? first.stand_type : "");
      setActiveCategories([]);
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
    setActiveCategories([]);
    setIsCanvasLoading(true);
    // Масштаб и ракурс камеры специально НЕ сбрасываем: при переключении
    // вкладок стенд остаётся в том же виде, меняется только содержимое.
  };

  const handleCategoryToggle = (category: string) => {
    setActiveCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const handleModelLoad = useCallback(
    (scene: THREE.Group, modelHasGlow: boolean = false, isBase = true) => {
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

  useEffect(() => {
    const handleContextLost = () => setWebGLContextLost(true);
    window.addEventListener("webglcontextlost", handleContextLost, false);
    return () =>
      window.removeEventListener("webglcontextlost", handleContextLost);
  }, []);

  const handleRetry = () => {
    setWebGLContextLost(false);
    setIsCanvasLoading(true);
    fitDoneRef.current = false;
    window.location.reload();
  };

  const showFallback = webGLContextLost;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Полный экран загрузки — только при первом открытии. При смене вкладки
          — маленький индикатор, чтобы не перекрывать вид стенда. */}
      {isCanvasLoading && !showFallback && hasAnything && !hasLoadedOnce && (
        <GlobalLoader />
      )}
      {isCanvasLoading && !showFallback && hasAnything && hasLoadedOnce && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-full text-white text-xs">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading…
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
              {area}
            </Link>
            <BuildStandGallery area={area} standType={activeType} />
          </div>
          <a
            href="/models"
            className="px-2.5 py-1.5 md:px-3 md:py-2 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg hover:bg-gray-800 text-white text-xs md:text-sm md:block hidden"
          >
            All models
          </a>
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
                  {type}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sidebar toggle button */}
      {addonCategories.length > 0 && !sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="absolute right-3 bottom-3 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:right-4 z-20 p-2 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg hover:bg-gray-800 text-white"
        >
          <PanelRightOpen className="h-5 w-5" />
        </button>
      )}

      {/* Category sidebar — desktop: right panel */}
      {addonCategories.length > 0 && (
        <>
          {/* Desktop sidebar */}
          <div
            className={`hidden md:flex absolute right-0 top-0 bottom-0 z-20 flex-col bg-black/90 backdrop-blur-sm border-l border-gray-800 transition-transform duration-300 w-[200px] ${
              sidebarOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <span className="text-sm font-semibold text-gray-300">
                Options
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white"
              >
                <PanelRightClose className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1 p-3 overflow-y-auto flex-1">
              {addonCategories.map((category) => {
                const isActive = activeCategories.includes(category);
                return (
                  <button
                    key={category}
                    onClick={() => handleCategoryToggle(category)}
                    className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${
                      isActive
                        ? "bg-white text-black"
                        : "text-gray-400 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile bottom sheet */}
          <div
            className={`md:hidden fixed left-0 right-0 bottom-0 z-30 bg-black/95 backdrop-blur-sm border-t border-gray-800 transition-transform duration-300 ${
              sidebarOpen ? "translate-y-0" : "translate-y-full"
            }`}
            style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
              <span className="text-xs font-semibold text-gray-300">
                Options
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white"
              >
                <PanelRightClose className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-1 p-2 overflow-x-auto">
              {addonCategories.map((category) => {
                const isActive = activeCategories.includes(category);
                return (
                  <button
                    key={category}
                    onClick={() => handleCategoryToggle(category)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                      isActive
                        ? "bg-white text-black"
                        : "text-gray-400 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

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
        <div className="w-full h-full">
          <Canvas
            shadows={false}
            // При активном bloom сцена и так рендерится дважды каждый кадр
            // (см. BloomEffect) — ограничиваем dpr, иначе на retina-экранах
            // вращение/зум заметно лагают.
            dpr={hasGlow ? 1 : [1, 2]}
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
            <StudioFloor />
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
                    url={baseStand.model_file_path}
                    scale={modelScale}
                    position={modelPosition}
                    onLoad={handleModelLoad}
                  />
                </ModelErrorBoundary>
              )}
              {/* Addon layers — preloaded, toggled via visible prop */}
              {stands
                .filter((s) => s.stand_category.toUpperCase() !== BASE_CATEGORY)
                .map((stand) => (
                  <ModelErrorBoundary key={`eb-${stand.id}`}>
                    <BuildModel
                      key={stand.id}
                      url={stand.model_file_path}
                      scale={modelScale}
                      position={modelPosition}
                      onLoad={handleModelLoad}
                      visible={activeCategories.includes(stand.stand_category)}
                    />
                  </ModelErrorBoundary>
                ))}
              <SceneControls />
              {hasGlow && <BloomEffect />}
            </Suspense>
          </Canvas>
        </div>
      )}

      {/* Stand info at bottom — hide on mobile when sidebar open */}
      {hasAnything && (
        <div
          className={`absolute bottom-4 left-4 z-10 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg px-3 py-2 md:px-4 md:py-3 ${
            sidebarOpen ? "hidden md:block" : ""
          }`}
        >
          <p className="text-white font-medium text-xs md:text-base">
            {activeType} · {area}
          </p>
          {activeCategories.length > 0 && (
            <p className="text-gray-400 text-xs md:text-sm">
              {activeCategories.join(" + ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
