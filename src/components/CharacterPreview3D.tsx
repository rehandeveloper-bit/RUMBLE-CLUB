import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CharacterModel } from '../characters/CharacterModel';
import type { CharacterAnimState } from '../game-state/types';

interface CharacterPreview3DProps {
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId: string;
  faceId: string;
  celebrationId: string;
  victoryPoseId: string;
  animState?: CharacterAnimState;
  heightClassName?: string;
}

const TurntableStage: React.FC<{
  characterId?: string;
  skinId: string;
  hatId: string;
  costumeId: string;
  faceId: string;
  celebrationId: string;
  victoryPoseId: string;
  animState: CharacterAnimState;
}> = ({
  characterId = 'char-classic',
  skinId,
  hatId,
  costumeId,
  faceId,
  celebrationId,
  victoryPoseId,
  animState,
}) => {
  const pedestalRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (pedestalRef.current && animState !== 'celebrate') {
      pedestalRef.current.rotation.y += delta * 0.35;
    }
  });

  return (
    <group position={[0, -0.25, 0]}>
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#7DD3FC', '#0F172A', 0.9]} />
      <directionalLight position={[4, 7, 5]} intensity={1.6} />
      <pointLight position={[-3, 3, 4]} intensity={1.1} color="#38BDF8" />
      <pointLight position={[3, 2, -3]} intensity={0.9} color="#F472B6" />

      <group ref={pedestalRef}>
        <CharacterModel
          characterId={characterId}
          skinId={skinId}
          hatId={hatId}
          costumeId={costumeId}
          faceId={faceId}
          celebrationId={celebrationId}
          victoryPoseId={victoryPoseId}
          animState={animState}
          scale={1.35}
        />
        <mesh position={[0, -1.25, 0]}>
          <cylinderGeometry args={[1.35, 1.5, 0.34, 28]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, -1.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.35, 0.06, 10, 32]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#F59E0B"
            emissiveIntensity={0.5}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  characterId = 'char-classic',
  skinId,
  hatId,
  costumeId,
  faceId,
  celebrationId,
  victoryPoseId,
  animState = 'victory',
  heightClassName = 'h-64',
}) => {
  return (
    <div
      className={`w-full ${heightClassName} rounded-2xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-slate-800 overflow-hidden relative`}
    >
      <Canvas
        dpr={[1, 1.5]}
        shadows={false}
        camera={{ fov: 38, position: [0, 0.65, 4.4], near: 0.1, far: 50 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <TurntableStage
          characterId={characterId}
          skinId={skinId}
          hatId={hatId}
          costumeId={costumeId}
          faceId={faceId}
          celebrationId={celebrationId}
          victoryPoseId={victoryPoseId}
          animState={animState}
        />
        <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.7} maxPolarAngle={1.65} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-medium text-slate-400">
        Drag to rotate 3D preview
      </div>
    </div>
  );
};
