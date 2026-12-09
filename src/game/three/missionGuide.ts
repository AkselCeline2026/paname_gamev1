import * as THREE from 'three';
import { MISSIONS, SPEED_RADARS, STUNT_RAMPS } from '../data/monuments';
import { ParisMaterials } from './materials';
import { BRIDGES, groundHeightAt, isOnIleDeLaCite, seineCenterZ } from './terrain';

export interface GuidePoint2D {
  x: number;
  z: number;
}

export interface MissionGuideController {
  mesh: THREE.Mesh;
  update: (
    fromPos: THREE.Vector3,
    target: { x: number; y: number; z: number } | null,
    inBoat: boolean,
    dt: number
  ) => void;
  hide: () => void;
}

type RiverSide = 'north' | 'south' | 'island';

const SEGMENTS = 56;
const SAMPLES = SEGMENTS + 1;
const RIBBON_HALF_WIDTH = 0.85;

function resolveRiverSide(x: number, z: number): RiverSide {
  if (isOnIleDeLaCite(x, z)) return 'island';
  return z < seineCenterZ(x) ? 'north' : 'south';
}

function findBridge(id: string) {
  return BRIDGES.find((b) => b.id === id);
}

/**
 * Resolves the active world target for the mission ground guidance line.
 * Returns null when no mission is active or when the objective is free-roam evasion/drift.
 */
export function resolveMissionGuideTarget(
  activeMissionId: string | null,
  stepIndex: number,
  challengeRadars: number,
  challengeJumps: number,
  playerX: number,
  playerZ: number,
  radarCooldowns?: Map<string, number>
): { x: number; y: number; z: number } | null {
  if (!activeMissionId) return null;
  const mission = MISSIONS.find((m) => m.id === activeMissionId);
  if (!mission) return null;

  if (mission.challengeKind === 'evasion-survive') {
    return null;
  }

  if (mission.challengeKind === 'stunt-radar') {
    const needRadars = mission.targetRadars ?? 0;
    if (challengeRadars < needRadars && SPEED_RADARS.length > 0) {
      const readyRadars = radarCooldowns
        ? SPEED_RADARS.filter((r) => (radarCooldowns.get(r.id) ?? 0) <= 0)
        : SPEED_RADARS;
      const pool = readyRadars.length > 0 ? readyRadars : SPEED_RADARS;
      let best = pool[0];
      let bestDistSq = Infinity;
      for (const r of pool) {
        const dx = r.position[0] - playerX;
        const dz = r.position[2] - playerZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = r;
        }
      }
      return { x: best.position[0], y: best.position[1], z: best.position[2] };
    }

    const needJumps = mission.targetJumps ?? 0;
    if (challengeJumps < needJumps && STUNT_RAMPS.length > 0) {
      let best = STUNT_RAMPS[0];
      let bestDistSq = Infinity;
      for (const ramp of STUNT_RAMPS) {
        const dx = ramp.position[0] - playerX;
        const dz = ramp.position[2] - playerZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = ramp;
        }
      }
      return { x: best.position[0], y: best.position[1], z: best.position[2] };
    }

    return null;
  }

  const step = mission.steps[stepIndex];
  if (!step) return null;
  return { x: step.target[0], y: step.target[1], z: step.target[2] };
}

/**
 * Computes an XZ polyline from player to mission objective.
 * When on land/road and crossing the Seine, routes over the nearest appropriate bridge
 * (including Île de la Cité connections) instead of cutting across open water.
 */
export function computeGuidedWaypoints(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
  inBoat: boolean
): GuidePoint2D[] {
  const startSide = resolveRiverSide(startX, startZ);
  const endSide = resolveRiverSide(endX, endZ);

  if (inBoat || startSide === endSide) {
    return [
      { x: startX, z: startZ },
      { x: endX, z: endZ },
    ];
  }

  const citeNord = findBridge('pont-cite-nord');
  const citeSud = findBridge('pont-cite-sud');

  if (
    (startSide === 'north' && endSide === 'island') ||
    (startSide === 'island' && endSide === 'north')
  ) {
    if (citeNord) {
      const northApproach = citeNord.zStart - 2;
      const islandApproach = citeNord.zEnd + 0.5;
      const midZ =
        startSide === 'north'
          ? [northApproach, islandApproach]
          : [islandApproach, northApproach];
      return [
        { x: startX, z: startZ },
        { x: citeNord.x, z: midZ[0] },
        { x: citeNord.x, z: midZ[1] },
        { x: endX, z: endZ },
      ];
    }
  }

  if (
    (startSide === 'south' && endSide === 'island') ||
    (startSide === 'island' && endSide === 'south')
  ) {
    if (citeSud) {
      const islandApproach = citeSud.zStart - 0.5;
      const southApproach = citeSud.zEnd + 2;
      const midZ =
        startSide === 'island'
          ? [islandApproach, southApproach]
          : [southApproach, islandApproach];
      return [
        { x: startX, z: startZ },
        { x: citeSud.x, z: midZ[0] },
        { x: citeSud.x, z: midZ[1] },
        { x: endX, z: endZ },
      ];
    }
  }

  // Bank-to-bank crossing (north <-> south)
  const candidates: { pts: GuidePoint2D[]; cost: number }[] = [];
  for (const bridge of BRIDGES) {
    if (bridge.id === 'pont-cite-nord' || bridge.id === 'pont-cite-sud') continue;
    const entryZ = startSide === 'north' ? bridge.zStart - 2 : bridge.zEnd + 2;
    const exitZ = startSide === 'north' ? bridge.zEnd + 2 : bridge.zStart - 2;
    const cost =
      Math.hypot(bridge.x - startX, entryZ - startZ) +
      Math.abs(exitZ - entryZ) +
      Math.hypot(endX - bridge.x, endZ - exitZ);
    candidates.push({
      cost,
      pts: [
        { x: startX, z: startZ },
        { x: bridge.x, z: entryZ },
        { x: bridge.x, z: exitZ },
        { x: endX, z: endZ },
      ],
    });
  }

  // Also consider crossing via Île de la Cité (Pont au Change + Petit-Pont) on the east side
  if (citeNord && citeSud) {
    const entryZ = startSide === 'north' ? citeNord.zStart - 2 : citeSud.zEnd + 2;
    const exitZ = startSide === 'north' ? citeSud.zEnd + 2 : citeNord.zStart - 2;
    const cost =
      Math.hypot(citeNord.x - startX, entryZ - startZ) +
      Math.abs(exitZ - entryZ) +
      Math.hypot(endX - citeSud.x, endZ - exitZ);
    candidates.push({
      cost,
      pts: [
        { x: startX, z: startZ },
        { x: citeNord.x, z: entryZ },
        { x: citeSud.x, z: exitZ },
        { x: endX, z: endZ },
      ],
    });
  }

  if (candidates.length === 0) {
    return [
      { x: startX, z: startZ },
      { x: endX, z: endZ },
    ];
  }

  candidates.sort((a, b) => a.cost - b.cost);
  return candidates[0].pts;
}

export function createMissionGuide(
  mats: ParisMaterials,
  guideArrowMap: THREE.Texture
): MissionGuideController {
  const vertexCount = SAMPLES * 2;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint16Array(SEGMENTS * 6);

  for (let i = 0; i < SAMPLES; i++) {
    const v = i / SEGMENTS;
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v;
  }

  for (let i = 0; i < SEGMENTS; i++) {
    const v0 = i * 2;
    const v1 = v0 + 1;
    const v2 = v0 + 2;
    const v3 = v0 + 3;
    const base = i * 6;
    indices[base] = v0;
    indices[base + 1] = v1;
    indices[base + 2] = v2;
    indices[base + 3] = v1;
    indices[base + 4] = v3;
    indices[base + 5] = v2;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const mesh = new THREE.Mesh(geometry, mats.missionGuide);
  mesh.name = 'mission-ground-guide';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;

  // Reusable per-frame scratch arrays (zero heap allocations in tick)
  const sampleX = new Float32Array(SAMPLES);
  const sampleZ = new Float32Array(SAMPLES);
  const cumLen = new Float32Array(8);

  const hide = () => {
    mesh.visible = false;
  };

  const update = (
    fromPos: THREE.Vector3,
    target: { x: number; y: number; z: number } | null,
    inBoat: boolean,
    dt: number
  ) => {
    if (!target) {
      mesh.visible = false;
      return;
    }

    const waypoints = computeGuidedWaypoints(fromPos.x, fromPos.z, target.x, target.z, inBoat);
    const wpCount = waypoints.length;
    cumLen[0] = 0;
    for (let i = 1; i < wpCount; i++) {
      const seg = Math.hypot(
        waypoints[i].x - waypoints[i - 1].x,
        waypoints[i].z - waypoints[i - 1].z
      );
      cumLen[i] = cumLen[i - 1] + seg;
    }

    const totalDist = cumLen[wpCount - 1];
    if (totalDist < 2.5) {
      mesh.visible = false;
      return;
    }

    mesh.visible = true;
    const startOffset = Math.min(1.6, totalDist * 0.2);
    const endTrim = Math.min(0.8, totalDist * 0.15);
    const usableSpan = Math.max(0.5, totalDist - startOffset - endTrim);

    // Sample evenly along the polyline
    let segIdx = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const dist = startOffset + (i / SEGMENTS) * usableSpan;
      while (segIdx < wpCount - 2 && dist > cumLen[segIdx + 1]) {
        segIdx++;
      }
      const segStart = cumLen[segIdx];
      const segLen = Math.max(0.0001, cumLen[segIdx + 1] - segStart);
      const t = Math.max(0, Math.min(1, (dist - segStart) / segLen));
      sampleX[i] = waypoints[segIdx].x + (waypoints[segIdx + 1].x - waypoints[segIdx].x) * t;
      sampleZ[i] = waypoints[segIdx].z + (waypoints[segIdx + 1].z - waypoints[segIdx].z) * t;
    }

    // Populate ribbon left/right vertices conforming to streets, bridges, and slopes
    for (let i = 0; i < SAMPLES; i++) {
      const prev = i > 0 ? i - 1 : i;
      const next = i < SAMPLES - 1 ? i + 1 : i;
      let tx = sampleX[next] - sampleX[prev];
      let tz = sampleZ[next] - sampleZ[prev];
      const len = Math.hypot(tx, tz);
      if (len > 0.0001) {
        tx /= len;
        tz /= len;
      } else {
        tx = 0;
        tz = -1;
      }

      // Perpendicular right vector in XZ plane: (-tz, tx)
      const rx = -tz;
      const rz = tx;
      const px = sampleX[i];
      const pz = sampleZ[i];
      const lx = px - rx * RIBBON_HALF_WIDTH;
      const lz = pz - rz * RIBBON_HALF_WIDTH;
      const rgtX = px + rx * RIBBON_HALF_WIDTH;
      const rgtZ = pz + rz * RIBBON_HALF_WIDTH;

      const py = inBoat
        ? -1.48
        : Math.max(
            groundHeightAt(px, pz),
            groundHeightAt(lx, lz),
            groundHeightAt(rgtX, rgtZ)
          ) + 0.17;

      const vBase = i * 6;
      positions[vBase] = lx;
      positions[vBase + 1] = py;
      positions[vBase + 2] = lz;

      positions[vBase + 3] = rgtX;
      positions[vBase + 4] = py;
      positions[vBase + 5] = rgtZ;
    }

    posAttr.needsUpdate = true;

    // Scale chevron density to ribbon length and scroll forward toward objective
    guideArrowMap.repeat.set(1, Math.max(2, usableSpan / 3.4));
    guideArrowMap.offset.y = (((guideArrowMap.offset.y - dt * 2.2) % 1) + 1) % 1;
  };

  return { mesh, update, hide };
}
