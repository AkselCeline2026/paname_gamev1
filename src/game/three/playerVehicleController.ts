import * as THREE from 'three';
import { SoundEngine } from '../audio/soundEngine';
import {
  GARAGE_SPOTS,
  PARISIAN_ENCOUNTER_LINES,
  ROADWORK_ZONES,
  SPEED_RADARS,
  STUNT_RAMPS,
} from '../data/monuments';
import { saveGarageData } from '../data/persistence';
import { EnterableBuildingDefinition, GarageSaveData, SurfaceType } from '../types';
import { BoxCollider, resolveWorldCollisions } from './collisionSystem';
import { PlayerRig } from './playerBuilder';
import { groundHeightAt, isInSeineWater, seineCenterZ, surfaceTypeAt } from './terrain';
import { BuiltVehicle, PedestrianNpc } from './vehiclesBuilder';

export interface TouchInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  nitro: boolean;
}

export interface OnFootState {
  playerPos: THREE.Vector3;
  playerVel: THREE.Vector3;
  playerYaw: number;
  isGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export function updateOnFootPlayer(
  state: OnFootState,
  playerRig: PlayerRig,
  heldKeys: Set<string>,
  touchKeys: TouchInputState,
  camYaw: number,
  insideBuilding: EnterableBuildingDefinition | null,
  storefrontColliders: BoxCollider[],
  sound: SoundEngine,
  dt: number
): void {
  let moveForward = 0;
  let moveRight = 0;

  if (
    heldKeys.has('KeyW') ||
    heldKeys.has('KeyZ') ||
    heldKeys.has('ArrowUp') ||
    touchKeys.forward
  ) {
    moveForward += 1;
  }
  if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown') || touchKeys.backward) {
    moveForward -= 1;
  }
  if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight') || touchKeys.right) {
    moveRight += 1;
  }
  if (
    heldKeys.has('KeyA') ||
    heldKeys.has('KeyQ') ||
    heldKeys.has('ArrowLeft') ||
    touchKeys.left
  ) {
    moveRight -= 1;
  }
  if (touchKeys.brake && state.isGrounded) {
    state.jumpBufferTimer = 0.14;
  }

  const sprinting = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');
  const maxSpeed = sprinting ? 20 : 12;

  let dirX = 0;
  let dirZ = 0;
  if (moveForward !== 0 || moveRight !== 0) {
    const sinY = Math.sin(camYaw);
    const cosY = Math.cos(camYaw);
    dirX = -sinY * moveForward + cosY * moveRight;
    dirZ = -cosY * moveForward - sinY * moveRight;
    const len = Math.hypot(dirX, dirZ) || 1;
    dirX /= len;
    dirZ /= len;
  }

  const targetVx = dirX * maxSpeed;
  const targetVz = dirZ * maxSpeed;
  const accel = state.isGrounded ? 14 : 6;
  state.playerVel.x = THREE.MathUtils.damp(state.playerVel.x, targetVx, accel, dt);
  state.playerVel.z = THREE.MathUtils.damp(state.playerVel.z, targetVz, accel, dt);

  const nextX = insideBuilding
    ? THREE.MathUtils.clamp(
        state.playerPos.x + state.playerVel.x * dt,
        insideBuilding.interiorCenter[0] - 7.3,
        insideBuilding.interiorCenter[0] + 7.3
      )
    : THREE.MathUtils.clamp(state.playerPos.x + state.playerVel.x * dt, -175, 175);
  const nextZ = insideBuilding
    ? THREE.MathUtils.clamp(
        state.playerPos.z + state.playerVel.z * dt,
        insideBuilding.interiorCenter[2] - 6.3,
        insideBuilding.interiorCenter[2] + 6.3
      )
    : THREE.MathUtils.clamp(state.playerPos.z + state.playerVel.z * dt, -155, 135);

  if (insideBuilding) {
    const cx = insideBuilding.interiorCenter[0];
    const cz = insideBuilding.interiorCenter[2];
    if (Math.abs(nextX - cx) < 3.9 && nextZ > cz - 4.9 && nextZ < cz - 3.0) {
      state.playerPos.z = Math.max(cz - 3.0, nextZ);
    } else {
      state.playerPos.x = nextX;
      state.playerPos.z = nextZ;
    }
  } else {
    const resolved = resolveWorldCollisions(
      nextX,
      nextZ,
      state.playerPos.y,
      0.65,
      state.playerPos.x,
      state.playerPos.z,
      storefrontColliders
    );
    state.playerPos.x = resolved.x;
    state.playerPos.z = resolved.z;
  }

  if (state.isGrounded) {
    state.coyoteTimer = 0.12;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }
  if (state.jumpBufferTimer > 0) {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }
  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    state.playerVel.y = 9.4;
    state.isGrounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    sound.playJump();
  }

  state.playerVel.y -= 24 * dt;
  state.playerPos.y += state.playerVel.y * dt;

  const groundY = insideBuilding
    ? insideBuilding.interiorCenter[1]
    : Math.max(0, groundHeightAt(state.playerPos.x, state.playerPos.z));
  if (state.playerPos.y <= groundY) {
    state.playerPos.y = groundY;
    state.playerVel.y = 0;
    state.isGrounded = true;
  } else {
    state.isGrounded = false;
  }

  const hSpeed = Math.hypot(state.playerVel.x, state.playerVel.z);
  if (hSpeed > 0.6) {
    const targetYaw = Math.atan2(state.playerVel.x, state.playerVel.z);
    let diff = targetYaw - state.playerYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.playerYaw += diff * Math.min(1, dt * 12);
    if (state.isGrounded) {
      sound.playFootstep(sprinting);
    }
  }

  playerRig.root.position.copy(state.playerPos);
  playerRig.root.rotation.y = state.playerYaw;
  playerRig.animate(dt, Math.min(1, hSpeed / 18), !state.isGrounded);
}

export interface DrivingRuntimeState {
  nitroCharge: number;
  nitroActive: boolean;
  nitroWasActive: boolean;
  driftComboScore: number;
  driftActive: boolean;
  driftSlipAngle: number;
  isBraking: boolean;
  comboMultiplier?: number;
  comboTimer?: number;
  surfaceType?: SurfaceType;
  challengeJumps: number;
  challengeRadars: number;
  challengeDriftScore: number;
  vehicleAirTimer: number;
  stuntCooldown: number;
  garageCooldown: number;
  wantedStars: number;
  wantedEvadeTimer: number;
  camYaw: number;
}

export interface DrivenVehicleContext {
  vehicle: BuiltVehicle;
  vehicles?: BuiltVehicle[];
  nearMissCooldowns?: Map<string, number>;
  heldKeys: Set<string>;
  touchKeys: TouchInputState;
  garageSave: GarageSaveData;
  storefrontColliders: BoxCollider[];
  radarFlashes: Map<string, THREE.Mesh>;
  radarFlashTimers: Map<string, number>;
  radarCooldowns: Map<string, number>;
  isDragging: boolean;
  elapsedTime: number;
  sound: SoundEngine;
  onAddCash: (delta: number) => void;
  onAddWantedStar: (delta: number) => void;
  onToast: (msg: string) => void;
  onSpawnBurst: (x: number, y: number, z: number, colorHex: number, count: number) => void;
  onCamShake: (shake: number) => void;
  onSyncPlayerPos: (pos: THREE.Vector3, yaw: number) => void;
  onWrecked: () => void;
}

export function updateDrivenVehicleState(
  drv: DrivingRuntimeState,
  ctx: DrivenVehicleContext,
  dt: number
): void {
  const v = ctx.vehicle;
  const h = v.handling;
  drv.comboMultiplier = drv.comboMultiplier ?? 1;
  drv.comboTimer = drv.comboTimer ?? 0;
  if (drv.comboTimer > 0) {
    drv.comboTimer = Math.max(0, drv.comboTimer - dt);
    if (drv.comboTimer === 0) {
      drv.comboMultiplier = 1;
    }
  }

  const surface = v.isBoat ? 'water' : surfaceTypeAt(v.pos.x, v.pos.z);
  drv.surfaceType = surface;
  const surfaceSpeedMult = surface === 'park' ? 0.72 : surface === 'cobble' ? 0.96 : 1.0;
  const surfaceGripMult = surface === 'park' ? 0.72 : surface === 'cobble' ? 0.76 : 1.0;
  const throttle =
    (ctx.heldKeys.has('KeyW') ||
    ctx.heldKeys.has('KeyZ') ||
    ctx.heldKeys.has('ArrowUp') ||
    ctx.touchKeys.forward
      ? 1
      : 0) -
    (ctx.heldKeys.has('KeyS') || ctx.heldKeys.has('ArrowDown') || ctx.touchKeys.backward ? 1 : 0);
  const steerInput =
    (ctx.heldKeys.has('KeyA') ||
    ctx.heldKeys.has('KeyQ') ||
    ctx.heldKeys.has('ArrowLeft') ||
    ctx.touchKeys.left
      ? 1
      : 0) -
    (ctx.heldKeys.has('KeyD') || ctx.heldKeys.has('ArrowRight') || ctx.touchKeys.right ? 1 : 0);
  const handbrake = ctx.heldKeys.has('Space') || ctx.touchKeys.brake;
  const nitroWanted =
    !v.isBike &&
    (ctx.heldKeys.has('ShiftLeft') ||
      ctx.heldKeys.has('ShiftRight') ||
      ctx.heldKeys.has('KeyN') ||
      ctx.touchKeys.nitro);

  const speedBonus = 1 + ctx.garageSave.upgrades.speed * 0.1;
  const armorReduction =
    (1 - ctx.garageSave.upgrades.armor * 0.18) * (v.kind === 'van' ? 0.72 : 1);

  drv.nitroActive = nitroWanted && throttle > 0 && drv.nitroCharge > 0.04;
  if (drv.nitroActive) {
    if (!drv.nitroWasActive) {
      ctx.sound.playNitroBoost();
    }
    drv.nitroCharge = Math.max(0, drv.nitroCharge - dt * 0.36);
    if (Math.random() < 0.65) {
      ctx.onSpawnBurst(v.pos.x, v.pos.y + 0.45, v.pos.z, 0x38bdf8, 1);
    }
  } else {
    const vtcMult = v.kind === 'vtc' ? 1.25 : 1;
    const rechargeRate = (0.13 + ctx.garageSave.upgrades.nitro * 0.065) * vtcMult;
    drv.nitroCharge = Math.min(1, drv.nitroCharge + dt * rechargeRate);
  }
  drv.nitroWasActive = drv.nitroActive;

  const effectiveMaxSpeed =
    v.maxSpeed * speedBonus * surfaceSpeedMult * (drv.nitroActive ? 1.35 : 1);
  const effectiveAccel = v.accel * speedBonus * (drv.nitroActive ? 1.55 : 1);

  drv.isBraking = false;
  if (throttle > 0) {
    if (v.speed < -1.0) {
      v.speed = Math.min(0, v.speed + h.brakeDecel * dt);
      drv.isBraking = true;
    } else {
      v.speed += effectiveAccel * dt;
    }
  } else if (throttle < 0) {
    if (v.speed > 1.0) {
      v.speed = Math.max(0, v.speed - h.brakeDecel * dt);
      drv.isBraking = true;
    } else {
      v.speed -= v.accel * 0.65 * dt;
    }
  } else {
    v.speed = THREE.MathUtils.damp(v.speed, 0, handbrake ? 4.8 : h.coastDamping, dt);
  }

  if (handbrake && v.speed > 2) {
    v.speed = THREE.MathUtils.damp(v.speed, 0, v.isScooter || v.isBike ? 4.2 : 2.1, dt);
    drv.isBraking = true;
  }
  v.speed = THREE.MathUtils.clamp(v.speed, -effectiveMaxSpeed * 0.4, effectiveMaxSpeed);

  const speedFactor = Math.min(1, Math.abs(v.speed) / 7.5);
  const speedRatio = Math.min(1, Math.abs(v.speed) / Math.max(1, v.maxSpeed));
  const speedSteerScale = THREE.MathUtils.lerp(1, h.highSpeedSteerScale, speedRatio);
  const dirSign = v.speed >= -0.2 ? 1 : -1;
  const driftBoost = handbrake ? (v.isScooter || v.isBike ? 1.18 : 1.38) : 1.0;
  v.yaw += steerInput * v.turnRate * speedFactor * speedSteerScale * dirSign * driftBoost * dt;

  // Lateral slip angle (four-wheel vehicles slide cleanly on handbrake / hard turns; cobbles induce wider drift)
  if (!v.isBike && !v.isScooter && !v.isBoat && Math.abs(v.speed) > 9 && Math.abs(steerInput) > 0) {
    const surfaceSlipBoost = surface === 'cobble' ? 1.24 : surface === 'park' ? 1.3 : 1.0;
    const slipDemand =
      (handbrake ? 1.0 : Math.max(0, (speedRatio - 0.52) * 0.82)) *
      steerInput *
      dirSign *
      h.maxSlipRad *
      surfaceSlipBoost;
    drv.driftSlipAngle = THREE.MathUtils.damp(
      drv.driftSlipAngle,
      slipDemand,
      h.driftGrip * Math.max(0.75, surfaceGripMult) * (handbrake ? 0.62 : 0.92),
      dt
    );
  } else {
    drv.driftSlipAngle = THREE.MathUtils.damp(drv.driftSlipAngle, 0, h.driftGrip * 1.4, dt);
  }

  // Live Drift Combo Scoring
  const isDrifting =
    !v.isBike &&
    !v.isBoat &&
    Math.abs(v.speed) > 11 &&
    (Math.abs(drv.driftSlipAngle) > 0.12 ||
      (Math.abs(steerInput) > 0 && (handbrake || Math.abs(v.speed) > 22)));
  if (isDrifting) {
    drv.driftActive = true;
    const slipMult = 1 + Math.min(1.2, Math.abs(drv.driftSlipAngle) * 2.0);
    const comboMult = drv.comboMultiplier ?? 1;
    const pts = dt * Math.abs(v.speed) * (handbrake ? 3.8 : 1.6) * slipMult * comboMult;
    drv.driftComboScore += pts;
    drv.challengeDriftScore += pts;
    if (Math.random() < 0.48) {
      ctx.onSpawnBurst(v.pos.x, v.pos.y + 0.25, v.pos.z, 0xe2e8f0, 1);
    }
  } else if (drv.driftActive) {
    drv.driftActive = false;
    const banked = Math.round(drv.driftComboScore);
    if (banked >= 40) {
      const reward = Math.min(550, Math.round(banked * 0.5));
      ctx.onAddCash(reward);
      drv.comboMultiplier = Math.min(5, (drv.comboMultiplier ?? 1) + 1);
      drv.comboTimer = 6.0;
      drv.nitroCharge = Math.min(1, drv.nitroCharge + 0.08);
      if (banked > ctx.garageSave.records.bestDriftScore) {
        ctx.garageSave.records.bestDriftScore = banked;
        saveGarageData(ctx.garageSave);
      }
      if (banked >= 85) {
        ctx.sound.playMedallion();
        ctx.onToast(`Drift maîtrisé (${banked} pts · ×${drv.comboMultiplier}) ! +${reward} € · +Nitro`);
      }
    }
    drv.driftComboScore = 0;
  }

  const targetSteerAngle = steerInput * 0.42;
  for (const p of v.frontSteerPivots) {
    p.rotation.y = THREE.MathUtils.damp(p.rotation.y, targetSteerAngle, 14, dt);
  }
  const wheelSpinDelta = (v.speed * dt) / 0.38;
  for (const w of v.wheels) {
    w.rotation.x += wheelSpinDelta;
  }

  const targetRoll = -steerInput * speedFactor * h.rollFactor * (handbrake ? 1.15 : 1.0);
  const pitchDriver = drv.isBraking ? 1.35 : -throttle;
  const targetPitch = v.isBoat ? throttle * -0.08 : pitchDriver * h.pitchFactor;
  v.bodyTiltGroup.rotation.z = THREE.MathUtils.damp(v.bodyTiltGroup.rotation.z, targetRoll, 10, dt);
  v.bodyTiltGroup.rotation.x = THREE.MathUtils.damp(v.bodyTiltGroup.rotation.x, targetPitch, 8, dt);

  const travelYaw = v.yaw - drv.driftSlipAngle;
  const vx = Math.sin(travelYaw) * v.speed;
  const vz = Math.cos(travelYaw) * v.speed;
  const nextX = THREE.MathUtils.clamp(v.pos.x + vx * dt, -172, 172);
  const nextZ = THREE.MathUtils.clamp(v.pos.z + vz * dt, -152, 132);
  const prevX = v.pos.x;
  const prevZ = v.pos.z;

  if (v.isBoat) {
    if (isInSeineWater(nextX, nextZ)) {
      v.pos.x = nextX;
      v.pos.z = nextZ;
    } else {
      if (isInSeineWater(nextX, prevZ)) v.pos.x = nextX;
      else if (isInSeineWater(prevX, nextZ)) v.pos.z = nextZ;
      v.speed *= -0.25;
    }
    v.pos.y = -1.42 + Math.sin(ctx.elapsedTime * 3.2) * 0.06;
    if (Math.abs(v.speed) > 10 && Math.random() < 0.35) {
      ctx.onSpawnBurst(v.pos.x, -1.3, v.pos.z, 0xbfe7ff, 1);
    }
  } else {
    const resolved = resolveWorldCollisions(
      nextX,
      nextZ,
      v.pos.y,
      h.collisionRadius,
      prevX,
      prevZ,
      ctx.storefrontColliders
    );

    if (resolved.hit && Math.abs(v.speed) > 6) {
      const sign = v.speed >= 0 ? 1 : -1;
      const travelDirX = Math.sin(travelYaw) * sign;
      const travelDirZ = Math.cos(travelYaw) * sign;
      const impactDot = -(travelDirX * resolved.normalX + travelDirZ * resolved.normalZ);

      if (impactDot < 0.45) {
        // Shallow scrape against Haussmann wall or curb: slide smoothly
        v.speed *= 0.85;
        v.health = Math.max(0, v.health - 1.5 * armorReduction);
        if (Math.abs(v.speed) > 16 && Math.random() < 0.5) {
          ctx.onSpawnBurst(resolved.x, v.pos.y + 0.55, resolved.z, 0xfbbf24, 2);
        }
      } else {
        // Direct impact
        const impactSpeed = Math.abs(v.speed);
        ctx.sound.playCrash(Math.min(1.4, impactSpeed / 26));
        ctx.onCamShake(Math.min(0.45, impactSpeed * 0.013));
        v.speed *= -0.26;
        drv.driftSlipAngle *= 0.2;
        v.health = Math.max(0, v.health - Math.max(4, impactSpeed * 0.22) * armorReduction);
        ctx.onSpawnBurst(resolved.x, v.pos.y + 0.7, resolved.z, 0xffaa33, 8);
      }
    }

    v.pos.x = resolved.x;
    v.pos.z = resolved.z;

    const speedKmh = Math.round(Math.abs(v.speed) * 4.2);
    for (const sr of SPEED_RADARS) {
      const cd = (ctx.radarCooldowns.get(sr.id) ?? 0) - dt;
      ctx.radarCooldowns.set(sr.id, Math.max(0, cd));
      const flashT = (ctx.radarFlashTimers.get(sr.id) ?? 0) - dt;
      ctx.radarFlashTimers.set(sr.id, Math.max(0, flashT));
      const flashMesh = ctx.radarFlashes.get(sr.id);
      if (flashMesh) flashMesh.visible = flashT > 0;

      if (!v.isBike && cd <= 0 && speedKmh >= sr.limitKmh + 25) {
        const dx = v.pos.x - sr.position[0];
        const dz = v.pos.z - sr.position[2];
        if (dx * dx + dz * dz < 64) {
          ctx.radarCooldowns.set(sr.id, 6.0);
          ctx.radarFlashTimers.set(sr.id, 0.32);
          if (flashMesh) flashMesh.visible = true;
          ctx.sound.playRadarFlash();
          ctx.onSpawnBurst(sr.position[0], 1.7, sr.position[2], 0xffffff, 18);
          drv.comboMultiplier = Math.min(5, (drv.comboMultiplier ?? 1) + 1);
          drv.comboTimer = 6.0;
          drv.nitroCharge = Math.min(1, drv.nitroCharge + 0.1);
          const radarBonus = 150 + (drv.comboMultiplier - 1) * 35;
          ctx.onAddCash(radarBonus);
          drv.challengeRadars += 1;
          ctx.garageSave.records.totalRadarsFlashed += 1;
          if (speedKmh > ctx.garageSave.records.maxRadarSpeedKmh) {
            ctx.garageSave.records.maxRadarSpeedKmh = speedKmh;
          }
          saveGarageData(ctx.garageSave);
          if (drv.wantedStars < 3 && (v.kind !== 'taxi' || speedKmh >= sr.limitKmh + 45)) {
            ctx.onAddWantedStar(1);
          }
          ctx.onToast(`Flash ${sr.name} · ${speedKmh} km/h (×${drv.comboMultiplier}) ! +${radarBonus} € · +Nitro`);
        }
      }
    }

    // Roadwork cones & barriers (scooters and bikes weave between cones cleanly; cars bounce/slow)
    if (!v.isScooter && !v.isBike && !v.isBoat) {
      for (const rw of ROADWORK_ZONES) {
        const dx = v.pos.x - rw.position[0];
        const dz = v.pos.z - rw.position[2];
        const dist = Math.hypot(dx, dz);
        if (dist < 2.9 && dist > 0.01) {
          const nx = dx / dist;
          const nz = dz / dist;
          v.pos.x = rw.position[0] + nx * 3.0;
          v.pos.z = rw.position[2] + nz * 3.0;
          if (Math.abs(v.speed) > 6) {
            v.speed *= -0.35;
            v.health = Math.max(0, v.health - 4 * armorReduction);
            ctx.sound.playCrash(0.65);
            ctx.onCamShake(0.18);
            ctx.onSpawnBurst(rw.position[0], v.pos.y + 0.6, rw.position[2], 0xf97316, 10);
            ctx.onToast(`${rw.name} ! Le Scooter faufile entre les plots.`);
          }
        }
      }
    }

    // High-speed Near-Miss Detection against nearby vehicles
    if (ctx.vehicles && ctx.nearMissCooldowns && !v.isBike && Math.abs(v.speed) > 19) {
      for (const other of ctx.vehicles) {
        if (other === v || other.isBoat) continue;
        const nmCd = (ctx.nearMissCooldowns.get(other.id) ?? 0) - dt;
        ctx.nearMissCooldowns.set(other.id, Math.max(0, nmCd));
        if (nmCd > 0) continue;
        const dist = Math.hypot(v.pos.x - other.pos.x, v.pos.z - other.pos.z);
        if (dist > 3.25 && dist < 4.9) {
          ctx.nearMissCooldowns.set(other.id, 4.5);
          drv.comboMultiplier = Math.min(5, (drv.comboMultiplier ?? 1) + 1);
          drv.comboTimer = 6.0;
          drv.nitroCharge = Math.min(1, drv.nitroCharge + 0.12);
          const nearPts = 50 * drv.comboMultiplier;
          drv.challengeDriftScore += nearPts;
          const nearCash = 40 * drv.comboMultiplier;
          ctx.onAddCash(nearCash);
          ctx.sound.playMedallion();
          ctx.onToast(`Frôlement trafic +${nearPts} pts (×${drv.comboMultiplier}) · +${nearCash} € · +Nitro`);
          break;
        }
      }
    }

    if (drv.stuntCooldown > 0) drv.stuntCooldown -= dt;
    for (const ramp of STUNT_RAMPS) {
      const dx = v.pos.x - ramp.position[0];
      const dz = v.pos.z - ramp.position[2];
      if (dx * dx + dz * dz < 16 && v.speed > 18 && drv.stuntCooldown <= 0 && v.vel.y <= 1) {
        v.vel.y = 11.5;
        drv.stuntCooldown = 2.5;
        drv.vehicleAirTimer = 0.05;
        ctx.onSpawnBurst(v.pos.x, v.pos.y + 0.5, v.pos.z, 0xffe49e, 18);
      }
    }

    const groundY = Math.max(0, groundHeightAt(v.pos.x, v.pos.z));
    v.vel.y -= 22 * dt;
    v.pos.y += v.vel.y * dt;
    if (v.pos.y <= groundY) {
      if (drv.vehicleAirTimer > 0.65) {
        drv.comboMultiplier = Math.min(5, (drv.comboMultiplier ?? 1) + 1);
        drv.comboTimer = 6.0;
        drv.nitroCharge = Math.min(1, drv.nitroCharge + 0.1);
        const jumpCash = 350 + (drv.comboMultiplier - 1) * 50;
        ctx.onAddCash(jumpCash);
        drv.challengeJumps += 1;
        ctx.garageSave.records.totalJumps += 1;
        saveGarageData(ctx.garageSave);
        ctx.sound.playMedallion();
        ctx.onToast(`Cascade aérienne (×${drv.comboMultiplier}) ! +${jumpCash} € · +Nitro`);
      }
      drv.vehicleAirTimer = 0;
      v.pos.y = groundY;
      v.vel.y = 0;
    } else {
      drv.vehicleAirTimer += dt;
    }
  }

  v.root.position.copy(v.pos);
  v.root.rotation.y = v.yaw;
  ctx.onSyncPlayerPos(v.pos, v.yaw);

  if (drv.garageCooldown > 0) drv.garageCooldown -= dt;
  if (!v.isBoat) {
    for (const g of GARAGE_SPOTS) {
      const dx = v.pos.x - g.position[0];
      const dz = v.pos.z - g.position[2];
      if (dx * dx + dz * dz < 18 && drv.garageCooldown <= 0) {
        if (drv.wantedStars > 0 || v.health < 100) {
          const serviceCost = drv.wantedStars > 0 ? 120 : 60;
          if (ctx.garageSave.cash >= serviceCost) {
            ctx.onAddCash(-serviceCost);
            drv.wantedStars = 0;
            drv.wantedEvadeTimer = 0;
            v.health = 100;
            drv.garageCooldown = 45.0;
            ctx.sound.playMissionComplete();
            ctx.onSpawnBurst(v.pos.x, v.pos.y + 1.4, v.pos.z, 0x38bdf8, 28);
            ctx.onToast(`Atelier Clandestin (-${serviceCost} €) : véhicule réparé et indice effacé (45 s) !`);
          } else {
            v.health = 100;
            drv.garageCooldown = 45.0;
            ctx.sound.playMedallion();
            ctx.onToast('Atelier Clandestin : réparation d’urgence offerte (120 € requis pour effacer les ★).');
          }
        }
      }
    }
  }

  ctx.sound.updateEngineHum(
    !v.isBike,
    Math.abs(v.speed) / Math.max(1, v.maxSpeed),
    v.isScooter,
    v.isBoat
  );
  if (!ctx.isDragging && Math.abs(v.speed) > 2.5) {
    const desiredCamYaw = v.yaw + Math.PI;
    let diff = desiredCamYaw - drv.camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    drv.camYaw += diff * Math.min(1, dt * 3.2);
  }

  if (v.health <= 0) {
    ctx.onWrecked();
  }
}

export function computeVehicleExitPosition(
  v: BuiltVehicle,
  storefrontColliders: BoxCollider[]
): THREE.Vector3 {
  const offsetDist = v.isBike ? 1.35 : 2.3;
  let exitX = v.pos.x - Math.cos(v.yaw) * offsetDist;
  let exitZ = v.pos.z + Math.sin(v.yaw) * offsetDist;

  if (v.isBoat) {
    const center = seineCenterZ(v.pos.x);
    const dir = v.pos.z >= center ? 1 : -1;
    exitX = v.pos.x;
    exitZ = center + dir * 24.5;
  } else {
    const candidate = resolveWorldCollisions(
      exitX,
      exitZ,
      v.pos.y,
      0.65,
      v.pos.x,
      v.pos.z,
      storefrontColliders
    );
    if (isInSeineWater(candidate.x, candidate.z)) {
      const altX = v.pos.x + Math.cos(v.yaw) * offsetDist;
      const altZ = v.pos.z - Math.sin(v.yaw) * offsetDist;
      const alt = resolveWorldCollisions(
        altX,
        altZ,
        v.pos.y,
        0.65,
        v.pos.x,
        v.pos.z,
        storefrontColliders
      );
      exitX = isInSeineWater(alt.x, alt.z) ? v.pos.x : alt.x;
      exitZ = isInSeineWater(alt.x, alt.z) ? v.pos.z : alt.z;
    } else {
      exitX = candidate.x;
      exitZ = candidate.z;
    }
  }
  return new THREE.Vector3(exitX, Math.max(0, groundHeightAt(exitX, exitZ)), exitZ);
}

export function updateParisPedestrians(
  npcs: PedestrianNpc[],
  threatPos: THREE.Vector3,
  fastThreat: boolean,
  chatterState: { text: string | null; timer: number; idx: number },
  dt: number
): void {
  for (let i = 0; i < npcs.length; i++) {
    const p = npcs[i];
    if (p.talkCooldown > 0) p.talkCooldown -= dt;
    if (p.stunTimer > 0) {
      p.stunTimer -= dt;
      p.leftLeg.rotation.x = 0;
      p.rightLeg.rotation.x = 0;
      p.leftArm.rotation.x = 0;
      p.rightArm.rotation.x = 0;
      continue;
    }

    const dx = p.x - threatPos.x;
    const dz = p.z - threatPos.z;
    const distSq = dx * dx + dz * dz;

    if (distSq < 48 && fastThreat) {
      p.fleeTimer = 2.0;
      p.greetTimer = 0;
      p.yaw = Math.atan2(dx, dz);
    } else if (p.fleeTimer > 0) {
      p.fleeTimer -= dt;
    } else if (p.greetTimer > 0) {
      p.greetTimer -= dt;
      p.leftLeg.rotation.x = THREE.MathUtils.damp(p.leftLeg.rotation.x, 0, 10, dt);
      p.rightLeg.rotation.x = THREE.MathUtils.damp(p.rightLeg.rotation.x, 0, 10, dt);
      p.leftArm.rotation.x = THREE.MathUtils.damp(p.leftArm.rotation.x, -0.35, 10, dt);
      p.rightArm.rotation.x = THREE.MathUtils.damp(p.rightArm.rotation.x, 0, 10, dt);
      continue;
    } else {
      if (p.talkCooldown <= 0) {
        for (let j = i + 1; j < npcs.length; j++) {
          const other = npcs[j];
          if (other.fleeTimer > 0 || other.greetTimer > 0 || other.talkCooldown > 0) continue;
          const pdx = other.x - p.x;
          const pdz = other.z - p.z;
          if (pdx * pdx + pdz * pdz < 4.5) {
            p.greetTimer = 1.6;
            other.greetTimer = 1.6;
            p.talkCooldown = 14;
            other.talkCooldown = 14;
            p.yaw = Math.atan2(pdx, pdz);
            other.yaw = Math.atan2(-pdx, -pdz);
            p.root.rotation.y = p.yaw;
            other.root.rotation.y = other.yaw;

            if (distSq < 750 && chatterState.timer <= 0) {
              const line =
                PARISIAN_ENCOUNTER_LINES[
                  chatterState.idx % PARISIAN_ENCOUNTER_LINES.length
                ];
              chatterState.idx++;
              chatterState.text = `${p.name} & ${other.name} : ${line}`;
              chatterState.timer = 4.4;
            }
            break;
          }
        }
      }
      if (Math.random() < 0.015) {
        p.yaw += (Math.random() - 0.5) * 1.4;
      }
    }

    const spd = p.fleeTimer > 0 ? 6.2 : p.speed;
    const nx = THREE.MathUtils.clamp(p.x + Math.sin(p.yaw) * spd * dt, -145, 145);
    const nz = THREE.MathUtils.clamp(p.z + Math.cos(p.yaw) * spd * dt, -130, 115);

    if (isInSeineWater(nx, nz)) {
      p.yaw += Math.PI;
    } else {
      p.x = nx;
      p.z = nz;
    }
    const py = Math.max(0, groundHeightAt(p.x, p.z));
    p.root.position.set(p.x, py, p.z);
    p.root.rotation.y = p.yaw;
    p.walkPhase += dt * spd * 3.0;
    const swing = Math.sin(p.walkPhase) * 0.55;
    p.leftLeg.rotation.x = swing;
    p.rightLeg.rotation.x = -swing;
    p.leftArm.rotation.x = p.fleeTimer > 0 ? -1.4 : -swing * 0.72;
    p.rightArm.rotation.x = p.fleeTimer > 0 ? -1.4 : swing * 0.72;
  }
}
