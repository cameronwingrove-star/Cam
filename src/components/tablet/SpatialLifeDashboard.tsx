import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Text, MeshDistortMaterial, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface PillarNode {
  name: string;
  color: string;
  position: [number, number, number];
  progress: number; // 0 to 1
}

const pillars: PillarNode[] = [
  { name: 'Nutrition', color: '#10b981', position: [0, 2, 0], progress: 0.8 },
  { name: 'Mobility', color: '#f43f5e', position: [2, 0, 0], progress: 0.6 },
  { name: 'Wealth', color: '#3b82f6', position: [-2, 0, 0], progress: 0.9 },
  { name: 'Property', color: '#8b5cf6', position: [0, -2, 0], progress: 0.4 },
  { name: 'Driving', color: '#06b6d4', position: [1.4, 1.4, 0], progress: 0.3 },
  { name: 'Audit', color: '#f59e0b', position: [-1.4, 1.4, 0], progress: 0.7 },
];

const Pillar = ({ pillar }: { pillar: PillarNode }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      meshRef.current.position.y = pillar.position[1] + Math.sin(state.clock.elapsedTime) * 0.1;
    }
  });

  return (
    <group position={pillar.position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.3 + pillar.progress * 0.2, 32, 32]} />
        <MeshDistortMaterial
          color={pillar.color}
          distort={0.3}
          speed={2}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
      <Text
        position={[0, -0.6, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        {pillar.name}
      </Text>
    </group>
  );
};

export const SpatialLifeDashboard: React.FC = () => {
  return (
    <div className="h-[400px] w-full bg-slate-950 rounded-3xl border border-cyan-500/30 overflow-hidden relative">
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} castShadow />
        <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={0.5} />
        <group>
          {pillars.map((pillar) => (
            <Pillar key={pillar.name} pillar={pillar} />
          ))}
        </group>
        <Environment preset="city" />
      </Canvas>
      <div className="absolute top-4 left-4 text-[10px] text-cyan-300 font-mono">
        // 3D SPATIAL LIFE System
      </div>
    </div>
  );
};
