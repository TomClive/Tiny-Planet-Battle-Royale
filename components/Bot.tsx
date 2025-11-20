import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, Vector3, Quaternion } from 'three';
import { Html, Outlines } from '@react-three/drei';
import { PlayerState } from '../types';

interface BotProps {
  player: PlayerState;
  isMe: boolean;
}

export const Bot: React.FC<BotProps> = ({ player, isMe }) => {
  const ref = useRef<Mesh>(null);
  const bodyRef = useRef<Mesh>(null);
  
  const targetPos = useMemo(() => new Vector3(...player.position), [player.position]);
  const targetQuat = useMemo(() => new Quaternion(...player.quaternion), [player.quaternion]);

  useFrame((state, delta) => {
    if (ref.current && !isMe) {
      ref.current.position.lerp(targetPos, 15 * delta);
      ref.current.quaternion.slerp(targetQuat, 15 * delta);
    } else if (ref.current && isMe) {
       ref.current.position.copy(targetPos);
       ref.current.quaternion.copy(targetQuat);
    }

    // Walk Animation
    if (bodyRef.current) {
      // Base height is 0.4 to sit on ground (Box height 0.8 / 2)
      // Add a small bounce for walking
      bodyRef.current.position.y = 0.4 + Math.abs(Math.sin(state.clock.elapsedTime * 8)) * 0.1;
    }
  });

  const scale = 1 + (player.level - 1) * 0.3;

  return (
    <group>
      <mesh ref={ref}>
        <group scale={[scale, scale, scale]}>
          {/* Body */}
          {/* Position y=0.4 ensures the bottom of the 0.8 height box sits at 0 (local space) */}
          <mesh ref={bodyRef} position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.8, 0.8]} />
            <meshToonMaterial color={player.color} />
            <Outlines thickness={3} color="black" />
            
            {/* Eyes */}
            <mesh position={[0.2, 0.2, 0.41]}>
              <boxGeometry args={[0.15, 0.1, 0.05]} />
              <meshBasicMaterial color={player.isDead ? "black" : "cyan"} />
            </mesh>
            <mesh position={[-0.2, 0.2, 0.41]}>
              <boxGeometry args={[0.15, 0.1, 0.05]} />
              <meshBasicMaterial color={player.isDead ? "black" : "cyan"} />
            </mesh>

             {/* Level Antenna */}
             <mesh position={[0, 0.5, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 0.4]} />
                <meshToonMaterial color="gray" />
                <Outlines thickness={2} color="black" />
             </mesh>
             <mesh position={[0, 0.7, 0]}>
                <sphereGeometry args={[0.15]} />
                <meshToonMaterial 
                    color={player.isBot ? "orange" : "red"} 
                    emissive={player.isBot ? "orange" : "red"} 
                    emissiveIntensity={0.5} 
                />
                <Outlines thickness={2} color="black" />
             </mesh>
          </mesh>
        </group>

        {/* Floating Label */}
        <Html position={[0, scale + 1.2, 0]} center distanceFactor={15}>
          <div className="flex flex-col items-center pointer-events-none whitespace-nowrap">
            <div className="bg-black/60 px-2 py-0.5 rounded text-white text-[10px] font-bold backdrop-blur-sm border border-white/20">
              Lvl {player.level.toFixed(1)}
            </div>
            <div className={`text-xs font-bold mt-0.5 ${isMe ? 'text-yellow-300' : 'text-white'} drop-shadow-md text-shadow`}>
              {player.name} {player.isBot && <span className="text-[8px] opacity-70 ml-1">[BOT]</span>}
            </div>
          </div>
        </Html>
      </mesh>
    </group>
  );
};