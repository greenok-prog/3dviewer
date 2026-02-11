"use client";

import { Suspense, useRef, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Canvas, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  useGLTF,
  Html,
  useProgress,
  PerspectiveCamera,
} from "@react-three/drei";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Info, Settings, X, Loader2, RefreshCw, Layers } from "lucide-react";
import Link from "next/link";
import { useMediaQuery } from "@/hooks/use-mobile";
import { Environment } from "@react-three/drei";
import i18n from "@/i18n/client";
import StandGallery from "./StandGallery";
import { useParams } from "next/navigation";

// Типы вариантов стенда
export type StandVariant = "construction" | "design";

// Интерфейс для вариантов стенда
interface StandVariantInfo {
  id: StandVariant;
  name: string;
  url: string;
}

// Глобальный компонент загрузки, который отображается до инициализации Canvas
function GlobalLoader() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-50">
      <div className="flex flex-col items-center gap-4 p-6 bg-black/80 text-white rounded-lg shadow-lg">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-lg font-medium">Загрузка 3D модели...</p>
        <p className="text-sm text-gray-300">Пожалуйста, подождите</p>
      </div>
    </div>
  );
}

// Компонент для отображения ошибки WebGL
function WebGLErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black z-50">
      <div className="max-w-md p-6 bg-red-900/80 border border-red-700 text-white rounded-lg text-center">
        <h3 className="text-lg font-medium text-red-200 mb-2">
          Ошибка 3D рендеринга
        </h3>
        <p className="text-red-100 mb-4">
          Произошла ошибка WebGL (Context Lost). Это может быть вызвано
          ограничениями браузера или проблемами с видеокартой.
        </p>
        <div className="space-y-2">
          <Button variant="outline" className="w-full" onClick={onRetry}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Попробовать снова
          </Button>
          <p className="text-xs text-gray-400 mt-4">
            Рекомендации: закройте другие вкладки, обновите драйверы видеокарты
            или попробуйте другой браузер.
          </p>
        </div>
      </div>
    </div>
  );
}

// Компонент для пола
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

// Упрощенная модель без сложных оптимизаций
function Model({
  url,
  scale = 1,
  position = [0, 0, 0],
  onLoad,
  onError,
}: {
  url: string;
  scale?: number;
  position?: [number, number, number];
  onLoad?: (scene: THREE.Group) => void;
  onError?: (error: any) => void;
}) {
  const { scene } = useGLTF(url, undefined);
  const modelRef = useRef<THREE.Group>(null);

  // Простое клонирование сцены
  const clonedScene = useMemo(() => {
    console.log("Cloning scene");
    return scene.clone();
  }, [scene]);

  useEffect(() => {
    if (onLoad && clonedScene) {
      // console.log("Model loaded, applying visibility")

      // Ensure the model is visible and disable shadows
      clonedScene.traverse((node) => {
        if (node instanceof THREE.Mesh && node.material) {
          node.visible = true;
          node.castShadow = true;
          node.receiveShadow = true;

          const materials = Array.isArray(node.material)
            ? node.material
            : [node.material];

          materials.forEach((mat, i) => {
            const name = mat.name?.toLowerCase() || "";
            const isGlass = name.includes("glass") || name.includes("стекло");
            const isChrome =
              name.includes("chrome") ||
              name.includes("metal") ||
              name.includes("хром");
            if (isChrome) {
              const chromeMaterial = new THREE.MeshPhysicalMaterial({
                metalness: 1,
                roughness: 0,
                color: new THREE.Color(0xffffff),
                envMapIntensity: 2,
                reflectivity: 1,
                clearcoat: 1,
                clearcoatRoughness: 0,
              });

              node.material = chromeMaterial;
            }

            if (isGlass) {
              const glassMaterial = new THREE.MeshPhysicalMaterial({
                color: new THREE.Color(0xffffff),
                transparent: true,
                opacity: 0.05, // ещё более прозрачное
                roughness: 0,
                metalness: 0,
                transmission: 1,
                thickness: 0.01,
                ior: 1.0, // ближе к воздуху
                side: THREE.DoubleSide,
                depthWrite: false,
                envMapIntensity: 0, // отключим отражения
              });
              node.material = glassMaterial;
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

      onLoad(clonedScene);
    }
  }, [onLoad, clonedScene]);

  return (
    <primitive
      ref={modelRef}
      object={clonedScene}
      position={position}
      scale={scale}
      visible={true}
    />
  );
}

function Loader() {
  const { progress, active, errors } = useProgress();

  if (errors.length > 0) {
    return (
      <Html center>
        <div className="p-4 bg-red-900/80 border border-red-700 text-white rounded-lg">
          <p className="text-red-200 font-medium">Ошибка загрузки модели</p>
          <p className="text-sm text-red-300 mt-1">
            Пожалуйста, проверьте URL или формат файла
          </p>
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
          <p className="text-sm font-medium">
            {progress.toFixed(0)}% загружено
          </p>
        </div>
      </div>
    </Html>
  );
}

// онтролы камеры с возможностью сохранения/восстановления позиции
function CameraControls({
  cameraPosition,
  onCameraChange,
  onDoubleTap,
}: {
  cameraPosition?: { position: THREE.Vector3; target: THREE.Vector3 };
  onCameraChange?: (position: THREE.Vector3, target: THREE.Vector3) => void;
  onDoubleTap?: (point: THREE.Vector3) => void;
}) {
  const { camera, raycaster, scene, gl } = useThree();
  const controlsRef = useRef<any>(null);
  const tapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapTimeRef = useRef<number>(0);
  const lastTapPositionRef = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!onDoubleTap) return;

    const handleMouseDoubleClick = (event: MouseEvent) => {
      // Только если двойной клик средней кнопкой (button === 1)
      if (event.button === 1) {
        event.preventDefault();
        onDoubleTap(new THREE.Vector3(0, 0, 0)); // сброс камеры на центр
      }
    };

    const canvas = gl.domElement;
    canvas.addEventListener("dblclick", handleMouseDoubleClick);

    return () => {
      canvas.removeEventListener("dblclick", handleMouseDoubleClick);
    };
  }, [gl, onDoubleTap]);
  // Восстанавливаем позицию камеры при изменении cameraPosition
  useEffect(() => {
    if (cameraPosition && controlsRef.current) {
      camera.position.copy(cameraPosition.position);
      controlsRef.current.target.copy(cameraPosition.target);
      controlsRef.current.update();
    }
  }, [camera, cameraPosition]);

  // Сохраняем позицию камеры при её изменении
  useEffect(() => {
    if (!controlsRef.current || !onCameraChange) return;

    const saveCamera = () => {
      onCameraChange(
        camera.position.clone(),
        controlsRef.current.target.clone()
      );
    };

    // Добавляем обработчик события изменения камеры
    controlsRef.current.addEventListener("change", saveCamera);

    return () => {
      if (controlsRef.current) {
        controlsRef.current.removeEventListener("change", saveCamera);
      }
    };
  }, [camera, onCameraChange]);

  // Обработчик двойного тапа для мобильных устройств
  useEffect(() => {
    if (!onDoubleTap) return;

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;

      const now = Date.now();
      const touch = event.touches[0];
      const touchPosition = { x: touch.clientX, y: touch.clientY };

      // Проверяем, был ли это двойной тап
      if (
        lastTapTimeRef.current &&
        now - lastTapTimeRef.current < 300 &&
        lastTapPositionRef.current
      ) {
        // Проверяем, что тапы были примерно в одном месте
        const dx = touchPosition.x - lastTapPositionRef.current.x;
        const dy = touchPosition.y - lastTapPositionRef.current.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 30) {
          // Допустимое расстояние между тапами
          // Это двойной тап, вычисляем точку в 3D пространстве
          event.preventDefault();

          // Нормализуем координаты
          const canvas = gl.domElement;
          const rect = canvas.getBoundingClientRect();
          const x = +(((touchPosition.x - rect.left) / rect.width) * 2 - 1);
          const y = -((touchPosition.y - rect.top) / rect.height) * 2 + 1;
          const pointer = new THREE.Vector2(x, y);

          // Устанавливаем raycaster
          raycaster.setFromCamera(pointer, camera);

          // Проверяем пересечения с объектами сцены
          const intersects = raycaster.intersectObjects(scene.children, true);

          if (intersects.length > 0) {
            // Вызываем обработчик с точкой пересечения
            onDoubleTap(intersects[0].point);
          } else {
            // Если нет пересечений, используем точку на некотором расстоянии от камеры
            const targetPoint = new THREE.Vector3(0, 0, -5).applyMatrix4(
              camera.matrixWorld
            );
            onDoubleTap(targetPoint);
          }

          // Сбрасываем состояние
          lastTapTimeRef.current = 0;
          lastTapPositionRef.current = null;
          return;
        }
      }

      // Сохраняем информацию о текущем тапе
      lastTapTimeRef.current = now;
      lastTapPositionRef.current = touchPosition;
    };

    // Добавляем обработчик события
    const canvas = gl.domElement;
    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });

    return () => {
      canvas.removeEventListener("touchstart", handleTouchStart);
    };
  }, [camera, gl, onDoubleTap, raycaster, scene]);

  const handleReset = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const handleZoomIn = () => {
    if (controlsRef.current) {
      controlsRef.current.dollyIn(1.2);
    }
  };

  const handleZoomOut = () => {
    if (controlsRef.current) {
      controlsRef.current.dollyOut(1.2);
    }
  };

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.1}
        minDistance={1}
        maxDistance={100}
        enablePan={true}
        autoRotate={false}
      />
    </>
  );
}

// Компонент для установки черного фона
function BlackBackground() {
  const { gl } = useThree();

  // useEffect(() => {
  //   gl.setClearColor("#000000", 0.6)
  // }, [gl])

  return null;
}

function InfoPanel() {
  const [showInfo, setShowInfo] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const { id } = useParams<{ id: string }>();

  return (
    <div className="">
      <div className="flex">
        <a className="" href="/models">
          <Button className="absolute md:right-16 right-4 md:block bottom-4  md:top-4 z-99 bg-black/80 backdrop-blur-sm border-gray-700 hover:bg-gray-800 text-white border">
            Все модели
          </Button>
        </a>
        <div className="absolute top-4 left-4 z-10">
          <Button onClick={() => i18n.changeLanguage("en")}>English</Button>
          <Button onClick={() => i18n.changeLanguage("ru")}>Русский</Button>
          <StandGallery standId={id} />
        </div>
        {/* <Button
          variant="outline"
          size="icon"
          className="bg-black/80 backdrop-blur-sm border-gray-700 hover:bg-gray-800 text-white absolute top-4 right-4 z-10"
          onClick={() => setShowInfo(!showInfo)}
        >
          <Info className="h-4 w-4" />
        </Button>

        {showInfo && (
          <Card className="absolute top-14 right-4 z-99 p-4 mt-2 w-64 bg-black/80 backdrop-blur-sm border-gray-700 text-white">
            <h3 className="font-medium mb-2">Управление просмотром:</h3>
            <ul className="text-sm space-y-1 text-gray-300">
              <li>• Вращение: левая кнопка мыши</li>
              <li>• Перемещение: правая кнопка мыши</li>
              <li>• Масштабирование: колесо мыши</li>
              <li>• Сенсорный экран: два пальца для масштабирования и вращения</li>
              <li>• Двойной тап: приближение к точке</li>
            </ul>
          </Card>
        )} */}
      </div>
    </div>
  );
}

// Компонент для переключения между вариантами стенда
function VariantSwitcher({
  variants,
  currentVariant,
  onVariantChange,
}: {
  variants: StandVariantInfo[];
  currentVariant: StandVariant;
  onVariantChange: (variant: StandVariant) => void;
}) {
  const { t } = useTranslation();
  return (
    <Card className="p-2 bg-black/80 backdrop-blur-sm border-gray-700 text-white min-w-[230px] max-w-[230px]">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 px-2 py-1">
          <Layers className="h-4 w-4 text-gray-400" />
          <span className="text-sm font-medium">{t("view_variants")}</span>
        </div>
        <div className="flex flex-wrap gap-2 p-1">
          {variants.map((variant) => (
            <Button
              key={variant.id}
              size="sm"
              variant={currentVariant === variant.id ? "outline" : "default"}
              onClick={() => onVariantChange(variant.id)}
            >
              {variant.name}
            </Button>
          ))}
        </div>
      </div>
    </Card>
  );
}

interface AdjustableModelViewerProps {
  modelUrl?: string;
  constructionUrl?: string;
  designUrl?: string;
}
export default function AdjustableModelViewer({
  modelUrl = "/exhibition-stand.glb",
  constructionUrl,
  designUrl,
}: AdjustableModelViewerProps) {
  // Определяем варианты стенда (только конструкция и дизайн)
  const { t, i18n } = useTranslation();

  const standVariants = useMemo<StandVariantInfo[]>(
    () => [
      {
        id: "construction",
        name: t("construction"),
        url: constructionUrl || modelUrl,
      },
      { id: "design", name: t("design"), url: designUrl || modelUrl },
    ],
    [modelUrl, constructionUrl, designUrl, i18n.language]
  );

  // Состояние для текущего варианта стенда
  const [currentVariant, setCurrentVariant] = useState<StandVariant>("design");

  // Получаем URL текущего варианта
  const currentModelUrl = useMemo(() => {
    const variant = standVariants.find((v) => v.id === currentVariant);
    return variant ? variant.url : modelUrl;
  }, [currentVariant, standVariants, modelUrl, i18n.language]);

  const [modelScale, setModelScale] = useState(1);
  const [modelPosition, setModelPosition] = useState<[number, number, number]>([
    0, 0, 0,
  ]);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelSize, setModelSize] = useState<THREE.Vector3 | null>(null);
  const [autoFitApplied, setAutoFitApplied] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [isCanvasLoading, setIsCanvasLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [webGLContextLost, setWebGLContextLost] = useState(false);

  // Состояние для хранения позиции камеры
  const [cameraPosition, setCameraPosition] = useState<
    | {
        position: THREE.Vector3;
        target: THREE.Vector3;
      }
    | undefined
  >(undefined);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const scaleRef = useRef(modelScale);
  const positionRef = useRef(modelPosition);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Update refs when state changes
  useEffect(() => {
    scaleRef.current = modelScale;
  }, [modelScale]);

  useEffect(() => {
    positionRef.current = modelPosition;
  }, [modelPosition]);

  // Обработчик события потери WebGL контекста
  useEffect(() => {
    const handleContextLost = () => {
      console.error("WebGL context lost");
      setWebGLContextLost(true);
    };

    // Добавляем слушатель события потери контекста
    if (typeof window !== "undefined") {
      window.addEventListener("webglcontextlost", handleContextLost, false);

      return () => {
        window.removeEventListener("webglcontextlost", handleContextLost);
      };
    }
  }, []);

  // Обработчик изменения варианта стенда
  const handleVariantChange = (variant: StandVariant) => {
    // Сохраняем текущий вариант
    setCurrentVariant(variant);

    // Показываем индикатор загрузки при смене модели
    setIsCanvasLoading(true);

    // Сбрасываем флаг автоматического масштабирования
    // чтобы новая модель была правильно масштабирована
    // setAutoFitApplied(false)
  };

  // Обработчик изменения позиции камеры
  const handleCameraChange = (
    position: THREE.Vector3,
    target: THREE.Vector3
  ) => {
    setCameraPosition({ position, target });
  };

  // Обработчик двойного тапа для приближения
  const handleDoubleTap = (point: THREE.Vector3) => {
    if (!cameraPosition) return;

    // Создаем новую позицию камеры, приближенную к точке тапа
    const direction = new THREE.Vector3()
      .subVectors(point, cameraPosition.position)
      .normalize();
    const newPosition = new THREE.Vector3()
      .copy(cameraPosition.position)
      .addScaledVector(direction, 2);

    // Обновляем позицию камеры
    setCameraPosition({
      position: newPosition,
      target: point,
    });
  };

  const handleModelLoad = (scene: THREE.Group) => {
    // console.log("Model loaded callback triggered")
    setModelLoaded(true);
    setLoadError(null);
    // Отключаем глобальный индикатор загрузки
    setIsCanvasLoading(false);

    // Calculate model size
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    // console.log("Model size:", size)
    setModelSize(size);

    // Auto-fit model on first load, but only if we haven't manually set scale
    if (!autoFitApplied) {
      // Добавляем небольшую задержку перед автоматическим масштабированием
      setTimeout(() => {
        fitModelToView(size);
        setAutoFitApplied(true);
      }, 100);
    }
  };

  const handleModelError = (error: any) => {
    console.error("Error loading model:", error);
    setLoadError(
      "Не удалось загрузить 3D модель. Пожалуйста, проверьте URL или формат файла."
    );
    setIsCanvasLoading(false);
  };

  const resetModel = () => {
    setModelScale(1);
    setModelPosition([0, 0, 0]);
  };

  const fitModelToView = (size = modelSize) => {
    if (!size) return;

    // Calculate appropriate scale based on model size
    const maxDimension = Math.max(size.x, size.y, size.z);
    // Если размер модели слишком мал, установим минимальный масштаб
    if (maxDimension < 0.1) {
      setModelScale(1);
      return;
    }

    const targetSize = 5; // Target size in world units
    const newScale = targetSize / maxDimension;

    // Установим безопасные границы для масштаба
    const safeScale = Math.max(0.01, Math.min(newScale, 10));

    console.log("Fitting model to view, scale:", safeScale);

    // Only update if the scale is significantly different to avoid jumps
    if (Math.abs(scaleRef.current - safeScale) > 0.01) {
      setModelScale(safeScale);
    }

    // Center the model
    setModelPosition([0, 0, 0]);
  };

  // Safe scale setter that prevents jumps
  const updateModelScale = (newScale: number) => {
    // Prevent scale from jumping to 0
    if (newScale <= 0.01) newScale = 0.01;

    // Only update if the change is significant
    if (Math.abs(scaleRef.current - newScale) > 0.001) {
      setModelScale(newScale);
    }
  };

  // Функция для перезагрузки после потери контекста
  const handleRetryAfterContextLost = () => {
    setWebGLContextLost(false);
    setIsCanvasLoading(true);
    setModelLoaded(false);
    setAutoFitApplied(false);

    // Перезагружаем страницу, так как восстановление контекста может быть ненадежным
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  // Определяем, нужно ли показывать запасной вариант
  const showFallback =
    webGLContextLost ||
    loadError ===
      "Ошибка инициализации 3D сцены. Пожалуйста, обновите страницу.";

  return (
    <div className="relative w-full h-full bg-black">
      {/* Глобальный индикатор загрузки */}
      {isCanvasLoading && !showFallback && <GlobalLoader />}

      {/* Запасной вариант при потере WebGL контекста */}
      {showFallback && (
        <WebGLErrorFallback onRetry={handleRetryAfterContextLost} />
      )}

      {/* Сообщение об ошибке загрузки */}
      {loadError && !showFallback && (
        <div className="absolute inset-0 flex items-center justify-center z-50 bg-black/80">
          <div className="p-6 bg-red-900/80 border border-red-700 rounded-lg max-w-md text-white">
            <h3 className="text-lg font-medium text-red-200 mb-2">
              Ошибка загрузки
            </h3>
            <p className="text-red-100">{loadError}</p>
            <Button
              variant="outline"
              className="mt-4 border-red-700 hover:bg-red-800"
              onClick={() =>
                typeof window !== "undefined" ? window?.location.reload() : {}
              }
            >
              Попробовать снова
            </Button>
          </div>
        </div>
      )}

      {!showFallback && (
        <>
          <InfoPanel />

          {/* Переключатель вариантов стенда */}
          {(showControls || !isMobile) && (
            <div className="absolute top-8 right-4 md:right-auto md:left-1/2 transform md:-translate-x-1/2 z-10">
              <VariantSwitcher
                variants={standVariants}
                currentVariant={currentVariant}
                onVariantChange={handleVariantChange}
              />
            </div>
          )}

          {/* Кнопка для показа/скрытия панели управления на мобильных устройствах */}
          {isMobile && (
            <div className="absolute top-4 right-4 z-[9999] pointer-events-auto">
              <Button
                variant="outline"
                size="icon"
                className="bg-black/80 backdrop-blur-sm border-gray-700 hover:bg-gray-800 text-white"
                onClick={() => setShowControls(!showControls)}
              >
                {showControls ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Settings className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}

          {/* Model controls panel - адаптивное расположение */}
          {(!isMobile || showControls) && (
            <div
              className={`absolute ${
                isMobile ? "bottom-16 right-4" : "left-4 top-4"
              } z-10`}
            ></div>
          )}
        </>
      )}

      {/* Добавим проверку на загруженность модели */}
      {!showFallback && (
        <div className="w-full h-full">
          <Canvas
            shadows={false} // отключаем полностью
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            onCreated={({ gl }) => {
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.0;
              // gl.setClearColor(new THREE.Color("#000000"), 1.0)
              canvasRef.current = gl.domElement;
            }}
          >
            {/* Компонент для установки черного фона */}
            {/* <BlackBackground /> */}

            <PerspectiveCamera makeDefault position={[10, 10, 10]} fov={45} />

            <Floor />

            <Suspense>
              <ambientLight intensity={0.8} castShadow={false} />
              <hemisphereLight args={[0xffffff, 0x888888, 1]} />

              <Environment
                files="/hdrs/venice_sunset_1k.hdr"
                background={false}
              />

              <Model
                url={currentModelUrl}
                scale={modelScale}
                position={modelPosition}
                onLoad={handleModelLoad}
                onError={handleModelError}
              />
              <CameraControls
                cameraPosition={cameraPosition}
                onCameraChange={handleCameraChange}
                onDoubleTap={handleDoubleTap}
              />
            </Suspense>
          </Canvas>
        </div>
      )}

      {/* Добавим отладочную информацию */}
      {/* {process.env.NODE_ENV === "development" && !showFallback && (
        <div className="absolute bottom-4 left-4 z-10 bg-black/80 p-2 rounded text-xs text-gray-300">
          <div>Модель загружена: {modelLoaded ? "Да" : "Нет"}</div>
          <div>Вариант: {currentVariant}</div>
          <div>Масштаб: {modelScale.toFixed(2)}</div>
          <div>Позиция: [{modelPosition.map((p) => p.toFixed(2)).join(", ")}]</div>
        </div>
      )} */}
    </div>
  );
}
