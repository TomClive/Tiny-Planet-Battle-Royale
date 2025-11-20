import React, { useMemo } from 'react';
import { Vector3, Quaternion, Matrix4 } from 'three';
import { Outlines } from '@react-three/drei';

const PLANET_RADIUS = 25;
const NUM_TREES = 100;
const NUM_ROCKS = 50;

interface PropData {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: number;
}

const generateProps = (count: number): PropData[] => {
  const props: PropData[] = [];
  for (let i = 0; i < count; i++) {
    const vec = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
      .normalize()
      .multiplyScalar(PLANET_RADIUS);
    
    const up = vec.clone().normalize();
    const dummyFwd = new Vector3(1, 0, 0);
    if (Math.abs(up.x) > 0.9) dummyFwd.set(0, 0, 1);
    
    const m = new Matrix4().lookAt(vec, vec.clone().add(dummyFwd), up);
    // Random rotation around the "up" axis
    const rot = new Matrix4().makeRotationAxis(up, Math.random() * Math.PI * 2);
    m.multiply(rot);
    
    const q = new Quaternion().setFromRotationMatrix(m);
    const scale = 0.8 + Math.random() * 0.8;

    props.push({
      position: [vec.x, vec.y, vec.z],
      quaternion: [q.x, q.y, q.z, q.w],
      scale
    });
  }
  return props;
};

const Tree: React.FC<{ data: PropData }> = React.memo(({ data }) => {
  return (
    <group position={data.position} quaternion={data.quaternion} scale={[data.scale, data.scale, data.scale]}>
      {/* Trunk */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.2, 0.8, 6]} />
        <meshToonMaterial color="#5d4037" />
        <Outlines thickness={2} color="black" />
      </mesh>
      {/* Leaves */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.6, 1.2, 7]} />
        <meshToonMaterial color="#2e7d32" />
        <Outlines thickness={2} color="black" />
      </mesh>
       <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.45, 0.9, 7]} />
        <meshToonMaterial color="#4caf50" />
        <Outlines thickness={2} color="black" />
      </mesh>
    </group>
  );
});

const Rock: React.FC<{ data: PropData }> = React.memo(({ data }) => {
  return (
    <mesh 
      position={data.position} 
      quaternion={data.quaternion} 
      scale={[data.scale, data.scale, data.scale]}
      castShadow receiveShadow
    >
      {/* Embed rock slightly into ground */}
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshToonMaterial color="#78909c" />
      <Outlines thickness={2} color="black" />
    </mesh>
  );
});

export const Scenery: React.FC = () => {
  const trees = useMemo(() => generateProps(NUM_TREES), []);
  const rocks = useMemo(() => generateProps(NUM_ROCKS), []);

  return (
    <group>
      {trees.map((t, i) => <Tree key={`tree-${i}`} data={t} />)}
      {rocks.map((r, i) => <Rock key={`rock-${i}`} data={r} />)}
    </group>
  );
};
