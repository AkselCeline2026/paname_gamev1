import {
  ENTERABLE_BUILDINGS,
  GARAGE_SPOTS,
  MEDALLIONS,
  METRO_STATIONS,
  MISSIONS,
  MONUMENTS,
  SPEED_RADARS,
  VELIB_STATIONS,
} from '../data/monuments';
import { MinimapBlip } from '../types';
import { BuiltHelicopter, BuiltRoadblock, BuiltVehicle } from './vehiclesBuilder';

export interface MinimapInput {
  vehicles: BuiltVehicle[];
  activeVehicle: BuiltVehicle | null;
  roadblocks: BuiltRoadblock[];
  helicopter?: BuiltHelicopter | null;
  wantedStars: number;
  activeMissionId: string | null;
  activeMissionStepIndex: number;
  completedMissions: Set<string>;
  playerX?: number;
  playerZ?: number;
  collectedMedallions?: Set<string>;
}

export function buildMinimapBlips(input: MinimapInput): MinimapBlip[] {
  const blips: MinimapBlip[] = [];

  for (const m of MONUMENTS) {
    blips.push({ x: m.position[0], z: m.position[2], kind: 'monument', label: m.shortName });
  }
  for (const g of GARAGE_SPOTS) {
    blips.push({ x: g.position[0], z: g.position[2], kind: 'garage' });
  }
  for (const st of METRO_STATIONS) {
    blips.push({ x: st.position[0], z: st.position[2], kind: 'metro' });
  }
  for (const sr of SPEED_RADARS) {
    blips.push({ x: sr.position[0], z: sr.position[2], kind: 'radar', label: sr.name });
  }
  for (const vs of VELIB_STATIONS) {
    blips.push({ x: vs.position[0], z: vs.position[2], kind: 'velib' });
  }
  for (const b of ENTERABLE_BUILDINGS) {
    blips.push({ x: b.doorPosition[0], z: b.doorPosition[2], kind: 'building' });
  }

  if (input.activeMissionId) {
    const m = MISSIONS.find((ms) => ms.id === input.activeMissionId);
    const step = m?.steps[input.activeMissionStepIndex];
    if (step && m?.challengeKind !== 'evasion-survive' && m?.challengeKind !== 'stunt-radar') {
      blips.push({ x: step.target[0], z: step.target[2], kind: 'mission' });
    }
  } else {
    for (const m of MISSIONS) {
      if (!input.completedMissions.has(m.id)) {
        blips.push({ x: m.startPos[0], z: m.startPos[2], kind: 'mission', label: m.title });
      }
    }
  }

  for (const v of input.vehicles) {
    if (v === input.activeVehicle) continue;
    if (v.isPolice && (v.aiMode === 'chase' || (!v.isUndercover && input.wantedStars > 0))) {
      blips.push({
        x: v.pos.x,
        z: v.pos.z,
        kind: 'police',
        radiusWorld: v.aiMode === 'chase' && input.wantedStars > 0 ? 46 : undefined,
      });
    } else if (!input.activeVehicle) {
      blips.push({ x: v.pos.x, z: v.pos.z, kind: 'vehicle' });
    }
  }

  for (const rb of input.roadblocks) {
    if (rb.active && !rb.breached) {
      blips.push({ x: rb.pos.x, z: rb.pos.z, kind: 'roadblock', label: rb.name });
    }
  }

  if (input.helicopter?.active) {
    blips.push({
      x: input.helicopter.beamPos.x,
      z: input.helicopter.beamPos.z,
      kind: 'helicopter',
      radiusWorld: 10,
    });
  }

  if (
    !input.activeMissionId &&
    input.playerX !== undefined &&
    input.playerZ !== undefined &&
    input.collectedMedallions
  ) {
    for (const med of MEDALLIONS) {
      if (input.collectedMedallions.has(med.id)) continue;
      const d = Math.hypot(med.position[0] - input.playerX, med.position[2] - input.playerZ);
      if (d <= 55) {
        blips.push({
          x: med.position[0],
          z: med.position[2],
          kind: 'medallion',
          label: med.hint,
        });
      }
    }
  }

  return blips;
}
