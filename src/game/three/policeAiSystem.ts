import * as THREE from 'three';
import { SoundEngine } from '../audio/soundEngine';
import { VehicleKind } from '../types';
import { BoxCollider, resolveWorldCollisions } from './collisionSystem';
import { computeGuidedWaypoints } from './missionGuide';
import { groundHeightAt, isInSeineWater, seineCenterZ } from './terrain';
import {
  BuiltHelicopter,
  BuiltRoadblock,
  BuiltVehicle,
  createVehicleMesh,
} from './vehiclesBuilder';

export function spawnPoliceBackupUnit(
  scene: THREE.Scene,
  vehicles: BuiltVehicle[],
  refPos: THREE.Vector3,
  wantedStars: number,
  playerInBoat = false
): void {
  // Spawn a Seine river police speedboat when the player flees by water at 2★+
  if (playerInBoat && wantedStars >= 2) {
    const activeRiverCops = vehicles.filter((v) => v.isBoat && v.isPolice && v.aiMode === 'chase').length;
    if (activeRiverCops === 0) {
      const dir = refPos.x > 0 ? -1 : 1;
      const bx = THREE.MathUtils.clamp(refPos.x + dir * 56, -155, 155);
      const bz = seineCenterZ(bx);
      const riverCop = createVehicleMesh(
        `police-boat-${Date.now()}`,
        'boat',
        bx,
        -1.42,
        bz,
        Math.atan2(refPos.x - bx, refPos.z - bz),
        'chase'
      );
      riverCop.isPolice = true;
      riverCop.name = 'Vedette Brigade Fluviale';
      const barGeo = new THREE.BoxGeometry(0.45, 0.16, 0.24);
      const redBeacon = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
      redBeacon.position.set(-0.24, 1.16, 0.44);
      const blueBeacon = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      blueBeacon.position.set(0.24, 1.16, 0.44);
      riverCop.bodyTiltGroup.add(redBeacon, blueBeacon);
      riverCop.sirenRed = redBeacon;
      riverCop.sirenBlue = blueBeacon;
      scene.add(riverCop.root);
      vehicles.push(riverCop);
      return;
    }
  }

  const activeChasers = vehicles.filter((v) => !v.isBoat && v.isPolice && v.aiMode === 'chase').length;
  const desired = Math.min(5, wantedStars + (wantedStars >= 2 ? 1 : 0));
  if (activeChasers >= desired) return;

  const spawnUndercover = wantedStars >= 2 && activeChasers % 2 === 1;
  const kind: VehicleKind = spawnUndercover ? 'undercover' : 'police';

  for (let attempt = 0; attempt < 6; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const sx = THREE.MathUtils.clamp(refPos.x + Math.cos(angle) * 58, -160, 160);
    const sz = THREE.MathUtils.clamp(refPos.z + Math.sin(angle) * 58, -140, 120);
    if (isInSeineWater(sx, sz)) continue;
    const sy = Math.max(0, groundHeightAt(sx, sz));
    const cop = createVehicleMesh(
      `police-${Date.now()}-${attempt}`,
      kind,
      sx,
      sy,
      sz,
      Math.atan2(refPos.x - sx, refPos.z - sz),
      'chase'
    );
    scene.add(cop.root);
    vehicles.push(cop);
    break;
  }
}

export function resetTacticalPursuit(
  roadblocks: BuiltRoadblock[],
  helicopter: BuiltHelicopter | null | undefined,
  sound: SoundEngine
): void {
  for (const rb of roadblocks) {
    rb.active = false;
    rb.breached = false;
    rb.root.visible = false;
    rb.barriersGroup.visible = true;
  }
  if (helicopter) {
    helicopter.active = false;
    helicopter.root.visible = false;
    helicopter.searchlightDisc.visible = false;
  }
  sound.updateHelicopterRotor(false, 0);
}

export interface TrafficPursuitContext {
  vehicles: BuiltVehicle[];
  activeVehicle: BuiltVehicle | null;
  playerPos: THREE.Vector3;
  playerHealth: number;
  pinnedTimer: number;
  wantedStars: number;
  storefrontColliders: BoxCollider[];
  sound: SoundEngine;
  onAddWantedStar: (delta: number) => void;
  onToast: (msg: string) => void;
  onSpawnBurst: (x: number, y: number, z: number, colorHex: number, count: number) => void;
  onSetShakeAndHitstop: (shake: number, hitstop: number) => void;
  onBustedArrested: () => void;
}

export function updateTrafficAndPursuitVehicles(
  ctx: TrafficPursuitContext,
  dt: number,
  elapsed: number
): { playerHealth: number; pinnedTimer: number } {
  const targetPos = ctx.activeVehicle ? ctx.activeVehicle.pos : ctx.playerPos;
  let playerHealth = ctx.playerHealth;
  let pinnedTimer = ctx.pinnedTimer;

  for (const v of ctx.vehicles) {
    if (v === ctx.activeVehicle) continue;

    // Police flashing lightbar & undercover BAC activation at 2★+
    if (v.isUndercover) {
      if (v.aiMode === 'cruise' && ctx.wantedStars >= 2) {
        v.aiMode = 'chase';
        const dist = Math.hypot(targetPos.x - v.pos.x, targetPos.z - v.pos.z);
        if (dist < 75) {
          ctx.onToast('Alerte BAC : berline banalisée en poursuite !');
        }
      }
      if (v.sirenRed && v.sirenBlue) {
        const showStrobes = v.aiMode === 'chase';
        const toggle = Math.floor(elapsed * 10) % 2 === 0;
        v.sirenRed.visible = showStrobes && toggle;
        v.sirenBlue.visible = showStrobes && !toggle;
      }
    } else if (v.isPolice && v.sirenRed && v.sirenBlue) {
      const activeFlash = v.aiMode === 'chase' || ctx.wantedStars > 0;
      const toggle = Math.floor(elapsed * 9) % 2 === 0;
      v.sirenRed.visible = activeFlash ? toggle : true;
      v.sirenBlue.visible = activeFlash ? !toggle : true;
    }

    if (v.aiMode === 'cruise') {
      const axis = v.aiCruiseAxis ?? 'x';
      const fwdX = axis === 'x' ? v.aiCruiseDir : 0;
      const fwdZ = axis === 'z' ? v.aiCruiseDir : 0;

      // Simple defensive braking if player or another vehicle is directly in the lane ahead
      let targetCruiseSpeed = 13;
      const toPlayerX = targetPos.x - v.pos.x;
      const toPlayerZ = targetPos.z - v.pos.z;
      const playerAhead = toPlayerX * fwdX + toPlayerZ * fwdZ;
      const playerLat = Math.abs(toPlayerX * fwdZ - toPlayerZ * fwdX);
      if (playerAhead > 1.5 && playerAhead < 11 && playerLat < 2.6) {
        targetCruiseSpeed = playerAhead < 6 ? 0 : 5.5;
        if (playerAhead < 7.5 && v.speed > 4) {
          ctx.sound.playCarHorn();
        }
      } else {
        for (const other of ctx.vehicles) {
          if (other === v || other.isBoat) continue;
          const ox = other.pos.x - v.pos.x;
          const oz = other.pos.z - v.pos.z;
          const ahead = ox * fwdX + oz * fwdZ;
          const lat = Math.abs(ox * fwdZ - oz * fwdX);
          if (ahead > 1.5 && ahead < 9.5 && lat < 2.3) {
            targetCruiseSpeed = ahead < 5.5 ? 0 : 6;
            break;
          }
        }
      }

      v.speed = THREE.MathUtils.damp(v.speed, targetCruiseSpeed, 6, dt);

      if (axis === 'x') {
        v.pos.x += v.aiCruiseDir * v.speed * dt;
        if (v.pos.x > 132) v.pos.x = -132;
        if (v.pos.x < -132) v.pos.x = 132;
        v.pos.z = v.aiLaneIndex;
        v.yaw = v.aiCruiseDir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        v.pos.z += v.aiCruiseDir * v.speed * dt;
        if (v.pos.z > 98) v.pos.z = -114;
        if (v.pos.z < -114) v.pos.z = 98;
        v.pos.x = v.aiLaneIndex;
        v.yaw = v.aiCruiseDir === 1 ? 0 : Math.PI;
      }
      v.pos.y = Math.max(0, groundHeightAt(v.pos.x, v.pos.z));
      v.root.position.copy(v.pos);
      v.root.rotation.y = v.yaw;
      for (const w of v.wheels) w.rotation.x += (v.speed * dt) / 0.38;
    } else if (v.aiMode === 'chase') {
      if (ctx.wantedStars === 0) {
        v.aiMode = 'parked';
        v.speed = 0;
        continue;
      }

      if (v.isBoat) {
        const dx = targetPos.x - v.pos.x;
        const dz = targetPos.z - v.pos.z;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 2.2 * dt);
        v.speed = Math.min(v.maxSpeed * 0.85, 30);
        const nx = THREE.MathUtils.clamp(v.pos.x + Math.sin(v.yaw) * v.speed * dt, -165, 165);
        const nz = THREE.MathUtils.clamp(v.pos.z + Math.cos(v.yaw) * v.speed * dt, -40, 60);
        if (isInSeineWater(nx, nz)) {
          v.pos.x = nx;
          v.pos.z = nz;
        } else {
          v.pos.z = THREE.MathUtils.lerp(v.pos.z, seineCenterZ(v.pos.x), dt * 3);
          v.speed *= 0.6;
        }
        v.pos.y = -1.42 + Math.sin(elapsed * 3.4) * 0.06;
        v.root.position.copy(v.pos);
        v.root.rotation.y = v.yaw;
      } else {
        // Route via bridges when player is across the Seine
        const waypoints = computeGuidedWaypoints(
          v.pos.x,
          v.pos.z,
          targetPos.x,
          targetPos.z,
          false
        );
        let aimX = targetPos.x;
        let aimZ = targetPos.z;
        if (waypoints.length > 2) {
          const wp1 = waypoints[1];
          const wp2 = waypoints[2];
          const d1 = Math.hypot(wp1.x - v.pos.x, wp1.z - v.pos.z);
          if (d1 > 7.5) {
            aimX = wp1.x;
            aimZ = wp1.z;
          } else {
            const d2 = Math.hypot(wp2.x - v.pos.x, wp2.z - v.pos.z);
            if (d2 > 7.5) {
              aimX = wp2.x;
              aimZ = wp2.z;
            }
          }
        }

        const dx = aimX - v.pos.x;
        const dz = aimZ - v.pos.z;
        const distToPlayer = Math.hypot(targetPos.x - v.pos.x, targetPos.z - v.pos.z);
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 2.75 * dt);

        v.speed =
          distToPlayer > 6
            ? Math.min(v.maxSpeed * (0.74 + ctx.wantedStars * 0.05), 35)
            : 14;
        const nx = v.pos.x + Math.sin(v.yaw) * v.speed * dt;
        const nz = v.pos.z + Math.cos(v.yaw) * v.speed * dt;
        const res = resolveWorldCollisions(
          nx,
          nz,
          v.pos.y,
          1.4,
          v.pos.x,
          v.pos.z,
          ctx.storefrontColliders
        );
        if (res.hit) {
          // Slide around obstacle corners cleanly
          v.yaw += (diff >= 0 ? 1 : -1) * 1.15 * dt;
          v.speed *= 0.85;
        }
        v.pos.set(res.x, Math.max(0, groundHeightAt(res.x, res.z)), res.z);
        v.root.position.copy(v.pos);
        v.root.rotation.y = v.yaw;
        for (const w of v.wheels) w.rotation.x += (v.speed * dt) / 0.38;
      }
    }

    if (ctx.activeVehicle) {
      const dx = ctx.activeVehicle.pos.x - v.pos.x;
      const dz = ctx.activeVehicle.pos.z - v.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.2 && dist > 0.01) {
        const push = (3.2 - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        ctx.activeVehicle.pos.x += nx * push;
        ctx.activeVehicle.pos.z += nz * push;
        v.pos.x -= nx * push;
        v.pos.z -= nz * push;
        v.root.position.copy(v.pos);

        if (Math.abs(ctx.activeVehicle.speed) > 8 || v.aiMode === 'chase') {
          ctx.sound.playCrash(0.9);
          ctx.onSetShakeAndHitstop(0.28, 0.04);
          ctx.activeVehicle.speed *= 0.65;
          const isVan = ctx.activeVehicle.kind === 'van';
          ctx.activeVehicle.health = Math.max(0, ctx.activeVehicle.health - (isVan ? 4.5 : 7));
          ctx.onSpawnBurst(v.pos.x, v.pos.y + 1, v.pos.z, 0xffaa33, 10);
          if (v.isPolice && ctx.wantedStars < 2) {
            ctx.onAddWantedStar(1);
          } else if (ctx.wantedStars === 0 && Math.abs(ctx.activeVehicle.speed) > 12) {
            const threshold = ctx.activeVehicle.kind === 'taxi' ? 18 : 12;
            if (Math.abs(ctx.activeVehicle.speed) > threshold) {
              ctx.onAddWantedStar(1);
              ctx.onToast('Collision signalée à la Police ! +1 ★');
            }
          }
        }
      }
    } else if (v.aiMode === 'chase') {
      const dx = ctx.playerPos.x - v.pos.x;
      const dz = ctx.playerPos.z - v.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.5) {
        pinnedTimer += dt;
        playerHealth = Math.max(0, playerHealth - 18 * dt);
        if (pinnedTimer > 2.2 || playerHealth <= 0) {
          ctx.onBustedArrested();
          return { playerHealth, pinnedTimer };
        }
      }
    }
  }

  if (!ctx.activeVehicle) {
    pinnedTimer = Math.max(0, pinnedTimer - dt * 2);
  }

  return { playerHealth, pinnedTimer };
}

export interface TacticalPursuitContext {
  wantedStars: number;
  insideBuilding: boolean;
  activeVehicle: BuiltVehicle | null;
  playerPos: THREE.Vector3;
  roadblocks: BuiltRoadblock[];
  helicopter: BuiltHelicopter | null | undefined;
  sound: SoundEngine;
  onAddCash: (delta: number) => void;
  onToast: (msg: string) => void;
  onSpawnBurst: (x: number, y: number, z: number, colorHex: number, count: number) => void;
  onSetShakeAndHitstop: (shake: number, hitstop: number) => void;
}

export function updateRoadblocksAndHelicopter(
  ctx: TacticalPursuitContext,
  dt: number,
  elapsed: number
): boolean {
  const playerRef = ctx.activeVehicle ? ctx.activeVehicle.pos : ctx.playerPos;

  // 1. Tactical Police Roadblocks (3★+)
  if (ctx.wantedStars >= 3) {
    let activeCount = ctx.roadblocks.filter((r) => r.active).length;
    if (activeCount < 2) {
      const candidates = [...ctx.roadblocks]
        .filter((r) => !r.active)
        .sort((a, b) => a.pos.distanceToSquared(playerRef) - b.pos.distanceToSquared(playerRef));
      for (const rb of candidates) {
        if (activeCount >= 2) break;
        if (rb.pos.distanceTo(playerRef) > 36) {
          rb.active = true;
          rb.breached = false;
          rb.root.visible = true;
          rb.barriersGroup.visible = true;
          activeCount++;
        }
      }
    }
  } else {
    for (const rb of ctx.roadblocks) {
      if (rb.active) {
        rb.active = false;
        rb.breached = false;
        rb.root.visible = false;
        rb.barriersGroup.visible = true;
      }
    }
  }

  // Check vehicle impact against active unbreached roadblocks
  if (!ctx.insideBuilding) {
    for (const rb of ctx.roadblocks) {
      if (!rb.active || rb.breached) continue;
      if (ctx.activeVehicle && !ctx.activeVehicle.isBoat && !ctx.activeVehicle.isScooter && !ctx.activeVehicle.isBike) {
        const dx = ctx.activeVehicle.pos.x - rb.pos.x;
        const dz = ctx.activeVehicle.pos.z - rb.pos.z;
        const dist = Math.hypot(dx, dz);
        const hitRadius = 4.5;
        const breachSpeed = ctx.activeVehicle.kind === 'van' ? 13 : 19;
        if (dist < hitRadius) {
          if (Math.abs(ctx.activeVehicle.speed) > breachSpeed) {
            rb.breached = true;
            rb.barriersGroup.visible = false;
            ctx.activeVehicle.speed *= ctx.activeVehicle.kind === 'van' ? 0.85 : 0.72;
            const dmg = ctx.activeVehicle.kind === 'van' ? 5 : 12;
            ctx.activeVehicle.health = Math.max(0, ctx.activeVehicle.health - dmg);
            ctx.onSetShakeAndHitstop(0.42, 0.05);
            ctx.sound.playCrash(1.25);
            ctx.onSpawnBurst(rb.pos.x, rb.pos.y + 1.4, rb.pos.z, 0xf97316, 26);
            ctx.onAddCash(150);
            ctx.onToast(`${rb.name} forcé ! +150 €`);
          } else {
            const nx = dist > 0.01 ? dx / dist : 0;
            const nz = dist > 0.01 ? dz / dist : 1;
            ctx.activeVehicle.pos.x = rb.pos.x + nx * 4.6;
            ctx.activeVehicle.pos.z = rb.pos.z + nz * 4.6;
            ctx.activeVehicle.speed *= -0.45;
            ctx.activeVehicle.health = Math.max(0, ctx.activeVehicle.health - 6);
            ctx.onSetShakeAndHitstop(0.24, 0);
            ctx.sound.playCrash(0.75);
            ctx.onToast('Barrage solide ! Prenez plus d’élan pour le forcer.');
          }
        }
      }
    }
  }

  // 2. Gendarmerie Helicopter Pursuit (4★+)
  const heli = ctx.helicopter;
  if (!heli) return false;

  if (!heli.active && ctx.wantedStars >= 4) {
    heli.active = true;
    heli.pos.set(
      THREE.MathUtils.clamp(playerRef.x - 65, -160, 160),
      32,
      THREE.MathUtils.clamp(playerRef.z - 65, -140, 120)
    );
    heli.root.visible = true;
  } else if (heli.active && ctx.wantedStars <= 2) {
    heli.active = false;
    heli.root.visible = false;
    heli.searchlightDisc.visible = false;
    ctx.sound.updateHelicopterRotor(false, 0);
    return false;
  }

  if (!heli.active) {
    return false;
  }

  if (ctx.insideBuilding) {
    heli.root.visible = false;
    heli.searchlightDisc.visible = false;
    ctx.sound.updateHelicopterRotor(false, 0);
    return false;
  }

  heli.root.visible = true;
  heli.searchlightDisc.visible = true;

  const orbitRadius = 7.5;
  const targetX = playerRef.x + Math.cos(elapsed * 0.65) * orbitRadius;
  const targetZ = playerRef.z + Math.sin(elapsed * 0.65) * orbitRadius;
  const targetY = 27 + Math.sin(elapsed * 1.4) * 1.4;

  const dx = targetX - heli.pos.x;
  const dz = targetZ - heli.pos.z;
  const horizDist = Math.hypot(dx, dz);
  const maxHeliStep = 23.5 * dt;
  if (horizDist > 0.1) {
    const step = Math.min(horizDist, maxHeliStep);
    heli.pos.x += (dx / horizDist) * step;
    heli.pos.z += (dz / horizDist) * step;
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - heli.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    heli.yaw += diff * Math.min(1, dt * 3.5);
  }
  heli.pos.y = THREE.MathUtils.damp(heli.pos.y, targetY, 3.0, dt);

  heli.root.position.copy(heli.pos);
  heli.root.rotation.y = heli.yaw;
  heli.bodyGroup.rotation.x = THREE.MathUtils.damp(
    heli.bodyGroup.rotation.x,
    Math.min(0.18, horizDist * 0.008),
    5,
    dt
  );
  heli.mainRotor.rotation.y += dt * 22;
  heli.tailRotor.rotation.x += dt * 34;

  const strobeTick = Math.floor(elapsed * 8) % 2 === 0;
  heli.strobeRed.visible = strobeTick;
  heli.strobeBlue.visible = !strobeTick;

  const bx = heli.pos.x + Math.sin(heli.yaw) * 1.4;
  const bz = heli.pos.z + Math.cos(heli.yaw) * 1.4;
  const by = Math.max(0, groundHeightAt(bx, bz)) + 0.12;
  heli.beamPos.set(bx, by, bz);
  heli.searchlightDisc.position.copy(heli.beamPos);
  const drop = Math.max(10, heli.pos.y - by);
  heli.beamMesh.scale.y = drop / 29;
  heli.beamMesh.position.y = -drop * 0.5;

  const shelteredUnderEiffel = Math.hypot(playerRef.x + 88, playerRef.z - 56) < 11;
  const shelteredUnderArc = Math.hypot(playerRef.x + 95, playerRef.z + 68) < 7.5;
  const distToBeam = Math.hypot(playerRef.x - bx, playerRef.z - bz);
  const inHeliSpotlight = distToBeam < 9.5 && !shelteredUnderEiffel && !shelteredUnderArc;

  const heliPlayerDist = Math.hypot(playerRef.x - heli.pos.x, playerRef.z - heli.pos.z);
  const proxNorm = Math.max(0, 1 - heliPlayerDist / 90);
  ctx.sound.updateHelicopterRotor(true, proxNorm);

  return inHeliSpotlight;
}
