import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';

function Meal3DPlate() {
  return (
    <div className="w-full h-64">
      <Canvas camera={{ position: [0, 2, 4], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 5, 5]} intensity={1} color="#fff" />
        <pointLight position={[-3, 3, 3]} intensity={0.5} color="#CCFF00" />

        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.3}>
          <Plate />
        </Float>

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={2}
        />
      </Canvas>
    </div>
  );
}

function Plate() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Plate base */}
      <mesh position={[0, -0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.5, 1.4, 0.1, 32]} />
        <meshStandardMaterial color="#f5f5f5" metalness={0.3} roughness={0.4} />
      </mesh>

      {/* Food items as stylized 3D shapes */}
      {/* Protein (salmon) - orange/pink rounded */}
      <mesh position={[-0.4, 0, 0]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshStandardMaterial color="#FF6B6B" metalness={0.2} roughness={0.6} />
      </mesh>

      {/* Carbs (rice) - white small spheres */}
      <mesh position={[0.3, 0.1, 0.2]}>
        <dodecahedronGeometry args={[0.25, 0]} />
        <meshStandardMaterial color="#FFF8E7" metalness={0.1} roughness={0.8} />
      </mesh>
      <mesh position={[0.5, 0.05, -0.1]}>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#FFF8E7" metalness={0.1} roughness={0.8} />
      </mesh>

      {/* Vegetables (broccoli) - green */}
      <mesh position={[0.1, 0.2, 0.4]}>
        <coneGeometry args={[0.2, 0.4, 8]} />
        <meshStandardMaterial color="#4CAF50" metalness={0.1} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.25, 0.55]}>
        <coneGeometry args={[0.15, 0.3, 8]} />
        <meshStandardMaterial color="#66BB6A" metalness={0.1} roughness={0.7} />
      </mesh>

      {/* Avocado - green oval */}
      <mesh position={[-0.6, 0.1, -0.3]} rotation={[0.5, 0, 0]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#9CCC65" metalness={0.2} roughness={0.5} />
      </mesh>

      {/* Garnish - tiny yellow spheres */}
      <mesh position={[0.7, 0.15, 0.3]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#FFD54F" metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0.6, 0.12, 0.4]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshStandardMaterial color="#FFD54F" metalness={0.3} roughness={0.4} />
      </mesh>
    </group>
  );
}

export default Meal3DPlate;
