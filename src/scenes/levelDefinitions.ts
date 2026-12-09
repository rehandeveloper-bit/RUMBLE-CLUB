import type { MapId } from '../game-state/types';

export interface PlatformDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  texture?:
    | 'grid'
    | 'checker'
    | 'rainbow'
    | 'ice'
    | 'hazard'
    | 'safe'
    | 'neon'
    | 'basalt'
    | 'moss'
    | 'candy'
    | 'cloud'
    | 'biscuit';
  shape?: 'box' | 'cylinder';
  slippery?: boolean;
  rotationX?: number;
  rotationZ?: number;
  safeZone?: boolean;
  finishZone?: boolean;
}

export interface MovingPlatformDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  axis: 'x' | 'y' | 'z';
  range: number;
  speed: number;
  phase?: number;
  color: string;
  texture?: PlatformDef['texture'];
}

export interface RotatingPlatformDef {
  id: string;
  position: [number, number, number];
  radius: number;
  height?: number;
  speed: number;
  color: string;
  hasSweeperArm?: boolean;
  sweeperHeight?: number;
  sweeperLength?: number;
  sweeperTheme?: 'hazard' | 'lollipop';
}

export interface RotatingBridgeDef {
  id: string;
  position: [number, number, number];
  length: number;
  width: number;
  height?: number;
  speed: number;
  phase?: number;
  color: string;
}

export interface RotatingHammerDef {
  id: string;
  pivot: [number, number, number];
  armLength: number;
  headSize: [number, number, number];
  speed: number;
  phase?: number;
  axis?: 'z' | 'y';
  color: string;
}

export interface JumpPadDef {
  id: string;
  position: [number, number, number];
  radius: number;
  boostY: number;
  boostZ?: number;
  color: string;
  theme?: 'pad' | 'leaf' | 'marshmallow';
}

export interface SwingingObstacleDef {
  id: string;
  pivot: [number, number, number];
  length: number;
  ballRadius: number;
  maxAngle: number;
  speed: number;
  phase?: number;
  color: string;
  theme?: 'ball' | 'log';
}

export interface SpinningRollerDef {
  id: string;
  position: [number, number, number];
  length: number;
  radius: number;
  speed: number;
  axis?: 'x' | 'y';
  color: string;
}

export interface MovingWallDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  axis: 'x' | 'y' | 'z';
  range: number;
  speed: number;
  phase?: number;
  color: string;
}

export interface FallingTileDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  respawn?: boolean;
  ringIndex?: number;
}

export interface BumperDef {
  id: string;
  position: [number, number, number];
  radius: number;
  height: number;
  color: string;
  bounceForce?: number;
  theme?: 'arcade' | 'snow';
}

export interface WindZoneDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  cycleSec: number;
  forwardForce: number;
  sideForce: number;
  color: string;
}

export interface SpeedBoosterDef {
  id: string;
  position: [number, number, number];
  size: [number, number];
  boostSpeed: number;
  dirX?: number;
  dirZ?: number;
  color: string;
}

export interface FallingRockDef {
  id: string;
  position: [number, number, number];
  dropHeight: number;
  radius: number;
  cycleSec: number;
  phase?: number;
  color: string;
}

export interface TiltingBridgeDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  maxAngle: number;
  speed: number;
  phase?: number;
  color: string;
}

export interface SteamVentDef {
  id: string;
  position: [number, number, number];
  radius: number;
  height: number;
  cycleSec: number;
  phase?: number;
  color: string;
}

export interface RollingHazardDef {
  id: string;
  startPos: [number, number, number];
  endPos: [number, number, number];
  radius: number;
  speed: number;
  phase?: number;
  kind: 'snowball' | 'watermelon' | 'orange' | 'berry';
}

export interface LaserGateDef {
  id: string;
  position: [number, number, number];
  width: number;
  height: number;
  cycleSec: number;
  phase?: number;
}

export interface SwayingBridgeDef {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  maxRoll: number;
  swayX: number;
  speed: number;
  phase?: number;
  color: string;
  hasSideRopes?: boolean;
}

export interface TunnelArchDef {
  id: string;
  position: [number, number, number];
  length: number;
  width: number;
  height: number;
  theme: 'frozen' | 'candy-rails';
  rotationX?: number;
}

export interface FloorArrowDef {
  id: string;
  position: [number, number, number];
  rotationY?: number;
  rotationX?: number;
  color: string;
  scale?: number;
}

export interface CheckpointDef {
  id: string;
  index: number;
  position: [number, number, number];
  width: number;
}

export interface MapCourseData {
  id: MapId;
  spawnCenter: [number, number, number];
  fallY: number;
  finishZ: number | null;
  finishY?: number;
  isSurvivalArena?: boolean;
  platforms: PlatformDef[];
  movingPlatforms: MovingPlatformDef[];
  rotatingPlatforms: RotatingPlatformDef[];
  rotatingBridges: RotatingBridgeDef[];
  rotatingHammers: RotatingHammerDef[];
  jumpPads: JumpPadDef[];
  swingingObstacles: SwingingObstacleDef[];
  spinningRollers: SpinningRollerDef[];
  movingWalls: MovingWallDef[];
  fallingTiles: FallingTileDef[];
  bumpers: BumperDef[];
  windZones: WindZoneDef[];
  speedBoosters: SpeedBoosterDef[];
  fallingRocks: FallingRockDef[];
  tiltingBridges: TiltingBridgeDef[];
  steamVents: SteamVentDef[];
  rollingHazards: RollingHazardDef[];
  laserGates: LaserGateDef[];
  swayingBridges: SwayingBridgeDef[];
  tunnelArches: TunnelArchDef[];
  floorArrows: FloorArrowDef[];
  checkpoints: CheckpointDef[];
  waypoints: [number, number, number][];
}

function buildTileBridge(
  prefix: string,
  startZ: number,
  rows: number,
  cols: number,
  y: number,
  colorA: string,
  colorB: string,
  respawn = true
): FallingTileDef[] {
  const tiles: FallingTileDef[] = [];
  const tileW = 3.35;
  const tileD = 3.35;
  const totalW = cols * tileW;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = -totalW / 2 + tileW / 2 + c * tileW;
      const z = startZ - r * (tileD + 0.14);
      tiles.push({
        id: `${prefix}-${r}-${c}`,
        position: [x, y, z],
        size: [tileW - 0.16, 0.55, tileD - 0.16],
        color: (r + c) % 2 === 0 ? colorA : colorB,
        respawn,
      });
    }
  }
  return tiles;
}

/**
 * Predictable 3-phase wind vector shared identically by WindZone visual streamlines and Player/Bot physics.
 */
export function evaluateWindVector(
  wind: WindZoneDef,
  nowSec: number
): { fx: number; fz: number; phaseLabel: 'TAILWIND' | 'RIGHT' | 'LEFT' } {
  const norm = ((nowSec % wind.cycleSec) + wind.cycleSec) % wind.cycleSec / wind.cycleSec;
  if (norm < 0.34) {
    return { fx: 0, fz: -wind.forwardForce, phaseLabel: 'TAILWIND' };
  }
  if (norm < 0.67) {
    return { fx: wind.sideForce, fz: -wind.forwardForce * 0.65, phaseLabel: 'RIGHT' };
  }
  return { fx: -wind.sideForce, fz: -wind.forwardForce * 0.65, phaseLabel: 'LEFT' };
}

/**
 * Sample deterministic directional wind or speed-booster zone forces at world position (x, y, z).
 */
export function sampleZoneForces(
  mapId: MapId,
  x: number,
  y: number,
  z: number,
  nowSec: number
): {
  windX: number;
  windZ: number;
  boosterSpeed: number | null;
  boostDirX: number;
  boostDirZ: number;
} {
  const course = COURSE_DATA[mapId];
  let windX = 0;
  let windZ = 0;
  let boosterSpeed: number | null = null;
  let boostDirX = 0;
  let boostDirZ = -1;

  if (!course) {
    return { windX, windZ, boosterSpeed, boostDirX, boostDirZ };
  }

  for (let i = 0; i < course.windZones.length; i++) {
    const wz = course.windZones[i];
    if (
      Math.abs(x - wz.position[0]) <= wz.size[0] / 2 &&
      Math.abs(y - wz.position[1]) <= wz.size[1] / 2 &&
      Math.abs(z - wz.position[2]) <= wz.size[2] / 2
    ) {
      const vec = evaluateWindVector(wz, nowSec);
      windX += vec.fx;
      windZ += vec.fz;
    }
  }

  for (let i = 0; i < course.speedBoosters.length; i++) {
    const sb = course.speedBoosters[i];
    if (
      Math.abs(x - sb.position[0]) <= sb.size[0] / 2 &&
      Math.abs(y - (sb.position[1] + 0.8)) <= 1.8 &&
      Math.abs(z - sb.position[2]) <= sb.size[1] / 2
    ) {
      boosterSpeed = sb.boostSpeed;
      boostDirX = sb.dirX ?? 0;
      boostDirZ = sb.dirZ ?? -1;
    }
  }

  return { windX, windZ, boosterSpeed, boostDirX, boostDirZ };
}

export const COURSE_DATA: Record<MapId, MapCourseData> = {
  /* ========================================================================
   * 1. SKY RUSH: Floating-Island Obstacle Race
   *    Start Deck -> Cloud Hops (safe wide pads vs shorter narrow shortcut)
   *    -> Recovery Platform -> Rotating Sweepers -> Moving Bridge
   *    -> Checkpoint -> Wind Boost Lane -> Final Ramp -> Finish
   * ====================================================================== */
  'sky-rush': {
    id: 'sky-rush',
    spawnCenter: [0, 2.2, 4],
    fallY: -12,
    finishZ: -152.5,
    finishY: 3.0,
    platforms: [
      { id: 'sr-start', position: [0, 0, 0], size: [18, 1.5, 16], color: '#F8FAFC', texture: 'cloud' },

      // Cloud Hops — Left Safe Wide Route
      { id: 'sr-safe-1', position: [-4.4, 0.2, -13.5], size: [6.4, 1.2, 6.4], color: '#F8FAFC', texture: 'cloud', shape: 'cylinder' },
      { id: 'sr-safe-2', position: [-5.4, 0.5, -22.0], size: [6.4, 1.2, 6.4], color: '#E0F2FE', texture: 'cloud', shape: 'cylinder' },
      { id: 'sr-safe-3', position: [-4.4, 0.8, -30.5], size: [6.4, 1.2, 6.4], color: '#F8FAFC', texture: 'cloud', shape: 'cylinder' },

      // Cloud Hops — Right Risky Shortcut Route (smaller pads + jump pad boost)
      { id: 'sr-short-1', position: [4.8, 0.3, -13.2], size: [3.8, 1.2, 4.4], color: '#BAE6FD', texture: 'cloud' },
      { id: 'sr-short-2', position: [4.8, 0.6, -20.5], size: [3.8, 1.2, 4.4], color: '#7DD3FC', texture: 'cloud' },
      { id: 'sr-short-3', position: [4.8, 0.9, -28.0], size: [4.2, 1.2, 4.8], color: '#38BDF8', texture: 'cloud' },

      // Large Recovery Island after Cloud Hops
      { id: 'sr-recovery', position: [0, 0.9, -40.0], size: [18, 1.5, 9], color: '#34D399', texture: 'safe', safeZone: true },

      // Rotating Sweepers Island Deck
      { id: 'sr-sweeper-deck', position: [0, 0.9, -57.0], size: [16, 1.5, 20], color: '#E0F2FE', texture: 'cloud' },

      // Checkpoint Safe Island after Moving Bridge
      { id: 'sr-cp-pad', position: [0, 0.9, -92.0], size: [16, 1.5, 10], color: '#34D399', texture: 'safe', safeZone: true },

      // Wind Boost Lane Sky Runway
      { id: 'sr-wind-deck', position: [0, 0.9, -114.5], size: [15, 1.5, 30], color: '#BAE6FD', texture: 'cloud' },

      // Final Sightline Ramp -> Finish Platform
      { id: 'sr-final-ramp', position: [0, 1.75, -137.5], size: [14, 1.2, 13], rotationX: 0.10, color: '#FBBF24', texture: 'grid' },
      { id: 'sr-finish', position: [0, 2.2, -152.5], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [
      { id: 'sr-bridge-1', position: [-2.0, 0.9, -72.5], size: [9.0, 1.3, 6.5], axis: 'x', range: 3.6, speed: 1.45, color: '#38BDF8', texture: 'cloud' },
      { id: 'sr-bridge-2', position: [2.0, 0.9, -81.5], size: [9.0, 1.3, 6.5], axis: 'x', range: 3.6, speed: 1.45, phase: Math.PI, color: '#0EA5E9', texture: 'cloud' },
    ],
    rotatingPlatforms: [],
    rotatingBridges: [],
    rotatingHammers: [
      { id: 'sr-swp-1', pivot: [0, 2.55, -52.5], armLength: 5.2, headSize: [1.3, 0.75, 4.8], speed: 1.4, axis: 'y', color: '#FB7185' },
      { id: 'sr-swp-2', pivot: [0, 2.55, -61.5], armLength: 5.2, headSize: [1.3, 0.75, 4.8], speed: -1.55, phase: Math.PI / 2, axis: 'y', color: '#F59E0B' },
    ],
    jumpPads: [
      { id: 'sr-short-jp', position: [4.8, 1.55, -28.0], radius: 1.45, boostY: 16.0, boostZ: -8.5, color: '#38BDF8', theme: 'pad' },
    ],
    swingingObstacles: [],
    spinningRollers: [],
    movingWalls: [],
    fallingTiles: [],
    bumpers: [],
    windZones: [
      { id: 'sr-wind-1', position: [0, 2.8, -114.5], size: [14, 3.6, 28], cycleSec: 7.5, forwardForce: 5.2, sideForce: 4.2, color: '#22D3EE' },
    ],
    speedBoosters: [],
    fallingRocks: [],
    tiltingBridges: [],
    steamVents: [],
    rollingHazards: [],
    laserGates: [],
    swayingBridges: [],
    tunnelArches: [],
    floorArrows: [
      { id: 'sr-arr-1', position: [-4.4, 0.85, -13.5], color: '#38BDF8', scale: 1.1 },
      { id: 'sr-arr-2', position: [4.8, 0.95, -13.2], color: '#FACC15', scale: 0.9 },
      { id: 'sr-arr-3', position: [0, 1.72, -104], color: '#0284C7', scale: 1.3 },
      { id: 'sr-arr-4', position: [0, 2.45, -137.5], rotationX: 0.1, color: '#FFFFFF', scale: 1.35 },
    ],
    checkpoints: [
      { id: 'sr-cp-1', index: 1, position: [0, 1.65, -92.0], width: 15 },
    ],
    waypoints: [
      [0, 1.2, -6],
      [-4.4, 1.4, -13.5],
      [-5.4, 1.7, -22.0],
      [-4.4, 2.0, -30.5],
      [0, 2.0, -40.0],
      [0, 2.0, -52.5],
      [0, 2.0, -61.5],
      [0, 2.0, -72.5],
      [0, 2.0, -81.5],
      [0, 2.0, -92.0],
      [0, 2.0, -114.5],
      [0, 2.6, -137.5],
      [0, 3.2, -152.5],
    ],
  },

  /* ========================================================================
   * 2. LAVA LAND: Volcano Factory Survival Course
   *    Start Crater -> Basalt Steps + Side Recovery Ledges -> Falling Rocks
   *    -> Checkpoint -> Tilting Causeway (+ short side route) -> Steam Vents
   *    -> Cooling Platforms -> Finish
   * ====================================================================== */
  'lava-land': {
    id: 'lava-land',
    spawnCenter: [0, 2.2, 4],
    fallY: -12,
    finishZ: -156,
    finishY: 1.6,
    platforms: [
      { id: 'll-start', position: [0, 0, 0], size: [18, 1.6, 16], color: '#44403C', texture: 'basalt' },

      // Staggered Basalt Steps + Side Recovery Ledges
      { id: 'll-step-l1', position: [-4.2, 0.1, -13.0], size: [6.5, 1.4, 6.0], color: '#57534E', texture: 'basalt' },
      { id: 'll-step-r1', position: [4.2, 0.1, -14.5], size: [6.5, 1.4, 6.0], color: '#44403C', texture: 'basalt' },
      { id: 'll-ledge-l', position: [-8.4, -0.2, -21.0], size: [3.6, 1.2, 11.0], color: '#78716C', texture: 'grid' },
      { id: 'll-ledge-r', position: [8.4, -0.2, -21.0], size: [3.6, 1.2, 11.0], color: '#78716C', texture: 'grid' },
      { id: 'll-step-c2', position: [0, 0.2, -21.5], size: [7.5, 1.4, 6.2], color: '#57534E', texture: 'basalt' },
      { id: 'll-step-l3', position: [-4.0, 0.3, -30.2], size: [6.5, 1.4, 6.2], color: '#44403C', texture: 'basalt' },
      { id: 'll-step-r3', position: [4.0, 0.3, -30.2], size: [6.5, 1.4, 6.2], color: '#44403C', texture: 'basalt' },

      // Falling Rocks Arena Deck (wide rest before & during boulders)
      { id: 'll-rocks-deck', position: [0, 0.3, -49.5], size: [16, 1.5, 28], color: '#292524', texture: 'basalt' },

      // Checkpoint before harder second half
      { id: 'll-cp-pad', position: [0, 0.4, -71.0], size: [17, 1.5, 10], color: '#34D399', texture: 'safe', safeZone: true },

      // Short narrow side route bypassing Tilting Causeway
      { id: 'll-side-route', position: [8.2, 0.55, -91.5], size: [3.4, 1.3, 27.0], color: '#F97316', texture: 'hazard' },

      // Steam Vents Deck (wide path with safe stripes between jets)
      { id: 'll-vents-deck', position: [0, 0.4, -118.5], size: [16, 1.5, 24], color: '#292524', texture: 'basalt' },

      // Cooling Platforms (rest + side route options)
      { id: 'll-cool-l', position: [-4.3, 0.5, -136.5], size: [6.8, 1.4, 7.2], color: '#38BDF8', texture: 'grid' },
      { id: 'll-cool-r', position: [4.3, 0.5, -136.5], size: [6.8, 1.4, 7.2], color: '#38BDF8', texture: 'grid' },
      { id: 'll-cool-c', position: [0, 0.65, -144.5], size: [11, 1.4, 5.2], color: '#0EA5E9', texture: 'grid' },

      // Finish Platform
      { id: 'll-finish', position: [0, 0.8, -157.0], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [],
    rotatingPlatforms: [],
    rotatingBridges: [],
    rotatingHammers: [],
    jumpPads: [],
    swingingObstacles: [],
    spinningRollers: [],
    movingWalls: [],
    fallingTiles: [],
    bumpers: [],
    windZones: [],
    speedBoosters: [],
    fallingRocks: [
      { id: 'll-rock-1', position: [-4.0, 1.06, -43.5], dropHeight: 16, radius: 1.45, cycleSec: 4.4, phase: 0.0, color: '#F97316' },
      { id: 'll-rock-2', position: [3.8, 1.06, -47.0], dropHeight: 16, radius: 1.45, cycleSec: 4.4, phase: 0.35, color: '#EA580C' },
      { id: 'll-rock-3', position: [0.0, 1.06, -51.5], dropHeight: 16, radius: 1.6, cycleSec: 4.6, phase: 0.55, color: '#F97316' },
      { id: 'll-rock-4', position: [-4.2, 1.06, -56.5], dropHeight: 16, radius: 1.45, cycleSec: 4.4, phase: 0.18, color: '#EA580C' },
      { id: 'll-rock-5', position: [4.0, 1.06, -59.5], dropHeight: 16, radius: 1.45, cycleSec: 4.4, phase: 0.72, color: '#F97316' },
    ],
    tiltingBridges: [
      { id: 'll-tilt-1', position: [0, 0.45, -84.5], size: [9.5, 1.3, 12.0], maxAngle: 0.21, speed: 1.35, phase: 0, color: '#78716C' },
      { id: 'll-tilt-2', position: [0, 0.45, -98.5], size: [9.5, 1.3, 11.0], maxAngle: 0.21, speed: 1.35, phase: Math.PI, color: '#57534E' },
    ],
    steamVents: [
      { id: 'll-vent-1', position: [-4.0, 1.16, -112.0], radius: 1.5, height: 5.5, cycleSec: 4.0, phase: 0.0, color: '#FB923C' },
      { id: 'll-vent-2', position: [4.0, 1.16, -112.0], radius: 1.5, height: 5.5, cycleSec: 4.0, phase: 0.0, color: '#FB923C' },
      { id: 'll-vent-3', position: [0.0, 1.16, -118.5], radius: 1.65, height: 6.0, cycleSec: 4.0, phase: 0.5, color: '#FACC15' },
      { id: 'll-vent-4', position: [-4.0, 1.16, -125.0], radius: 1.5, height: 5.5, cycleSec: 4.0, phase: 0.2, color: '#FB923C' },
      { id: 'll-vent-5', position: [4.0, 1.16, -125.0], radius: 1.5, height: 5.5, cycleSec: 4.0, phase: 0.2, color: '#FB923C' },
    ],
    rollingHazards: [],
    laserGates: [],
    swayingBridges: [],
    tunnelArches: [],
    floorArrows: [
      { id: 'll-arr-1', position: [0, 0.85, -5.5], color: '#F97316', scale: 1.2 },
      { id: 'll-arr-2', position: [0, 1.18, -115], color: '#34D399', scale: 1.1 },
      { id: 'll-arr-3', position: [0, 1.38, -144.5], color: '#38BDF8', scale: 1.2 },
    ],
    checkpoints: [
      { id: 'll-cp-1', index: 1, position: [0, 1.15, -71.0], width: 16 },
    ],
    waypoints: [
      [0, 1.2, -6],
      [-4.0, 1.2, -13.0],
      [0, 1.3, -21.5],
      [4.0, 1.4, -30.2],
      [0, 1.4, -49.5],
      [0, 1.5, -71.0],
      [0, 1.5, -84.5],
      [0, 1.5, -98.5],
      [0, 1.5, -118.5],
      [-4.2, 1.6, -136.5],
      [0, 1.7, -144.5],
      [0, 2.0, -156.0],
    ],
  },

  /* ========================================================================
   * 3. ICE KINGDOM: Slippery Glacier Adventure
   *    Start Snowfield -> Ice Slide (with snow bumpers + alternative grippy path)
   *    -> Snowball Alley (marked lanes with crossing gaps) -> Checkpoint
   *    -> Cracked Ice Pads -> Frozen Tunnel (curved arch + moving gates + bright exit)
   *    -> Glacier Ramp -> Finish
   * ====================================================================== */
  'ice-kingdom': {
    id: 'ice-kingdom',
    spawnCenter: [0, 3.8, 4],
    fallY: -12,
    finishZ: -155,
    finishY: 1.0,
    platforms: [
      { id: 'ik-start', position: [0, 1.6, 0], size: [18, 1.6, 16], color: '#F8FAFC', texture: 'grid' },

      // Broad Downhill Ice Slide + Alternative Grippy Control Path
      { id: 'ik-slide', position: [-1.5, 0.1, -24.0], size: [12, 1.2, 29], rotationX: -0.11, slippery: true, color: '#BAE6FD', texture: 'ice' },
      { id: 'ik-grip-path', position: [8.5, 0.1, -24.0], size: [4.2, 1.3, 29], rotationX: -0.11, slippery: false, color: '#475569', texture: 'grid' },

      // Snowball Alley Landing & Marked Lanes Deck (grippy snow with safe gaps)
      { id: 'ik-alley-deck', position: [0, -1.65, -55.5], size: [18, 1.5, 30], color: '#F1F5F9', texture: 'grid' },

      // Checkpoint after Snowball Alley
      { id: 'ik-cp-pad', position: [0, -1.65, -78.0], size: [18, 1.5, 10], color: '#34D399', texture: 'safe', safeZone: true },

      // Alternative grippy bridge beside Cracked Ice Pads
      { id: 'ik-grip-bridge', position: [9.2, -1.5, -94.0], size: [3.6, 1.3, 21.0], color: '#475569', texture: 'grid' },

      // Frozen Tunnel Deck
      { id: 'ik-tunnel-deck', position: [0, -1.65, -117.5], size: [14, 1.5, 26], color: '#BAE6FD', texture: 'ice', slippery: true },

      // Glacier Ramp -> Finish
      { id: 'ik-ramp', position: [0, -0.5, -139.0], size: [14, 1.2, 13], rotationX: 0.13, color: '#E0F2FE', texture: 'grid' },
      { id: 'ik-finish', position: [0, 0.2, -155.5], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [],
    rotatingPlatforms: [],
    rotatingBridges: [],
    rotatingHammers: [],
    jumpPads: [],
    swingingObstacles: [],
    spinningRollers: [],
    movingWalls: [
      // Gentle moving ice gates inside the Frozen Tunnel
      { id: 'ik-gate-1', position: [0, 0.4, -113.0], size: [5.4, 2.5, 1.1], axis: 'x', range: 4.0, speed: 1.55, phase: 0, color: '#38BDF8' },
      { id: 'ik-gate-2', position: [0, 0.4, -122.0], size: [5.4, 2.5, 1.1], axis: 'x', range: 4.0, speed: 1.55, phase: Math.PI, color: '#0EA5E9' },
    ],
    fallingTiles: [
      ...buildTileBridge('ik-crack', -86.5, 5, 4, -1.2, '#7DD3FC', '#E0F2FE', true),
    ],
    bumpers: [
      // Snow bumpers along the outside edges of the downhill slide
      { id: 'ik-bmp-1', position: [-6.4, 2.2, -14], radius: 1.25, height: 1.6, color: '#FFFFFF', bounceForce: 11, theme: 'snow' },
      { id: 'ik-bmp-2', position: [-6.4, 1.3, -22], radius: 1.25, height: 1.6, color: '#E0F2FE', bounceForce: 11, theme: 'snow' },
      { id: 'ik-bmp-3', position: [-6.4, 0.4, -30], radius: 1.25, height: 1.6, color: '#FFFFFF', bounceForce: 11, theme: 'snow' },
      { id: 'ik-bmp-4', position: [3.6, 1.8, -18], radius: 1.2, height: 1.5, color: '#E0F2FE', bounceForce: 11, theme: 'snow' },
      { id: 'ik-bmp-5', position: [3.6, 0.9, -26], radius: 1.2, height: 1.5, color: '#FFFFFF', bounceForce: 11, theme: 'snow' },
    ],
    windZones: [],
    speedBoosters: [],
    fallingRocks: [],
    tiltingBridges: [],
    steamVents: [],
    rollingHazards: [
      // Snowball Alley: snowballs rolling down marked lanes with safe crossing walkways between them
      { id: 'ik-snow-1', startPos: [-5.5, 0.25, -42.0], endPos: [-5.5, 0.25, -68.5], radius: 1.15, speed: 9.5, phase: 0.0, kind: 'snowball' },
      { id: 'ik-snow-2', startPos: [-5.5, 0.25, -42.0], endPos: [-5.5, 0.25, -68.5], radius: 1.15, speed: 9.5, phase: 0.5, kind: 'snowball' },
      { id: 'ik-snow-3', startPos: [0.0, 0.25, -42.0], endPos: [0.0, 0.25, -68.5], radius: 1.2, speed: 10.5, phase: 0.25, kind: 'snowball' },
      { id: 'ik-snow-4', startPos: [5.5, 0.25, -42.0], endPos: [5.5, 0.25, -68.5], radius: 1.15, speed: 9.5, phase: 0.65, kind: 'snowball' },
    ],
    laserGates: [],
    swayingBridges: [],
    tunnelArches: [
      { id: 'ik-frozen-tunnel', position: [0, -0.9, -117.5], length: 24, width: 14, height: 5.5, theme: 'frozen' },
    ],
    floorArrows: [
      { id: 'ik-arr-1', position: [-1.5, 1.65, -16], rotationX: -0.11, color: '#0284C7', scale: 1.2 },
      { id: 'ik-arr-2', position: [8.5, 1.65, -16], rotationX: -0.11, color: '#34D399', scale: 0.9 },
      { id: 'ik-arr-3', position: [-2.75, -0.88, -55], color: '#38BDF8', scale: 1.1 },
      { id: 'ik-arr-4', position: [2.75, -0.88, -55], color: '#38BDF8', scale: 1.1 },
    ],
    checkpoints: [
      { id: 'ik-cp-1', index: 1, position: [0, -0.9, -78.0], width: 16 },
    ],
    waypoints: [
      [0, 2.8, -6],
      [-1.5, 1.5, -24],
      [-2.75, -0.5, -45],
      [2.75, -0.5, -62],
      [0, -0.5, -78],
      [-1.6, -0.6, -93],
      [0, -0.6, -117.5],
      [0, 0.5, -139],
      [0, 1.4, -155],
    ],
  },

  /* ========================================================================
   * 4. CYBER CITY: Neon Technology Challenge
   *    Start Neon Plaza -> Pulse Platforms -> Laser Gate Hall (blue/amber/pink)
   *    -> Checkpoint -> Moving Wall Grid -> Speed Booster -> Data Bridge -> Finish
   * ====================================================================== */
  'cyber-city': {
    id: 'cyber-city',
    spawnCenter: [0, 2.2, 4],
    fallY: -12,
    finishZ: -158,
    finishY: 1.8,
    platforms: [
      { id: 'cc-start', position: [0, 0, 0], size: [18, 1.6, 16], color: '#1E1B4B', texture: 'neon' },

      // Mid Rest Hub between Pulse Platform rows
      { id: 'cc-pulse-mid', position: [0, 0, -22.5], size: [14, 1.5, 6.5], color: '#312E81', texture: 'neon' },

      // Laser Gate Hall Deck
      { id: 'cc-laser-deck', position: [0, 0, -50.5], size: [16, 1.5, 27], color: '#0F172A', texture: 'neon' },

      // Checkpoint before Moving Wall Grid
      { id: 'cc-cp-pad', position: [0, 0, -71.5], size: [17, 1.5, 10], color: '#34D399', texture: 'safe', safeZone: true },

      // Moving Wall Grid Deck
      { id: 'cc-wall-deck', position: [0, 0, -92.0], size: [16, 1.5, 26], color: '#1E1B4B', texture: 'neon' },

      // Speed Booster Launch Deck + Broad Forgiving Landing Platform
      { id: 'cc-boost-deck', position: [0, 0, -113.0], size: [13, 1.4, 11], color: '#0F172A', texture: 'neon' },
      { id: 'cc-boost-land', position: [0, 0, -126.5], size: [18, 1.5, 11], color: '#312E81', texture: 'neon' },

      // Data Bridge -> Finish
      { id: 'cc-data-bridge', position: [0, 0.45, -141.5], size: [11, 1.4, 15], rotationX: 0.08, color: '#0F172A', texture: 'neon' },
      { id: 'cc-finish', position: [0, 1.0, -158.5], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [
      // Pulse Platforms rising/lowering in a repeating predictable sequence
      { id: 'cc-pulse-1', position: [-4.0, 0.1, -13.5], size: [6.4, 1.3, 6.4], axis: 'y', range: 1.25, speed: 1.8, phase: 0, color: '#22D3EE', texture: 'neon' },
      { id: 'cc-pulse-2', position: [4.0, 0.1, -13.5], size: [6.4, 1.3, 6.4], axis: 'y', range: 1.25, speed: 1.8, phase: Math.PI, color: '#38BDF8', texture: 'neon' },
      { id: 'cc-pulse-3', position: [-4.0, 0.1, -31.5], size: [6.4, 1.3, 6.4], axis: 'y', range: 1.25, speed: 1.8, phase: Math.PI * 0.5, color: '#A855F7', texture: 'neon' },
      { id: 'cc-pulse-4', position: [4.0, 0.1, -31.5], size: [6.4, 1.3, 6.4], axis: 'y', range: 1.25, speed: 1.8, phase: Math.PI * 1.5, color: '#EC4899', texture: 'neon' },
    ],
    rotatingPlatforms: [],
    rotatingBridges: [],
    rotatingHammers: [],
    jumpPads: [],
    swingingObstacles: [],
    spinningRollers: [],
    movingWalls: [
      // Moving Wall Grid creating temporary weaving lanes
      { id: 'cc-mwall-1', position: [-2.0, 2.0, -83.0], size: [6.0, 2.5, 1.2], axis: 'x', range: 4.5, speed: 1.75, phase: 0, color: '#EC4899' },
      { id: 'cc-mwall-2', position: [2.0, 2.0, -89.0], size: [6.0, 2.5, 1.2], axis: 'x', range: 4.5, speed: 1.75, phase: Math.PI, color: '#22D3EE' },
      { id: 'cc-mwall-3', position: [-2.0, 2.0, -95.0], size: [6.0, 2.5, 1.2], axis: 'x', range: 4.5, speed: 1.85, phase: Math.PI * 0.5, color: '#A855F7' },
      { id: 'cc-mwall-4', position: [2.0, 2.0, -101.0], size: [6.0, 2.5, 1.2], axis: 'x', range: 4.5, speed: 1.85, phase: Math.PI * 1.5, color: '#EC4899' },
    ],
    fallingTiles: [],
    bumpers: [],
    windZones: [],
    speedBoosters: [
      { id: 'cc-boost-1', position: [0, 0.72, -113.0], size: [7.5, 9.0], boostSpeed: 19.0, dirX: 0, dirZ: -1, color: '#22D3EE' },
    ],
    fallingRocks: [],
    tiltingBridges: [],
    steamVents: [],
    rollingHazards: [],
    laserGates: [
      { id: 'cc-gate-1', position: [0, 0.76, -42.5], width: 14.5, height: 3.4, cycleSec: 5.4, phase: 0.0 },
      { id: 'cc-gate-2', position: [0, 0.76, -50.5], width: 14.5, height: 3.4, cycleSec: 5.4, phase: 0.34 },
      { id: 'cc-gate-3', position: [0, 0.76, -58.5], width: 14.5, height: 3.4, cycleSec: 5.4, phase: 0.68 },
    ],
    swayingBridges: [],
    tunnelArches: [],
    floorArrows: [
      { id: 'cc-arr-1', position: [0, 0.84, -4], color: '#22D3EE', scale: 1.2 },
      { id: 'cc-arr-2', position: [0, 0.79, -22.5], color: '#38BDF8', scale: 1.15 },
      { id: 'cc-arr-3', position: [0, 0.79, -61.5], color: '#22D3EE', scale: 1.2 },
      { id: 'cc-arr-4', position: [0, 0.79, -126.5], color: '#EC4899', scale: 1.2 },
      { id: 'cc-arr-5', position: [0, 1.2, -141.5], rotationX: 0.08, color: '#22D3EE', scale: 1.3 },
    ],
    checkpoints: [
      { id: 'cc-cp-1', index: 1, position: [0, 0.75, -71.5], width: 16 },
    ],
    waypoints: [
      [0, 1.2, -6],
      [-4.0, 1.4, -13.5],
      [0, 1.2, -22.5],
      [4.0, 1.4, -31.5],
      [0, 1.2, -50.5],
      [0, 1.2, -71.5],
      [0, 1.2, -92.0],
      [0, 1.2, -113.0],
      [0, 1.2, -126.5],
      [0, 1.6, -141.5],
      [0, 2.1, -158.0],
    ],
  },

  /* ========================================================================
   * 5. JUNGLE RUN: Overgrown Temple Expedition
   *    Start Camp -> Giant Leaf Steps (springy bounce leaves) -> Swinging Logs
   *    -> Checkpoint (temple entrance) -> Vine Bridge (+ longer safe branch)
   *    -> Rolling Fruit (two outer lanes + central safe crossing)
   *    -> Temple Stairs -> Finish
   * ====================================================================== */
  'jungle-run': {
    id: 'jungle-run',
    spawnCenter: [0, 2.2, 4],
    fallY: -12,
    finishZ: -156,
    finishY: 2.8,
    platforms: [
      { id: 'jr-start', position: [0, 0, 0], size: [18, 1.6, 16], color: '#78716C', texture: 'moss' },

      // Giant Leaf Steps raised platforms
      { id: 'jr-leaf-p1', position: [-4.2, 0.3, -13.5], size: [6.4, 1.4, 6.4], color: '#65A30D', texture: 'moss', shape: 'cylinder' },
      { id: 'jr-leaf-p2', position: [4.2, 0.6, -21.5], size: [6.4, 1.4, 6.4], color: '#84CC16', texture: 'moss', shape: 'cylinder' },
      { id: 'jr-leaf-p3', position: [0, 0.9, -30.5], size: [8.0, 1.4, 7.2], color: '#78716C', texture: 'moss', shape: 'cylinder' },

      // Swinging Logs Temple Broad Path
      { id: 'jr-logs-deck', position: [0, 0.9, -49.5], size: [16, 1.5, 26], color: '#78716C', texture: 'moss' },

      // Checkpoint at Temple Entrance
      { id: 'jr-cp-pad', position: [0, 0.9, -70.0], size: [18, 1.5, 10], color: '#34D399', texture: 'safe', safeZone: true },

      // Central stable stepping point between Vine Bridges
      { id: 'jr-vine-node', position: [0, 0.9, -91.5], size: [8.0, 1.4, 4.5], color: '#78716C', texture: 'moss' },

      // Longer Safe Branching Temple Route around central ruins
      { id: 'jr-branch-1', position: [-9.2, 0.9, -81.0], size: [4.8, 1.4, 12.0], color: '#65A30D', texture: 'moss' },
      { id: 'jr-branch-2', position: [-10.2, 0.9, -92.5], size: [4.8, 1.4, 11.0], color: '#78716C', texture: 'moss' },
      { id: 'jr-branch-3', position: [-9.2, 0.9, -103.5], size: [5.4, 1.4, 11.0], color: '#65A30D', texture: 'moss' },

      // Rolling Fruit Arena (2 outer rolling lanes + marked safe central walkway)
      { id: 'jr-fruit-deck', position: [0, 0.9, -120.5], size: [16, 1.5, 25], color: '#78716C', texture: 'moss' },

      // Temple Stairs -> Finish
      { id: 'jr-stair-1', position: [0, 1.2, -138.0], size: [13, 1.4, 5.5], color: '#A8A29E', texture: 'moss' },
      { id: 'jr-stair-2', position: [0, 1.6, -144.5], size: [13, 1.4, 5.5], color: '#D6D3D1', texture: 'moss' },
      { id: 'jr-finish', position: [0, 2.0, -157.0], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [],
    rotatingPlatforms: [],
    rotatingBridges: [],
    rotatingHammers: [],
    jumpPads: [
      { id: 'jr-leaf-jp1', position: [-4.2, 1.05, -13.5], radius: 2.0, boostY: 16.5, boostZ: -8.0, color: '#22C55E', theme: 'leaf' },
      { id: 'jr-leaf-jp2', position: [4.2, 1.35, -21.5], radius: 2.0, boostY: 16.5, boostZ: -8.0, color: '#4ADE80', theme: 'leaf' },
    ],
    swingingObstacles: [
      { id: 'jr-log-1', pivot: [0, 8.0, -43.0], length: 5.1, ballRadius: 1.1, maxAngle: 0.78, speed: 1.6, phase: 0, color: '#B45309', theme: 'log' },
      { id: 'jr-log-2', pivot: [0, 8.0, -49.5], length: 5.1, ballRadius: 1.1, maxAngle: 0.82, speed: 1.6, phase: 1.9, color: '#92400E', theme: 'log' },
      { id: 'jr-log-3', pivot: [0, 8.0, -56.0], length: 5.1, ballRadius: 1.1, maxAngle: 0.78, speed: 1.6, phase: 3.8, color: '#B45309', theme: 'log' },
    ],
    spinningRollers: [],
    movingWalls: [],
    fallingTiles: [],
    bumpers: [],
    windZones: [],
    speedBoosters: [],
    fallingRocks: [],
    tiltingBridges: [],
    steamVents: [],
    rollingHazards: [
      // Two outer lanes of oversized rolling fruit leaving central safe crossing at x = 0
      { id: 'jr-fruit-l1', startPos: [-4.6, 2.8, -109.5], endPos: [-4.6, 2.8, -131.5], radius: 1.15, speed: 8.5, phase: 0.0, kind: 'watermelon' },
      { id: 'jr-fruit-l2', startPos: [-4.6, 2.8, -109.5], endPos: [-4.6, 2.8, -131.5], radius: 1.1, speed: 8.5, phase: 0.52, kind: 'orange' },
      { id: 'jr-fruit-r1', startPos: [4.6, 2.8, -109.5], endPos: [4.6, 2.8, -131.5], radius: 1.15, speed: 9.0, phase: 0.25, kind: 'orange' },
      { id: 'jr-fruit-r2', startPos: [4.6, 2.8, -109.5], endPos: [4.6, 2.8, -131.5], radius: 1.1, speed: 9.0, phase: 0.75, kind: 'berry' },
    ],
    laserGates: [],
    swayingBridges: [
      { id: 'jr-vine-1', position: [0, 1.0, -82.5], size: [6.8, 1.0, 10.0], maxRoll: 0.14, swayX: 0.65, speed: 1.5, phase: 0, color: '#A16207', hasSideRopes: true },
      { id: 'jr-vine-2', position: [0, 1.0, -100.5], size: [6.8, 1.0, 10.0], maxRoll: 0.14, swayX: 0.65, speed: 1.5, phase: Math.PI, color: '#854D0E', hasSideRopes: true },
    ],
    tunnelArches: [],
    floorArrows: [
      { id: 'jr-arr-1', position: [0, 0.85, -5.5], color: '#4ADE80', scale: 1.15 },
      { id: 'jr-arr-2', position: [0, 1.7, -120.5], color: '#4ADE80', scale: 1.25 },
      { id: 'jr-arr-3', position: [0, 2.35, -144.5], color: '#FACC15', scale: 1.2 },
    ],
    checkpoints: [
      { id: 'jr-cp-1', index: 1, position: [0, 1.65, -70.0], width: 16 },
    ],
    waypoints: [
      [0, 1.2, -6],
      [-4.2, 1.5, -13.5],
      [4.2, 1.8, -21.5],
      [0, 2.0, -30.5],
      [0, 2.0, -49.5],
      [0, 2.0, -70.0],
      [0, 2.0, -82.5],
      [0, 2.0, -91.5],
      [0, 2.0, -100.5],
      [0, 2.0, -120.5],
      [0, 2.2, -138.0],
      [0, 2.6, -144.5],
      [0, 3.0, -156.0],
    ],
  },

  /* ========================================================================
   * 6. CANDY WORLD: Sweet and Bouncy Fantasy Course
   *    Start Candy Gate -> Gumdrop Steps -> Frosting Slide (candy-cane rails)
   *    -> Checkpoint -> Marshmallow Bounce -> Chocolate River Hops (two options)
   *    -> Lollipop Spinner -> Finish
   * ====================================================================== */
  'candy-world': {
    id: 'candy-world',
    spawnCenter: [0, 3.8, 4],
    fallY: -12,
    finishZ: -155,
    finishY: 1.4,
    platforms: [
      { id: 'cw-start', position: [0, 1.6, 0], size: [18, 1.6, 16], color: '#F472B6', texture: 'candy' },

      // Gumdrop Steps (rounded colorful candy pads at different heights)
      { id: 'cw-gum-1', position: [-4.0, 1.7, -13.0], size: [6.0, 1.4, 6.0], color: '#FB7185', texture: 'candy', shape: 'cylinder' },
      { id: 'cw-gum-2', position: [4.0, 2.0, -13.0], size: [6.0, 1.4, 6.0], color: '#FACC15', texture: 'candy', shape: 'cylinder' },
      { id: 'cw-gum-3', position: [0, 2.2, -20.5], size: [6.4, 1.4, 6.4], color: '#34D399', texture: 'candy', shape: 'cylinder' },
      { id: 'cw-gum-4', position: [-3.8, 2.4, -28.0], size: [6.0, 1.4, 6.0], color: '#38BDF8', texture: 'candy', shape: 'cylinder' },
      { id: 'cw-gum-5', position: [3.8, 2.4, -28.0], size: [6.0, 1.4, 6.0], color: '#A855F7', texture: 'candy', shape: 'cylinder' },

      // Frosting Slide (icing downhill ramp with candy-cane side rails)
      { id: 'cw-slide', position: [0, 0.7, -47.5], size: [12, 1.2, 28], rotationX: -0.12, slippery: true, color: '#F9A8D4', texture: 'candy' },

      // Checkpoint Wide Exit Plaza before Marshmallow Bounce
      { id: 'cw-cp-pad', position: [0, -1.1, -69.0], size: [18, 1.5, 11], color: '#34D399', texture: 'safe', safeZone: true },

      // Marshmallow Bounce Deck & Raised Wafer Landing
      { id: 'cw-marsh-1', position: [0, -1.0, -81.5], size: [12, 1.4, 9], color: '#FCE7F3', texture: 'candy' },
      { id: 'cw-marsh-land', position: [0, 0.4, -93.5], size: [14, 1.5, 10], color: '#F472B6', texture: 'candy' },

      // Chocolate River Hops — Right Steady Biscuit Option (Left uses Moving Biscuit pads)
      { id: 'cw-bisc-r1', position: [4.5, 0.4, -104.0], size: [5.4, 1.2, 5.4], color: '#F59E0B', texture: 'biscuit', shape: 'cylinder' },
      { id: 'cw-bisc-r2', position: [4.5, 0.4, -112.0], size: [5.4, 1.2, 5.4], color: '#D97706', texture: 'biscuit', shape: 'cylinder' },
      { id: 'cw-bisc-r3', position: [4.5, 0.4, -120.5], size: [5.6, 1.2, 5.8], color: '#F59E0B', texture: 'biscuit', shape: 'cylinder' },

      // Finish Platform
      { id: 'cw-finish', position: [0, 0.6, -155.5], size: [20, 1.6, 15], color: '#FACC15', texture: 'checker', finishZone: true },
    ],
    movingPlatforms: [
      // Chocolate River Hops — Left Floating Biscuit Option
      { id: 'cw-bisc-l1', position: [-4.5, 0.4, -104.0], size: [5.2, 1.2, 5.4], axis: 'x', range: 1.8, speed: 1.35, phase: 0, color: '#F59E0B', texture: 'biscuit' },
      { id: 'cw-bisc-l2', position: [-4.5, 0.4, -112.0], size: [5.2, 1.2, 5.4], axis: 'x', range: 1.8, speed: 1.35, phase: Math.PI, color: '#D97706', texture: 'biscuit' },
      { id: 'cw-bisc-l3', position: [-4.5, 0.4, -120.5], size: [5.4, 1.2, 5.8], axis: 'x', range: 1.6, speed: 1.35, phase: 0.7, color: '#F59E0B', texture: 'biscuit' },
    ],
    rotatingPlatforms: [
      // Lollipop Spinner circular platform
      { id: 'cw-lollipop', position: [0, 0.5, -135.5], radius: 9.5, height: 1.1, speed: 0.25, color: '#F472B6', hasSweeperArm: true, sweeperHeight: 0.85, sweeperLength: 17.0, sweeperTheme: 'lollipop' },
    ],
    rotatingBridges: [],
    rotatingHammers: [],
    jumpPads: [
      { id: 'cw-marsh-jp1', position: [-3.2, -0.25, -81.5], radius: 2.1, boostY: 18.0, boostZ: -8.5, color: '#FBCFE8', theme: 'marshmallow' },
      { id: 'cw-marsh-jp2', position: [3.2, -0.25, -81.5], radius: 2.1, boostY: 18.0, boostZ: -8.5, color: '#FBCFE8', theme: 'marshmallow' },
    ],
    swingingObstacles: [],
    spinningRollers: [],
    movingWalls: [],
    fallingTiles: [],
    bumpers: [],
    windZones: [],
    speedBoosters: [],
    fallingRocks: [],
    tiltingBridges: [],
    steamVents: [],
    rollingHazards: [],
    laserGates: [],
    swayingBridges: [],
    tunnelArches: [
      { id: 'cw-candy-rails', position: [0, 1.35, -47.5], length: 27, width: 12, height: 2.2, theme: 'candy-rails', rotationX: -0.12 },
    ],
    floorArrows: [
      { id: 'cw-arr-1', position: [0, 1.5, -45], rotationX: -0.12, color: '#FFFFFF', scale: 1.3 },
      { id: 'cw-arr-2', position: [0, -0.25, -81.5], color: '#F472B6', scale: 1.1 },
      { id: 'cw-arr-3', position: [4.5, 1.05, -104], color: '#FDE047', scale: 0.9 },
      { id: 'cw-arr-4', position: [-4.5, 1.05, -104], color: '#38BDF8', scale: 0.9 },
    ],
    checkpoints: [
      { id: 'cw-cp-1', index: 1, position: [0, -0.35, -69.0], width: 16 },
    ],
    waypoints: [
      [0, 2.8, -6],
      [-4.0, 2.9, -13.0],
      [0, 3.2, -20.5],
      [3.8, 3.4, -28.0],
      [0, 2.2, -47.5],
      [0, 0.2, -69.0],
      [0, 0.3, -81.5],
      [0, 1.5, -93.5],
      [4.5, 1.4, -104.0],
      [4.5, 1.4, -112.0],
      [4.5, 1.4, -120.5],
      [0, 1.5, -135.5],
      [0, 1.8, -155.0],
    ],
  },
};
