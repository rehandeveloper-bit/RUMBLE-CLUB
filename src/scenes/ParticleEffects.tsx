import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface ParticleSpawnOptions {
  spreadMin?: number;
  spreadMax?: number;
  upMin?: number;
  upMax?: number;
  sizeMin?: number;
  sizeMax?: number;
  lifeMin?: number;
  lifeMax?: number;
  gravity?: number;
  yJitter?: number;
}

export interface ParticleBurst {
  id: number;
  position: [number, number, number];
  color: string;
  count: number;
  createdAt: number;
  options?: ParticleSpawnOptions;
}

const burstQueue: ParticleBurst[] = [];
let burstCounter = 1;

export function spawnParticles(
  position: [number, number, number],
  color = '#FACC15',
  count = 10,
  options?: ParticleSpawnOptions
): void {
  burstQueue.push({
    id: burstCounter++,
    position,
    color,
    count,
    createdAt: performance.now(),
    options,
  });
  if (burstQueue.length > 36) {
    burstQueue.shift();
  }
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  spinOffset: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 200;
const _dummy = new THREE.Object3D();

export const ParticleEffects: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const pool = useMemo<ParticleSlot[]>(() => {
    const arr: ParticleSlot[] = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      arr.push({
        active: false,
        x: 0,
        y: -500,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        size: 0.1,
        gravity: 14,
        spinOffset: i * 0.7,
        color: new THREE.Color('#FACC15'),
      });
    }
    return arr;
  }, []);

  const cursorRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    while (burstQueue.length > 0) {
      const b = burstQueue.shift()!;
      const opts = b.options;
      const spreadMin = opts?.spreadMin ?? 2.0;
      const spreadMax = opts?.spreadMax ?? 7.8;
      const upMin = opts?.upMin ?? 2.5;
      const upMax = opts?.upMax ?? 7.5;
      const sizeMin = opts?.sizeMin ?? 0.1;
      const sizeMax = opts?.sizeMax ?? 0.22;
      const lifeMin = opts?.lifeMin ?? 0.45;
      const lifeMax = opts?.lifeMax ?? 0.8;
      const gravity = opts?.gravity ?? 14;
      const yJitter = opts?.yJitter ?? 0.3;

      for (let i = 0; i < b.count; i++) {
        const slot = pool[cursorRef.current];
        cursorRef.current = (cursorRef.current + 1) % MAX_PARTICLES;

        const angle = Math.random() * Math.PI * 2;
        const speed = spreadMin + Math.random() * Math.max(0.1, spreadMax - spreadMin);
        slot.active = true;
        slot.x = b.position[0] + (Math.random() - 0.5) * 0.38;
        slot.y = b.position[1] + Math.random() * yJitter;
        slot.z = b.position[2] + (Math.random() - 0.5) * 0.38;
        slot.vx = Math.cos(angle) * speed;
        slot.vy = upMin + Math.random() * Math.max(0.1, upMax - upMin);
        slot.vz = Math.sin(angle) * speed;
        slot.life = 0;
        slot.maxLife = lifeMin + Math.random() * Math.max(0.05, lifeMax - lifeMin);
        slot.size = sizeMin + Math.random() * Math.max(0.01, sizeMax - sizeMin);
        slot.gravity = gravity;
        slot.color.set(b.color);
      }
    }

    const inst = meshRef.current;
    if (!inst) return;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = pool[i];
      if (!p.active) {
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const t = 1 - p.life / p.maxLife;
      const scalePop = p.life < 0.08 ? THREE.MathUtils.lerp(0.55, 1.0, p.life / 0.08) : 1;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.size * t * scalePop);
      _dummy.rotation.set(p.life * 4.5 + p.spinOffset, p.life * 6.5, p.spinOffset);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
      inst.setColorAt(i, p.color);
    }

    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_PARTICLES]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={0.3} metalness={0.1} />
    </instancedMesh>
  );
};
