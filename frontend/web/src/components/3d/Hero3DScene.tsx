import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

function Hero3DScene() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#CCFF00" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4F46E5" />

        <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
          <TorusKnot />
        </Float>

        <FloatingShapes />
        <Stars radius={100} depth={50} count={5000} factor={4} fade speed={1} />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.5}
          maxPolarAngle={Math.PI / 2}
          minPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  );
}

function TorusKnot() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.2;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <mesh ref={meshRef}>
      <torusKnotGeometry args={[1, 0.3, 128, 16]} />
      <MeshDistortMaterial
        color="#CCFF00"
        attach="material"
        distort={0.3}
        speed={2}
        roughness={0.2}
        metalness={0.8}
      />
    </mesh>
  );
}

function FloatingShapes() {
  const shapes = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      position: [
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 10 - 5,
      ] as [number, number, number],
      scale: 0.2 + Math.random() * 0.4,
      rotationSpeed: 0.5 + Math.random(),
      type: i % 3,
    }));
  }, []);

  return (
    <>
      {shapes.map((shape, i) => (
        <FloatingShape key={i} {...shape} />
      ))}
    </>
  );
}

function FloatingShape({
  position,
  scale,
  rotationSpeed,
  type,
}: {
  position: [number, number, number];
  scale: number;
  rotationSpeed: number;
  type: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += 0.01 * rotationSpeed;
      meshRef.current.rotation.y += 0.015 * rotationSpeed;
      meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 0.5 + position[0]) * 0.002;
    }
  });

  const geometry = type === 0
    ? <boxGeometry args={[scale, scale, scale]} />
    : type === 1
    ? <octahedronGeometry args={[scale]} />
    : <tetrahedronGeometry args={[scale]} />;

  return (
    <mesh ref={meshRef} position={position}>
      {geometry}
      <meshStandardMaterial
        color={type === 0 ? '#4F46E5' : type === 1 ? '#CCFF00' : '#22C55E'}
        wireframe
        transparent
        opacity={0.6}
      />
    </mesh>
  );
}

export default Hero3DScene;
