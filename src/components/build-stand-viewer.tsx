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

const STAND_TYPES = ["CORNER", "INLINE", "PENINSULA"] as const;
type StandType = (typeof STAND_TYPES)[number];

interface StandTemplate {
  id: string;
  name: string;
  stand_type: string;
  stand_category: string;
  area: string;
  model_file_path: string;
  thumbnail_path: string | null;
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

function Floor() {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.001, 0]}
      receiveShadow={false}
    >
      <planeGeometry args={[100, 100]} />
      <meshBasicMaterial color="#2a2a2a" />
    </mesh>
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
  onLoad,
}: {
  url: string;
  scale?: number;
  position?: [number, number, number];
  visible?: boolean;
  onLoad?: (scene: THREE.Group) => void;
}) {
  const { scene } = useGLTF(url, undefined);
  const modelRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    if (!onLoad || !clonedScene) return;

    clonedScene.traverse((node) => {
      if (node instanceof THREE.Mesh && node.material) {
        node.visible = true;
        node.castShadow = true;
        node.receiveShadow = true;

        const materials = Array.isArray(node.material)
          ? node.material
          : [node.material];
        materials.forEach((mat) => {
          const name = mat.name?.toLowerCase() || "";
          const isGlass = name.includes("glass") || name.includes("стекло");
          const isChrome =
            name.includes("chrome") ||
            name.includes("metal") ||
            name.includes("хром");

          if (isChrome) {
            node.material = new THREE.MeshPhysicalMaterial({
              metalness: 1,
              roughness: 0,
              color: new THREE.Color(0xffffff),
              envMapIntensity: 2,
              reflectivity: 1,
              clearcoat: 1,
              clearcoatRoughness: 0,
            });
          } else if (isGlass) {
            node.material = new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(0xffffff),
              transparent: true,
              opacity: 0.05,
              roughness: 0,
              metalness: 0,
              transmission: 1,
              thickness: 0.01,
              ior: 1.0,
              side: THREE.DoubleSide,
              depthWrite: false,
              envMapIntensity: 0,
            });
          } else {
            mat.transparent = false;
            mat.opacity = 1;
            mat.roughness = 0.5;
            mat.metalness = 0.0;
            mat.flatShading = false;
            mat.needsUpdate = true;
          }
        });
      }
    });

    setTimeout(() => onLoad(clonedScene), 0);
  }, [onLoad, clonedScene]);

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
  const [activeType, setActiveType] = useState<StandType>("CORNER");
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [stands, setStands] = useState<StandTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCanvasLoading, setIsCanvasLoading] = useState(true);
  const [webGLContextLost, setWebGLContextLost] = useState(false);
  const [modelScale, setModelScale] = useState(1);
  const [modelPosition, setModelPosition] = useState<[number, number, number]>([
    0, 0, 0,
  ]);
  const [autoFitApplied, setAutoFitApplied] = useState(false);
  const [cameraReady, setCameraReady] = useState<
    [number, number, number] | null
  >(null);
  const [cameraVersion, setCameraVersion] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

  const hasAnything = stands.length > 0;

  const fetchStands = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({ area, stand_type: activeType });
      const res = await fetch(`/api/stands?${params}`);
      const data = await res.json();
      const fetchedStands: StandTemplate[] = data.stands || [];
      setStands(fetchedStands);

      const uniqueCategories = [
        ...new Set(fetchedStands.map((s) => s.stand_category)),
      ];
      setCategories(uniqueCategories);
      setActiveCategories([]);
    } catch (err) {
      console.error("Error fetching stands:", err);
    } finally {
      setIsLoading(false);
    }
  }, [area, activeType]);

  useEffect(() => {
    fetchStands();
  }, [fetchStands]);

  const handleTypeChange = (type: StandType) => {
    setActiveType(type);
    setIsCanvasLoading(true);
  };

  const handleCategoryToggle = (category: string) => {
    setActiveCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const handleModelLoad = useCallback(
    (scene: THREE.Group) => {
      setIsCanvasLoading(false);
      if (!autoFitApplied) {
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
        setAutoFitApplied(true);
      }
    },
    [autoFitApplied]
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
    setAutoFitApplied(false);
    window.location.reload();
  };

  const showFallback = webGLContextLost;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {isCanvasLoading && !showFallback && hasAnything && <GlobalLoader />}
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
        {/* Row 2 (mobile) / Center (desktop): type tabs */}
        <div className="flex justify-center md:mt-0">
          <div className="flex gap-0.5 md:gap-1 bg-black/80 backdrop-blur-sm border border-gray-700 rounded-lg p-0.5 md:p-1">
            {STAND_TYPES.map((type) => (
              <button
                key={type}
                onClick={() => handleTypeChange(type)}
                className={`px-2.5 py-1.5 md:px-4 md:py-2 rounded-md text-xs md:text-sm font-medium transition-colors ${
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
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.0;
              canvasRef.current = gl.domElement;
            }}
          >
            <PerspectiveCamera makeDefault position={[-3, 9, 12]} fov={30} />
            <Floor />
            <Suspense>
              <ambientLight intensity={0.8} castShadow={false} />
              <hemisphereLight args={[0xffffff, 0x888888, 1]} />
              <Environment
                files="/hdrs/venice_sunset_1k.hdr"
                background={false}
              />
              {/* Base stand — always visible */}
              {baseStand && (
                <ModelErrorBoundary key={`eb-${baseStand.id}`}>
                  <BuildModel
                    key={baseStand.id}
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
