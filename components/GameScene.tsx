import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import { Vector3, Quaternion, Matrix4 } from 'three';
import { Bot } from './Bot';
import { Collectibles } from './Collectibles';
import { Scenery } from './Scenery';
import { PlayerState, Collectible } from '../types';
import { audioService } from '../services/audioService';

// Constants
const PLANET_RADIUS = 25;
const MOVE_SPEED = 10;
const TURN_SPEED = 2.5;
const JUMP_FORCE = 14;
const GRAVITY = 28;

interface GameSceneProps {
  myId: string;
  players: PlayerState[];
  collectibles: Collectible[];
  inBattle: boolean;
  onUpdateMyPlayer: (pos: Vector3, quat: Quaternion) => void;
}

const PlayerController: React.FC<{ 
  myId: string; 
  players: PlayerState[]; 
  inBattle: boolean;
  onUpdate: (pos: Vector3, quat: Quaternion) => void 
}> = ({ myId, players, inBattle, onUpdate }) => {
  const { camera } = useThree();
  const myPlayer = players.find(p => p.id === myId);
  
  // Physics State
  const currentPos = useRef(new Vector3(0, PLANET_RADIUS, 0));
  const currentQuat = useRef(new Quaternion());
  const velocityY = useRef(0);
  const isGrounded = useRef(true);
  const initialized = useRef(false);
  
  // Input State
  const keys = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
        window.removeEventListener('keydown', down);
        window.removeEventListener('keyup', up);
    };
  }, []);

  // Initialize from server state once
  useEffect(() => {
    if (myPlayer && !initialized.current) {
      if (myPlayer.position) {
        currentPos.current.set(...myPlayer.position);
        currentQuat.current.set(...myPlayer.quaternion);
      } else {
        // Random Spawn
        const randomDir = new Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize();
        currentPos.current.copy(randomDir.multiplyScalar(PLANET_RADIUS));
        // Align up
        const up = currentPos.current.clone().normalize();
        const dummyFwd = new Vector3(0,0,1); 
        if (Math.abs(up.z) > 0.9) dummyFwd.set(1,0,0);
        
        const m = new Matrix4().lookAt(currentPos.current, currentPos.current.clone().add(dummyFwd), up);
        currentQuat.current.setFromRotationMatrix(m);
      }
      initialized.current = true;
    }
  }, [myPlayer]);

  useFrame((state, delta) => {
    if (!myPlayer || myPlayer.isDead) return;

    const pos = currentPos.current;
    const quat = currentQuat.current;
    const up = pos.clone().normalize();

    // Camera Follow Logic
    const camDist = 14 + (myPlayer.level * 0.5); 
    const camHeight = 8 + (myPlayer.level * 0.3);
    
    const localForward = new Vector3(0, 0, 1).applyQuaternion(quat);
    const idealOffset = localForward.clone().multiplyScalar(-camDist).add(up.clone().multiplyScalar(camHeight));
    const idealCamPos = pos.clone().add(idealOffset);

    camera.position.lerp(idealCamPos, 0.1);
    camera.up.copy(up); 
    
    // LOOK AT TARGET:
    // Looking significantly "above" the player relative to the ground moves the player down the screen
    // giving a better view of the horizon
    const lookTarget = pos.clone().add(up.clone().multiplyScalar(5.0)); 
    camera.lookAt(lookTarget);

    // Skip movement logic if in battle, but update cam
    if (inBattle) {
      onUpdate(pos, quat);
      return;
    }

    // Inputs
    const fwd = (keys.current['ArrowUp'] || keys.current['KeyW']) ? 1 : 0;
    const back = (keys.current['ArrowDown'] || keys.current['KeyS']) ? 1 : 0;
    const left = (keys.current['ArrowLeft'] || keys.current['KeyA']) ? 1 : 0;
    const right = (keys.current['ArrowRight'] || keys.current['KeyD']) ? 1 : 0;
    const jump = keys.current['Space'];

    const moveInput = fwd - back;
    const turnInput = left - right;

    // 1. Turn
    if (turnInput !== 0) {
      const qYaw = new Quaternion().setFromAxisAngle(up, turnInput * TURN_SPEED * delta);
      quat.premultiply(qYaw);
    }

    // 2. Jump Physics
    if (jump && isGrounded.current) {
        velocityY.current = JUMP_FORCE;
        isGrounded.current = false;
        audioService.playJump();
    }
    
    if (!isGrounded.current) {
        velocityY.current -= GRAVITY * delta;
    }

    // 3. Move
    if (moveInput !== 0) {
      const localRight = new Vector3(1, 0, 0).applyQuaternion(quat);
      const angle = (moveInput * MOVE_SPEED * delta) / PLANET_RADIUS;
      const qMove = new Quaternion().setFromAxisAngle(localRight, angle);
      
      pos.applyAxisAngle(localRight, angle);
      quat.premultiply(qMove);
    }

    // Apply Vertical Movement (Jump)
    const currentRadius = pos.length();
    let newRadius = currentRadius + velocityY.current * delta;
    
    if (newRadius < PLANET_RADIUS) {
        newRadius = PLANET_RADIUS;
        velocityY.current = 0;
        isGrounded.current = true;
    }
    
    pos.setLength(newRadius);

    // 4. Alignment Correction
    const currentUp = new Vector3(0, 1, 0).applyQuaternion(quat);
    const targetUp = pos.clone().normalize();
    const qCorrection = new Quaternion().setFromUnitVectors(currentUp, targetUp);
    quat.premultiply(qCorrection);
    
    onUpdate(pos, quat);
  });

  return null;
};

export const GameScene: React.FC<GameSceneProps> = ({ myId, players, collectibles, inBattle, onUpdateMyPlayer }) => {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[20, 20, 10]} intensity={1.2} castShadow shadow-mapSize={[1024, 1024]} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      <Environment preset="city" environmentIntensity={0.5} />

      <group>
        {/* The Tiny Planet */}
        <mesh receiveShadow castShadow>
          <sphereGeometry args={[PLANET_RADIUS, 64, 64]} />
          <meshToonMaterial color="#4f93f7" />
        </mesh>
        
        {/* Scenery Added Here */}
        <Scenery />
        
        <Collectibles items={collectibles} />

        {players.map((p) => !p.isDead && (
          <Bot key={p.id} player={p} isMe={p.id === myId} />
        ))}
        
        <PlayerController myId={myId} players={players} inBattle={inBattle} onUpdate={onUpdateMyPlayer} />
      </group>
    </>
  );
};
