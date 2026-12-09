import * as THREE from 'three';

export interface SpectatorTarget {
  id: string;
  name: string;
  position: THREE.Vector3;
  active: boolean;
}

const targets = new Map<string, SpectatorTarget>();

export function updateSpectatorTarget(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  active: boolean
): void {
  let entry = targets.get(id);
  if (!entry) {
    entry = {
      id,
      name,
      position: new THREE.Vector3(x, y, z),
      active,
    };
    targets.set(id, entry);
  } else {
    entry.name = name;
    entry.position.set(x, y, z);
    entry.active = active;
  }
}

export function removeSpectatorTarget(id: string): void {
  targets.delete(id);
}

export function clearSpectatorTargets(): void {
  targets.clear();
}

export function getActiveSpectatorTargets(): SpectatorTarget[] {
  const list: SpectatorTarget[] = [];
  targets.forEach((t) => {
    if (t.active) list.push(t);
  });
  return list;
}
