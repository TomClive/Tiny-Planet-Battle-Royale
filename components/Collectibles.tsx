import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, Vector3 } from 'three';
import { Outlines } from '@react-three/drei';
import { Collectible } from '../types';

interface CollectiblesProps {
  items: Collectible[];
}

const FloatingCrystal: React.FC<{ position: [number, number, number]; color: string }> = ({ position, color }) => {
  const ref = useRef<Mesh>(null);
  const vec = new Vector3(...position);

  useFrame((state) => {
    if (ref.current) {
      // Spin
      ref.current.rotation.y += 0.02;
      ref.current.rotation.x += 0.01;
      
      // Float relative to planet surface (assuming planet center 0,0,0)
      const time = state.clock.elapsedTime;
      const floatHeight = 0.2 + Math.sin(time * 2) * 0.1;
      
      const direction = vec.clone().normalize();
      const targetPos = direction.multiplyScalar(25 + floatHeight); // Planet Radius 25
      ref.current.position.copy(targetPos);
      ref.current.lookAt(0, 0, 0);
    }
  });

  return (
    <mesh ref={ref} position={position}>
      <octahedronGeometry args={[0.3, 0]} />
      <meshToonMaterial color={color} emissive={color} emissiveIntensity={0.2} />
      <Outlines thickness={2} color="white" screenspace={false} opacity={0.5} transparent />
    </mesh>
  );
};

export const Collectibles: React.FC<CollectiblesProps> = ({ items }) => {
  return (
    <group>
      {items.map((item) => (
        <FloatingCrystal key={item.id} position={item.position} color="#00ffcc" />
      ))}
    </group>
  );
};