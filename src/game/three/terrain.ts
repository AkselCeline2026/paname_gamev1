import { SurfaceType } from '../types';

export interface BridgeSpec {
  id: string;
  name: string;
  x: number;
  width: number;
  zStart: number;
  zEnd: number;
  archHeight: number;
  ornate?: boolean;
}

export const SEINE_HALF_WIDTH = 11.5;

export function seineCenterZ(x: number): number {
  return 12 + Math.sin(x * 0.024) * 7.5;
}

export function isOnIleDeLaCite(x: number, z: number): boolean {
  // Elliptical stone island centered at (86, 12)
  const dx = (x - 86) / 30;
  const dz = (z - 12) / 14;
  return dx * dx + dz * dz <= 1.0;
}

export const BRIDGES: BridgeSpec[] = [
  {
    id: 'pont-iena',
    name: 'Pont d’Iéna',
    x: -88,
    width: 9,
    zStart: -9,
    zEnd: 20,
    archHeight: 1.4,
  },
  {
    id: 'pont-alexandre',
    name: 'Pont Alexandre III',
    x: -40,
    width: 11,
    zStart: -11,
    zEnd: 19,
    archHeight: 1.6,
    ornate: true,
  },
  {
    id: 'pont-carrousel',
    name: 'Pont du Carrousel',
    x: 16,
    width: 8.5,
    zStart: 0,
    zEnd: 30,
    archHeight: 1.4,
  },
  {
    id: 'pont-cite-nord',
    name: 'Pont au Change',
    x: 62,
    width: 8,
    zStart: -12,
    zEnd: 10,
    archHeight: 1.45,
  },
  {
    id: 'pont-cite-sud',
    name: 'Petit-Pont',
    x: 62,
    width: 8,
    zStart: 14,
    zEnd: 37,
    archHeight: 1.45,
  },
];

export function getBridgeAt(x: number, z: number): { bridge: BridgeSpec; y: number } | null {
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) <= b.width * 0.5 && z >= b.zStart && z <= b.zEnd) {
      const t = (z - b.zStart) / (b.zEnd - b.zStart);
      const arch = Math.sin(t * Math.PI) * b.archHeight;
      return { bridge: b, y: 0.25 + arch };
    }
  }
  return null;
}

export function isInSeineWater(x: number, z: number): boolean {
  if (getBridgeAt(x, z)) return false;
  if (isOnIleDeLaCite(x, z)) return false;

  // Around Île de la Cité (x in [52, 120]), the river widens around the island
  const center = seineCenterZ(x);
  const distFromCenter = Math.abs(z - center);
  const islandWiden =
    x > 48 && x < 124
      ? Math.sin(((x - 48) / 76) * Math.PI) * 11.5
      : 0;
  return distFromCenter < SEINE_HALF_WIDTH + islandWiden;
}

export function groundHeightAt(x: number, z: number): number {
  const bridgeHit = getBridgeAt(x, z);
  if (bridgeHit) return bridgeHit.y;

  if (isOnIleDeLaCite(x, z)) {
    return 0.2;
  }

  if (isInSeineWater(x, z)) {
    return -1.8;
  }

  // Butte Montmartre plateau & grand staircase around Sacré-Cœur (56, -108)
  if (x >= 26 && x <= 86 && z <= -62 && z >= -142) {
    // Upper plateau
    if (x >= 32 && x <= 80 && z <= -84 && z >= -134) {
      return 8.5;
    }
    // Grand staircase ramp leading up from z = -62 to z = -84
    if (x >= 46 && x <= 66 && z > -84 && z <= -62) {
      const t = (-62 - z) / 22; // 0 at bottom, 1 at top
      return Math.max(0, Math.min(8.5, t * 8.5));
    }
    // Sloped hillside flanks
    const dxEdge = x < 32 ? (32 - x) / 6 : x > 80 ? (x - 80) / 6 : 0;
    const dzEdge = z > -84 ? (z - -84) / 22 : z < -134 ? (-134 - z) / 8 : 0;
    const falloff = Math.min(1, Math.sqrt(dxEdge * dxEdge + dzEdge * dzEdge));
    return Math.max(0, 8.5 * (1 - falloff));
  }

  return 0;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export interface ColliderCylinder {
  x: number;
  z: number;
  radius: number;
}

export const WORLD_COLLIDERS: { boxes: ColliderBox[]; cylinders: ColliderCylinder[] } = {
  boxes: [
    // Louvre U-wings (keep courtyard walkable)
    { minX: 16, maxX: 56, minZ: -56, maxZ: -46 }, // North wing
    { minX: 50, maxX: 60, minZ: -54, maxZ: -14 }, // East Richelieu/Sully wing
    { minX: 16, maxX: 56, minZ: -22, maxZ: -14 }, // South Denon wing (open west side)
    // Louvre Glass Pyramid center
    { minX: 29.5, maxX: 42.5, minZ: -40.5, maxZ: -27.5 },
    // Notre-Dame Cathedral body
    { minX: 73, maxX: 102, minZ: 4, maxZ: 20 },
    // Sacré-Cœur Basilica body
    { minX: 44, maxX: 68, minZ: -123, maxZ: -97 },
    // Arc de Triomphe left & right piers (center arch is walkable!)
    { minX: -102.5, maxX: -98.0, minZ: -73, maxZ: -63 },
    { minX: -92.0, maxX: -87.5, minZ: -73, maxZ: -63 },
  ],
  cylinders: [
    // Eiffel Tower 4 leg pedestals (center underneath is walkable!)
    { x: -95.5, z: 63.5, radius: 3.2 },
    { x: -80.5, z: 63.5, radius: 3.2 },
    { x: -95.5, z: 48.5, radius: 3.2 },
    { x: -80.5, z: 48.5, radius: 3.2 },
    // Concorde Obelisk pedestal
    { x: -26, z: -24, radius: 2.2 },
    // Concorde Fountains
    { x: -26, z: -36, radius: 3.1 },
    { x: -26, z: -12, radius: 3.1 },
    // Place de la République Marianne Monument pedestal
    { x: 118, z: -58, radius: 4.6 },
  ],
};

export function resolveDistrictName(x: number, z: number): string {
  if (x < -55 && z > 20) return 'Champ-de-Mars · VIIe';
  if (x < -55 && z < -30) return 'Place de l’Étoile · VIIIe';
  if (x >= -55 && x <= 0 && z < 0) return 'Place de la Concorde · VIIIe';
  if (x >= -55 && x <= 0 && z >= 0 && z <= 22) return 'Pont Alexandre III · Seine';
  if (x > 0 && x <= 62 && z < 0) return 'Palais du Louvre · Ier';
  if (x >= 56 && x <= 116 && z >= 0 && z <= 26) return 'Île de la Cité · IVe';
  if (x >= 26 && x <= 86 && z < -62) return 'Butte Montmartre · XVIIIe';
  if (x >= 94 && z <= -28 && z >= -92) return 'Place de la République · IIIe / XIe';
  if (z > 20) return 'Rive Gauche · Faubourg Saint-Germain';
  return 'Grands Boulevards · Rive Droite';
}

export function surfaceTypeAt(x: number, z: number): SurfaceType {
  if (isInSeineWater(x, z)) return 'water';
  if (getBridgeAt(x, z)) return 'cobble';
  // Champ-de-Mars & Tuileries lawns
  if (x >= -106 && x <= -70 && z >= 42 && z <= 114) return 'park';
  if (x >= -14 && x <= 18 && z >= -44 && z <= -16) return 'park';
  // Cobblestone heritage zones: Île de la Cité, Butte Montmartre, Place de la République, and Seine Quays
  if (isOnIleDeLaCite(x, z)) return 'cobble';
  if (x >= 26 && x <= 86 && z <= -62 && z >= -142) return 'cobble';
  if (Math.hypot(x - 118, z + 58) <= 24) return 'cobble';
  if (Math.abs(z - seineCenterZ(x)) < 21) return 'cobble';
  return 'asphalt';
}
