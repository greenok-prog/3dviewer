import { ContactShadows } from "@react-three/drei";

// Пол сцены: матовый (не отражающий — MeshReflectorMaterial убран, давал
// мерцание/z-fighting при вращении камеры и отражение не нужно по дизайну)
// плюс мягкая контактная тень под моделью для ощущения "веса".
// Пол чуть ниже y=0, чтобы не совпадать по глубине с основанием модели
// (обычно стоящей ровно на y=0) — иначе получается z-fighting и края/углы
// "трясутся" при движении камеры.
export default function StudioFloor() {
  return (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        receiveShadow
      >
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#1a1a1a" roughness={1} metalness={0} />
      </mesh>
      <ContactShadows
        position={[0, -0.01, 0]}
        opacity={0.55}
        scale={30}
        blur={2.5}
        far={10}
        resolution={1024}
        color="#000000"
      />
    </>
  );
}
