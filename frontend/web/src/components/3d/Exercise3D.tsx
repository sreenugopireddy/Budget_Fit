import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Html } from '@react-three/drei';
import * as THREE from 'three';

interface Exercise3DProps {
  exerciseName?: string;
  sets?: string;
  reps?: string;
}

function Exercise3D({ exerciseName, sets = '3', reps = '12' }: Exercise3DProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  void exerciseName; void sets; void reps; // Props for parent component display

  return (
    <div
      className="w-full h-48 cursor-pointer"
      onClick={() => setIsAnimating(!isAnimating)}
    >
      <Canvas camera={{ position: [0, 1, 3], fov: 45 }}>
        <ambientLight intensity={0.6} />
        <pointLight position={[5, 5, 5]} intensity={1} color="#fff" />
        <pointLight position={[-3, 3, 3]} intensity={0.5} color="#CCFF00" />

        <Float speed={1} rotationIntensity={0.1} floatIntensity={0.2}>
          <ExerciseModel isAnimating={isAnimating} />
        </Float>

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={!isAnimating}
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* Exercise info overlay */}
      <div className="absolute bottom-2 left-0 right-0 text-center pointer-events-none">
        <Html center>
          <div className="bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs">
            {isAnimating ? '▶ Playing...' : 'Tap to animate'}
          </div>
        </Html>
      </div>
    </div>
  );
}

function ExerciseModel({ isAnimating }: { isAnimating: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const barbellRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (isAnimating && barbellRef.current) {
      // Lifting animation
      const t = state.clock.elapsedTime;
      barbellRef.current.position.y = 0.5 + Math.sin(t * 3) * 0.3;
    }
  });

  return (
    <group ref={groupRef} scale={0.8}>
      {/* Dumbbell/Barbell */}
      <group ref={barbellRef} position={[0, 0.5, 0]}>
        {/* Bar */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 2, 16]} />
          <meshStandardMaterial color="#888" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Left weight */}
        <mesh position={[-0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.1, 32]} />
          <meshStandardMaterial color="#333" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Right weight */}
        <mesh position={[0.7, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.1, 32]} />
          <meshStandardMaterial color="#333" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Left collar */}
        <mesh position={[-0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
          <meshStandardMaterial color="#CCFF00" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Right collar */}
        <mesh position={[0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
          <meshStandardMaterial color="#CCFF00" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      {/* Bench */}
      <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.8, 1.5, 0.15]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.3} roughness={0.8} />
      </mesh>

      {/* Bench legs */}
      <mesh position={[-0.3, -0.5, 0.6]}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
        <meshStandardMaterial color="#333" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0.3, -0.5, 0.6]}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
        <meshStandardMaterial color="#333" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-0.3, -0.5, -0.6]}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
        <meshStandardMaterial color="#333" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0.3, -0.5, -0.6]}>
        <boxGeometry args={[0.08, 0.5, 0.08]} />
        <meshStandardMaterial color="#333" metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
}

export default Exercise3D;
