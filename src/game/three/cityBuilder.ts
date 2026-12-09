import * as THREE from 'three';
import {
  GARAGE_SPOTS,
  MEDALLIONS,
  METRO_STATIONS,
  MISSIONS,
  ROADBLOCK_SPOTS,
  ROADWORK_ZONES,
  SPEED_RADARS,
  STUNT_RAMPS,
  TERRACE_SPOTS,
  VELIB_STATIONS,
} from '../data/monuments';
import { BoxCollider } from './collisionSystem';
import { ParisMaterials } from './materials';
import {
  BRIDGES,
  groundHeightAt,
  isInSeineWater,
  isOnIleDeLaCite,
  seineCenterZ,
} from './terrain';

export interface CityBuildResult {
  group: THREE.Group;
  medallionMeshes: Map<string, THREE.Group>;
  bateaux: { mesh: THREE.Group; speed: number; baseX: number; dir: 1 | -1 }[];
  discoveryRings: Map<string, THREE.Mesh>;
  buildingColliders: BoxCollider[];
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function distPointToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 0.0001) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

export function buildParisCity(mats: ParisMaterials): CityBuildResult {
  const group = new THREE.Group();
  group.name = 'paris-city';

  // 1. Extended Terrain Floor carved along the winding Seine channel (Rive Droite & Rive Gauche)
  const xMin = -260;
  const xMax = 260;
  const xStep = 4;
  const xCols = Math.round((xMax - xMin) / xStep);

  const buildCarvedGroundStrip = (isNorth: boolean): THREE.BufferGeometry => {
    const vertsPerCol = 2;
    const positions = new Float32Array((xCols + 1) * vertsPerCol * 3);
    const uvs = new Float32Array((xCols + 1) * vertsPerCol * 2);
    const indices: number[] = [];

    for (let ix = 0; ix <= xCols; ix++) {
      const x = xMin + ix * xStep;
      const cz = seineCenterZ(x);
      const islandWiden =
        x > 48 && x < 124 ? Math.sin(((x - 48) / 76) * Math.PI) * 11.5 : 0;
      const hw = 11.5 + islandWiden;
      const z0 = isNorth ? -260 : cz + hw;
      const z1 = isNorth ? cz - hw : 260;

      const baseV = ix * 2;
      positions[baseV * 3] = x;
      positions[baseV * 3 + 1] = 0;
      positions[baseV * 3 + 2] = z0;

      positions[(baseV + 1) * 3] = x;
      positions[(baseV + 1) * 3 + 1] = 0;
      positions[(baseV + 1) * 3 + 2] = z1;

      const u = (x + 260) / 520;
      uvs[baseV * 2] = u;
      uvs[baseV * 2 + 1] = (260 - z0) / 520;
      uvs[(baseV + 1) * 2] = u;
      uvs[(baseV + 1) * 2 + 1] = (260 - z1) / 520;

      if (ix < xCols) {
        const v00 = baseV;
        const v01 = baseV + 1;
        const v10 = baseV + 2;
        const v11 = baseV + 3;
        indices.push(v00, v01, v10, v10, v01, v11);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const northGround = new THREE.Mesh(buildCarvedGroundStrip(true), mats.cobble);
  northGround.receiveShadow = true;
  const southGround = new THREE.Mesh(buildCarvedGroundStrip(false), mats.cobble);
  southGround.receiveShadow = true;
  group.add(northGround, southGround);

  // Champ de Mars green park strip (Eiffel area)
  const champDeMars = new THREE.Mesh(new THREE.BoxGeometry(36, 0.08, 72), mats.lawn);
  champDeMars.position.set(-88, 0.04, 78);
  champDeMars.receiveShadow = true;
  group.add(champDeMars);

  // Jardin des Tuileries between Concorde and Louvre
  const tuileries = new THREE.Mesh(new THREE.BoxGeometry(32, 0.08, 28), mats.lawn);
  tuileries.position.set(2, 0.04, -30);
  tuileries.receiveShadow = true;
  group.add(tuileries);

  // Butte Montmartre elevated plateau & Grand Staircase
  const butteGroup = new THREE.Group();
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(50, 8.5, 52), mats.lawn);
  plateau.position.set(56, 4.25, -109);
  plateau.receiveShadow = true;
  plateau.castShadow = true;
  butteGroup.add(plateau);

  // Stone retaining walls + Grand Staircase steps
  const stepsCount = 24;
  const stepGeo = new THREE.BoxGeometry(20, 0.4, 1.05);
  for (let i = 0; i < stepsCount; i++) {
    const t = i / (stepsCount - 1);
    const step = new THREE.Mesh(stepGeo, mats.whiteTravertine);
    step.position.set(56, 0.2 + t * 8.15, -62.5 - t * 21.5);
    step.receiveShadow = true;
    step.castShadow = true;
    butteGroup.add(step);
  }
  group.add(butteGroup);

  // 2. The Winding Seine Riverbed & Animated Water Channel (open below y = 0)
  const riverBedGeo = new THREE.PlaneGeometry(520, 96, 1, 1);
  riverBedGeo.rotateX(-Math.PI / 2);
  const riverBed = new THREE.Mesh(riverBedGeo, mats.riverBed);
  riverBed.position.set(0, -2.35, 12);
  riverBed.receiveShadow = true;
  group.add(riverBed);

  const riverGeo = new THREE.PlaneGeometry(520, 96, 140, 20);
  riverGeo.rotateX(-Math.PI / 2);
  const river = new THREE.Mesh(riverGeo, mats.seineWater);
  river.position.set(0, -1.65, 12);
  river.receiveShadow = true;
  group.add(river);

  // Vertical Stone Quay Walls sealing the embankment from ground (y=0.02) down to riverbed (y=-2.25)
  const buildQuayWall = (isNorth: boolean): THREE.BufferGeometry => {
    const positions = new Float32Array((xCols + 1) * 2 * 3);
    const uvs = new Float32Array((xCols + 1) * 2 * 2);
    const indices: number[] = [];

    for (let ix = 0; ix <= xCols; ix++) {
      const x = xMin + ix * xStep;
      const cz = seineCenterZ(x);
      const islandWiden =
        x > 48 && x < 124 ? Math.sin(((x - 48) / 76) * Math.PI) * 11.5 : 0;
      const hw = 11.5 + islandWiden;
      const bankZ = isNorth ? cz - hw : cz + hw;

      const baseV = ix * 2;
      positions[baseV * 3] = x;
      positions[baseV * 3 + 1] = 0.02;
      positions[baseV * 3 + 2] = bankZ;

      positions[(baseV + 1) * 3] = x;
      positions[(baseV + 1) * 3 + 1] = -2.25;
      positions[(baseV + 1) * 3 + 2] = bankZ;

      const u = (x + 260) / 10;
      uvs[baseV * 2] = u;
      uvs[baseV * 2 + 1] = 1;
      uvs[(baseV + 1) * 2] = u;
      uvs[(baseV + 1) * 2 + 1] = 0;

      if (ix < xCols) {
        const top0 = baseV;
        const bot0 = baseV + 1;
        const top1 = baseV + 2;
        const bot1 = baseV + 3;
        if (isNorth) {
          indices.push(top0, bot0, top1, top1, bot0, bot1);
        } else {
          indices.push(top0, top1, bot0, top1, bot1, bot0);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const northQuayWall = new THREE.Mesh(buildQuayWall(true), mats.limestone);
  northQuayWall.receiveShadow = true;
  const southQuayWall = new THREE.Mesh(buildQuayWall(false), mats.limestone);
  southQuayWall.receiveShadow = true;
  group.add(northQuayWall, southQuayWall);

  // Stone Embankments (Quais de Seine coping ledges) along North and South riverbanks
  const quayPointsNorth: THREE.Vector3[] = [];
  const quayPointsSouth: THREE.Vector3[] = [];
  for (let x = -220; x <= 220; x += 10) {
    const cz = seineCenterZ(x);
    const islandWiden =
      x > 48 && x < 124 ? Math.sin(((x - 48) / 76) * Math.PI) * 11.5 : 0;
    const hw = 11.5 + islandWiden;
    quayPointsNorth.push(new THREE.Vector3(x, -0.3, cz - hw));
    quayPointsSouth.push(new THREE.Vector3(x, -0.3, cz + hw));
  }
  const northQuayGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(quayPointsNorth),
    70,
    1.1,
    4,
    false
  );
  const southQuayGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(quayPointsSouth),
    70,
    1.1,
    4,
    false
  );
  const nQuay = new THREE.Mesh(northQuayGeo, mats.limestone);
  const sQuay = new THREE.Mesh(southQuayGeo, mats.limestone);
  nQuay.receiveShadow = true;
  sQuay.receiveShadow = true;
  group.add(nQuay, sQuay);

  // Île de la Cité stone island platform
  const ileGeo = new THREE.CylinderGeometry(1, 1, 2.2, 32);
  ileGeo.scale(30, 1, 14);
  const ile = new THREE.Mesh(ileGeo, mats.cobble);
  ile.position.set(86, -0.9, 12);
  ile.receiveShadow = true;
  group.add(ile);

  const ileWallGeo = new THREE.CylinderGeometry(1.01, 1.03, 1.9, 32, 1, true);
  ileWallGeo.scale(30, 1, 14);
  const ileWall = new THREE.Mesh(ileWallGeo, mats.limestone);
  ileWall.position.set(86, -0.95, 12);
  group.add(ileWall);

  // 3. Parisian Bridges across the Seine (with stone piers standing in the water)
  for (const b of BRIDGES) {
    const bridgeGroup = new THREE.Group();
    const span = b.zEnd - b.zStart;
    const segments = 12;
    const segLen = span / segments;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const tMid = (t0 + t1) * 0.5;
      const y = 0.25 + Math.sin(tMid * Math.PI) * b.archHeight;
      const dy = (Math.sin(t1 * Math.PI) - Math.sin(t0 * Math.PI)) * b.archHeight;
      const slopeAngle = Math.atan2(dy, segLen);

      const deckSeg = new THREE.Mesh(
        new THREE.BoxGeometry(b.width, 0.55, segLen + 0.2),
        mats.limestone
      );
      deckSeg.position.set(b.x, y - 0.27, b.zStart + tMid * span);
      deckSeg.rotation.x = -slopeAngle;
      deckSeg.receiveShadow = true;
      deckSeg.castShadow = true;
      bridgeGroup.add(deckSeg);

      // Parapet railings
      [-b.width * 0.46, b.width * 0.46].forEach((rx) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.75, segLen + 0.1),
          b.ornate ? mats.steelFrame : mats.limestone
        );
        rail.position.set(b.x + rx, y + 0.38, b.zStart + tMid * span);
        rail.rotation.x = -slopeAngle;
        bridgeGroup.add(rail);
      });
    }

    // Twin stone piers anchored into the riverbed while keeping central boat span wide open
    for (const pierT of [0.22, 0.78]) {
      const pz = b.zStart + pierT * span;
      const deckY = 0.25 + Math.sin(pierT * Math.PI) * b.archHeight;
      const pierBottomY = -2.35;
      const pierTopY = deckY - 0.22;
      const pierH = pierTopY - pierBottomY;
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(b.width * 0.88, pierH, 1.65),
        mats.limestone
      );
      pier.position.set(b.x, pierBottomY + pierH * 0.5, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bridgeGroup.add(pier);

      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(b.width * 0.96, 0.65, 2.3),
        mats.limestone
      );
      collar.position.set(b.x, -1.62, pz);
      collar.receiveShadow = true;
      bridgeGroup.add(collar);
    }

    // Pont Alexandre III iconic 4 gilded pylon columns
    if (b.ornate) {
      const pylonOffsets: [number, number][] = [
        [b.x - b.width * 0.52, b.zStart + 1.2],
        [b.x + b.width * 0.52, b.zStart + 1.2],
        [b.x - b.width * 0.52, b.zEnd - 1.2],
        [b.x + b.width * 0.52, b.zEnd - 1.2],
      ];
      for (const [px, pz] of pylonOffsets) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, 7.2, 1.5), mats.whiteTravertine);
        col.position.set(px, 3.6, pz);
        col.castShadow = true;
        bridgeGroup.add(col);
        const pegasus = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), mats.brushedGold);
        pegasus.position.set(px, 7.8, pz);
        bridgeGroup.add(pegasus);
      }
    }
    group.add(bridgeGroup);
  }

  // 4. Champs-Élysées & Main Boulevards + Granite Sidewalks (Trottoirs haussmanniens)
  const champsAngle = Math.atan2(-69, 44);
  const champsRoad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.05, 86), mats.asphalt);
  champsRoad.position.set(-60, 0.03, -46);
  champsRoad.rotation.y = champsAngle; // Connecting Arc to Concorde
  champsRoad.receiveShadow = true;
  group.add(champsRoad);

  const rivoliRoad = new THREE.Mesh(new THREE.BoxGeometry(206, 0.05, 9), mats.asphalt);
  rivoliRoad.position.set(36, 0.03, -58);
  rivoliRoad.receiveShadow = true;
  group.add(rivoliRoad);

  // Raised Parisian granite sidewalk strips flanking Rue de Rivoli (up to République edge)
  [-52.2, -63.8].forEach((sz) => {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(162, 0.09, 2.4), mats.sidewalkStone);
    walk.position.set(16, 0.045, sz);
    walk.receiveShadow = true;
    group.add(walk);
  });

  // Crisp Parisian white road markings (dashed center lines & zebra crosswalks)
  const laneTransforms: { x: number; y: number; z: number; rotY: number; sx: number; sz: number }[] = [];
  // Rue de Rivoli dashed center line (x = -62 .. 92 at z = -58)
  for (let rx = -60; rx <= 90; rx += 7.5) {
    laneTransforms.push({ x: rx, y: 0.062, z: -58, rotY: 0, sx: 3.4, sz: 0.22 });
  }
  // Champs-Élysées dashed center line
  for (let i = 0; i < 11; i++) {
    const t = (i + 0.5) / 11;
    const cx = THREE.MathUtils.lerp(-83, -37, t);
    const cz = THREE.MathUtils.lerp(-61, -31, t);
    laneTransforms.push({ x: cx, y: 0.062, z: cz, rotY: champsAngle, sx: 0.24, sz: 3.4 });
  }
  // Zebra crosswalks (passages piétons) along Rue de Rivoli & République approach
  [-62, -16, 16, 44, 92].forEach((crossX) => {
    for (let s = -3.2; s <= 3.2; s += 1.05) {
      laneTransforms.push({ x: crossX, y: 0.064, z: -58 + s, rotY: 0, sx: 2.2, sz: 0.48 });
    }
  });
  const laneGeo = new THREE.BoxGeometry(1, 0.015, 1);
  const laneMeshes = new THREE.InstancedMesh(laneGeo, mats.roadMarking, laneTransforms.length);
  laneMeshes.receiveShadow = true;
  laneTransforms.forEach((lt, idx) => {
    _dummy.position.set(lt.x, lt.y, lt.z);
    _dummy.rotation.set(0, lt.rotY, 0);
    _dummy.scale.set(lt.sx, 1, lt.sz);
    _dummy.updateMatrix();
    laneMeshes.setMatrixAt(idx, _dummy.matrix);
  });
  laneMeshes.instanceMatrix.needsUpdate = true;
  laneMeshes.computeBoundingSphere();
  group.add(laneMeshes);

  // 5. Instanced Haussmannian City Blocks (Stone facades, 3D cornices, iron balconies, Mansard zinc roofs, dormers & chimneys)
  const buildingSpots: { x: number; z: number; w: number; h: number; d: number; rotY: number }[] = [];
  const buildingColliders: BoxCollider[] = [];
  const keepClear: { x: number; z: number; r: number }[] = [
    { x: -88, z: 56, r: 44 },  // Eiffel + Champ de Mars
    { x: -88, z: 95, r: 28 },
    { x: -95, z: -68, r: 36 }, // Arc de Triomphe
    { x: -26, z: -24, r: 34 }, // Concorde
    { x: 36, z: -34, r: 42 },  // Louvre
    { x: 2, z: -30, r: 24 },   // Tuileries
    { x: 86, z: 12, r: 38 },   // Notre-Dame / Ile de la Cite
    { x: 56, z: -108, r: 38 }, // Montmartre
    { x: 56, z: -72, r: 18 },  // Montmartre stairs
    { x: 118, z: -58, r: 34 }, // Place de la République esplanade
    // Road corridors & bridges
    { x: -60, z: -46, r: 18 },
    { x: -40, z: 4, r: 18 },
    { x: -88, z: 6, r: 18 },
    { x: 16, z: 14, r: 18 },
    { x: 62, z: 12, r: 18 },
    // Enterable storefront footprints
    { x: -66, z: 62, r: 16 },
    { x: -4, z: -68, r: 18 },
    { x: 34, z: -73, r: 18 },
  ];

  for (const g of GARAGE_SPOTS) keepClear.push({ x: g.position[0], z: g.position[2], r: 14 });
  for (const r of STUNT_RAMPS) keepClear.push({ x: r.position[0], z: r.position[2], r: 15 });
  for (const m of METRO_STATIONS) keepClear.push({ x: m.position[0], z: m.position[2], r: 13 });
  for (const v of VELIB_STATIONS) keepClear.push({ x: v.position[0], z: v.position[2], r: 12 });
  for (const t of TERRACE_SPOTS) keepClear.push({ x: t.position[0], z: t.position[2], r: 13 });
  for (const sr of SPEED_RADARS) keepClear.push({ x: sr.position[0], z: sr.position[2], r: 11 });
  for (const rw of ROADWORK_ZONES) keepClear.push({ x: rw.position[0], z: rw.position[2], r: 12 });
  for (const rb of ROADBLOCK_SPOTS) keepClear.push({ x: rb.position[0], z: rb.position[2], r: 14 });
  for (const mis of MISSIONS) {
    keepClear.push({ x: mis.startPos[0], z: mis.startPos[2], r: 14 });
    for (const step of mis.steps) {
      keepClear.push({ x: step.target[0], z: step.target[2], r: 14 });
    }
  }

  // Deterministic grid of Parisian Haussmann blocks
  for (let gx = -165; gx <= 165; gx += 22) {
    for (let gz = -155; gz <= 135; gz += 22) {
      const jitterX = Math.sin(gx * 0.7 + gz * 0.3) * 2.2;
      const jitterZ = Math.cos(gx * 0.4 - gz * 0.8) * 2.2;
      const bx = gx + jitterX;
      const bz = gz + jitterZ;

      if (isInSeineWater(bx, bz) || isOnIleDeLaCite(bx, bz)) continue;
      if (Math.abs(bz - seineCenterZ(bx)) < 21) continue;
      if (Math.abs(bz + 58) < 13 && bx > -72 && bx < 142) continue; // Rue de Rivoli -> République boulevard
      if (distPointToSegmentSq(bx, bz, -95, -68, -26, -24) < 18 * 18) continue; // Champs-Élysées axis
      if (Math.abs(bx + 88) < 17 && bz > -8 && bz < 116) continue; // Eiffel -> Pont d'Iéna axis

      let blocked = false;
      for (const k of keepClear) {
        const dx = bx - k.x;
        const dz = bz - k.z;
        if (dx * dx + dz * dz < k.r * k.r) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const h = 11.8 + ((Math.abs(gx * 7 + gz * 13) % 4) * 1.45);
      const w = 11.6 + (Math.abs(gx + gz) % 3) * 1.2;
      const d = 11.6 + (Math.abs(gx - gz) % 3) * 1.2;
      buildingSpots.push({ x: bx, z: bz, w, h, d, rotY: 0 });
      buildingColliders.push({
        minX: bx - w * 0.5,
        maxX: bx + w * 0.5,
        minZ: bz - d * 0.5,
        maxZ: bz + d * 0.5,
      });
    }
  }

  const count = buildingSpots.length;
  const hausBodyGeo = new THREE.BoxGeometry(1, 1, 1);
  const hausCorniceGeo = new THREE.BoxGeometry(1, 1, 1);
  const hausBalconyGeo = new THREE.BoxGeometry(1, 1, 1);
  // Sloped 45° Mansard zinc roof frustum + flat slate crown
  const hausRoofGeo = new THREE.CylinderGeometry(0.55, 0.72, 1, 4);
  hausRoofGeo.rotateY(Math.PI / 4);
  const hausCrownGeo = new THREE.BoxGeometry(1, 1, 1);
  const hausDormerGeo = new THREE.BoxGeometry(1, 1, 1);
  const hausChimneyGeo = new THREE.BoxGeometry(1, 1, 1);

  const hausBodies = new THREE.InstancedMesh(hausBodyGeo, mats.haussmannFacade, count);
  const hausLowerCornices = new THREE.InstancedMesh(hausCorniceGeo, mats.limestone, count);
  const hausUpperCornices = new THREE.InstancedMesh(hausCorniceGeo, mats.limestone, count);
  const hausBalconies = new THREE.InstancedMesh(hausBalconyGeo, mats.wroughtIron, count);
  const hausRoofs = new THREE.InstancedMesh(hausRoofGeo, mats.zincRoof, count);
  const hausCrowns = new THREE.InstancedMesh(hausCrownGeo, mats.slateRoof, count);
  const hausDormers = new THREE.InstancedMesh(hausDormerGeo, mats.limestone, count * 2);
  const hausChimneys = new THREE.InstancedMesh(hausChimneyGeo, mats.terracottaChimney, count * 2);

  hausBodies.castShadow = true;
  hausBodies.receiveShadow = true;
  hausRoofs.castShadow = true;
  hausUpperCornices.castShadow = true;

  buildingSpots.forEach((b, idx) => {
    const gy = groundHeightAt(b.x, b.z);

    // Main Lutetian stone elevation
    _dummy.position.set(b.x, gy + b.h * 0.5, b.z);
    _dummy.rotation.set(0, b.rotY, 0);
    _dummy.scale.set(b.w, b.h, b.d);
    _dummy.updateMatrix();
    hausBodies.setMatrixAt(idx, _dummy.matrix);

    const tint = 0.94 + (idx % 5) * 0.022;
    _color.setRGB(tint, tint * 0.985, tint * 0.955);
    hausBodies.setColorAt(idx, _color);

    // 2nd-floor projecting stone balcony cornice (piano nobile)
    _dummy.position.set(b.x, gy + b.h * 0.42, b.z);
    _dummy.scale.set(b.w + 0.65, 0.32, b.d + 0.65);
    _dummy.updateMatrix();
    hausLowerCornices.setMatrixAt(idx, _dummy.matrix);

    // 5th-floor continuous Haussmann cornice (corniche filante)
    _dummy.position.set(b.x, gy + b.h - 0.15, b.z);
    _dummy.scale.set(b.w + 0.85, 0.42, b.d + 0.85);
    _dummy.updateMatrix();
    hausUpperCornices.setMatrixAt(idx, _dummy.matrix);

    // Wrought-iron balcony band at 2nd floor
    _dummy.position.set(b.x, gy + b.h * 0.42 + 0.48, b.z);
    _dummy.scale.set(b.w + 0.58, 0.45, b.d + 0.58);
    _dummy.updateMatrix();
    hausBalconies.setMatrixAt(idx, _dummy.matrix);

    // Sloped zinc Mansard roof + flat slate upper terrace
    const roofH = 2.85;
    _dummy.position.set(b.x, gy + b.h + roofH * 0.5, b.z);
    _dummy.scale.set(b.w * 0.99, roofH, b.d * 0.99);
    _dummy.updateMatrix();
    hausRoofs.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(b.x, gy + b.h + roofH + 0.12, b.z);
    _dummy.scale.set(b.w * 0.72, 0.25, b.d * 0.72);
    _dummy.updateMatrix();
    hausCrowns.setMatrixAt(idx, _dummy.matrix);

    // Two limestone Mansard dormer windows (lucarnes) on North/South faces
    [-b.d * 0.43, b.d * 0.43].forEach((dz, di) => {
      _dummy.position.set(b.x + (di === 0 ? -b.w * 0.18 : b.w * 0.18), gy + b.h + 1.05, b.z + dz);
      _dummy.scale.set(1.4, 1.35, 0.85);
      _dummy.updateMatrix();
      hausDormers.setMatrixAt(idx * 2 + di, _dummy.matrix);
    });

    // Two terracotta Parisian chimney clusters (cheminées parisiennes)
    [-0.24, 0.24].forEach((cxFrac, ci) => {
      _dummy.position.set(
        b.x + b.w * cxFrac,
        gy + b.h + roofH + 0.75,
        b.z + (ci === 0 ? -b.d * 0.2 : b.d * 0.2)
      );
      _dummy.scale.set(0.9, 1.25, 0.65);
      _dummy.updateMatrix();
      hausChimneys.setMatrixAt(idx * 2 + ci, _dummy.matrix);
    });
  });

  [
    hausBodies,
    hausLowerCornices,
    hausUpperCornices,
    hausBalconies,
    hausRoofs,
    hausCrowns,
    hausDormers,
    hausChimneys,
  ].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
  group.add(
    hausBodies,
    hausLowerCornices,
    hausUpperCornices,
    hausBalconies,
    hausRoofs,
    hausCrowns,
    hausDormers,
    hausChimneys
  );

  // Iconic Haussmann Corner Rotundas (Immeubles d'angle avec coupole en zinc) at key boulevard junctions
  const rotundaSpots: [number, number][] = [
    [-48, -68], // Angle Champs-Élysées Nord
    [-12, -46], // Angle Concorde / Rivoli
    [16, -68],  // Angle Louvre / Rivoli
    [-64, 44],  // Angle Champ-de-Mars / Quais
  ];
  for (const [rx, rz] of rotundaSpots) {
    const gy = Math.max(0, groundHeightAt(rx, rz));
    const rot = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 13.4, 16), mats.haussmannFacade);
    drum.position.y = 6.7;
    drum.castShadow = true;
    drum.receiveShadow = true;
    const cornLow = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.55, 0.34, 16), mats.limestone);
    cornLow.position.y = 5.6;
    const cornTop = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.42, 16), mats.limestone);
    cornTop.position.y = 13.3;
    const cupola = new THREE.Mesh(
      new THREE.SphereGeometry(4.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.zincRoof
    );
    cupola.position.y = 13.5;
    cupola.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 8), mats.brushedGold);
    finial.position.y = 18.2;
    rot.add(drum, cornLow, cornTop, cupola, finial);
    rot.position.set(rx, gy, rz);
    group.add(rot);

    buildingColliders.push({
      minX: rx - 4.4,
      maxX: rx + 4.4,
      minZ: rz - 4.4,
      maxZ: rz + 4.4,
    });
  }

  // Parisian Colonnes Morris (iconic emerald green theater poster columns)
  const morrisCoords: [number, number][] = [
    [-70, -52],
    [-12, -52],
    [12, -52],
    [-68, 46],
    [52, -62],
  ];
  const morrisBodyGeo = new THREE.CylinderGeometry(0.62, 0.68, 2.7, 12);
  const morrisDomeGeo = new THREE.ConeGeometry(0.86, 1.05, 12);
  const morrisMat = new THREE.MeshStandardMaterial({ color: 0x165b44, roughness: 0.42, metalness: 0.35 });
  const morrisBodies = new THREE.InstancedMesh(morrisBodyGeo, morrisMat, morrisCoords.length);
  const morrisDomes = new THREE.InstancedMesh(morrisDomeGeo, mats.brushedGold, morrisCoords.length);
  morrisCoords.forEach(([mx, mz], i) => {
    const gy = Math.max(0, groundHeightAt(mx, mz));
    _dummy.position.set(mx, gy + 1.35, mz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    morrisBodies.setMatrixAt(i, _dummy.matrix);
    _dummy.position.set(mx, gy + 3.15, mz);
    _dummy.updateMatrix();
    morrisDomes.setMatrixAt(i, _dummy.matrix);
  });
  morrisBodies.instanceMatrix.needsUpdate = true;
  morrisDomes.instanceMatrix.needsUpdate = true;
  morrisBodies.computeBoundingSphere();
  morrisDomes.computeBoundingSphere();
  group.add(morrisBodies, morrisDomes);

  // 6. Instanced Parisian Chestnut Trees (Champs-Élysées, Champ-de-Mars, Quais, Tuileries)
  const treeCoords: [number, number][] = [];
  // Champ de Mars avenues
  for (let z = 32; z <= 108; z += 11) {
    treeCoords.push([-109, z], [-67, z]);
  }
  // Champs-Élysées tree lines
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const cx = THREE.MathUtils.lerp(-80, -34, t);
    const cz = THREE.MathUtils.lerp(-58, -32, t);
    treeCoords.push([cx - 8, cz + 11], [cx + 8, cz - 11]);
  }
  // Tuileries grove
  for (let tx = -12; tx <= 14; tx += 9) {
    treeCoords.push([tx, -42], [tx, -18]);
  }
  // Quais de Seine trees
  for (let qx = -120; qx <= 120; qx += 18) {
    const rz = seineCenterZ(qx);
    if (!isInSeineWater(qx, rz - 15)) treeCoords.push([qx, rz - 15]);
    if (!isInSeineWater(qx, rz + 15)) treeCoords.push([qx, rz + 15]);
  }
  // Place de la République perimeter plane trees
  treeCoords.push(
    [98, -76],
    [138, -76],
    [98, -40],
    [138, -40],
    [118, -82],
    [118, -34]
  );

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 2.8, 8);
  const crownGeo = new THREE.IcosahedronGeometry(1.95, 1);
  const upperCrownGeo = new THREE.IcosahedronGeometry(1.45, 1);
  const trunks = new THREE.InstancedMesh(trunkGeo, mats.bark, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, mats.foliage, treeCoords.length);
  const upperCrowns = new THREE.InstancedMesh(upperCrownGeo, mats.foliage, treeCoords.length);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  upperCrowns.castShadow = true;
  upperCrowns.receiveShadow = true;

  treeCoords.forEach(([tx, tz], i) => {
    const gy = Math.max(0, groundHeightAt(tx, tz));
    const s = 0.85 + ((i * 7) % 5) * 0.08;
    _dummy.position.set(tx, gy + 1.4 * s, tz);
    _dummy.rotation.set(0, i * 0.9, 0);
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    trunks.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(tx, gy + 3.45 * s, tz);
    _dummy.rotation.set(0.1 * (i % 3), i * 1.1, 0);
    _dummy.scale.set(s * 1.15, s * 1.05, s * 1.15);
    _dummy.updateMatrix();
    crowns.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(tx + Math.sin(i) * 0.45 * s, gy + 4.45 * s, tz + Math.cos(i) * 0.45 * s);
    _dummy.rotation.set(0, i * 1.7, 0.08);
    _dummy.scale.set(s * 1.05, s * 1.1, s * 1.05);
    _dummy.updateMatrix();
    upperCrowns.setMatrixAt(i, _dummy.matrix);

    const gShift = 0.86 + ((i * 3) % 4) * 0.07;
    _color.setRGB(gShift * 0.9, gShift, gShift * 0.84);
    crowns.setColorAt(i, _color);
    _color.setRGB(gShift * 0.96, gShift * 1.06, gShift * 0.88);
    upperCrowns.setColorAt(i, _color);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  upperCrowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  if (upperCrowns.instanceColor) upperCrowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  upperCrowns.computeBoundingSphere();
  group.add(trunks, crowns, upperCrowns);

  // 7. Instanced Ornate Belle Époque Streetlamps (Réverbères)
  const lampCoords: [number, number][] = [];
  for (let lx = -110; lx <= 105; lx += 16) {
    const rz = seineCenterZ(lx);
    lampCoords.push([lx, rz - 13.5], [lx, rz + 13.5]);
  }
  for (let lz = 36; lz <= 102; lz += 16) {
    lampCoords.push([-104, lz], [-72, lz]);
  }
  const lampBaseGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.72, 10);
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.14, 3.8, 8);
  const lampCapGeo = new THREE.ConeGeometry(0.38, 0.28, 10);
  const bulbGeo = new THREE.SphereGeometry(0.3, 12, 10);
  const lampBases = new THREE.InstancedMesh(lampBaseGeo, mats.wroughtIron, lampCoords.length);
  const poles = new THREE.InstancedMesh(poleGeo, mats.wroughtIron, lampCoords.length);
  const lampCaps = new THREE.InstancedMesh(lampCapGeo, mats.wroughtIron, lampCoords.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, mats.lampGlow, lampCoords.length);

  lampCoords.forEach(([lx, lz], i) => {
    const gy = Math.max(0, groundHeightAt(lx, lz));
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);

    _dummy.position.set(lx, gy + 0.36, lz);
    _dummy.updateMatrix();
    lampBases.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(lx, gy + 2.35, lz);
    _dummy.updateMatrix();
    poles.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(lx, gy + 4.35, lz);
    _dummy.updateMatrix();
    bulbs.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(lx, gy + 4.68, lz);
    _dummy.updateMatrix();
    lampCaps.setMatrixAt(i, _dummy.matrix);
  });
  [lampBases, poles, lampCaps, bulbs].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  });
  group.add(lampBases, poles, lampCaps, bulbs);

  // 8. Bateaux-Mouches gliding along the Seine
  const bateaux: CityBuildResult['bateaux'] = [];
  const boatConfigs: { baseX: number; speed: number; dir: 1 | -1; zOff: number }[] = [
    { baseX: -70, speed: 4.5, dir: 1, zOff: -3.5 },
    { baseX: 20, speed: 3.8, dir: -1, zOff: 3.5 },
  ];
  for (const cfg of boatConfigs) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.9, 2.6), mats.whiteTravertine);
    hull.position.y = 0.2;
    boat.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.0, 2.1), mats.louvreGlass);
    cabin.position.y = 1.0;
    boat.add(cabin);
    const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mats.lampGlow);
    bowLight.position.set(cfg.dir * 4.3, 0.7, 0);
    boat.add(bowLight);
    boat.position.set(cfg.baseX, -1.45, seineCenterZ(cfg.baseX) + cfg.zOff);
    group.add(boat);
    bateaux.push({ mesh: boat, speed: cfg.speed, baseX: cfg.baseX, dir: cfg.dir });
  }

  // 9. Collectible Golden Heritage Medallions (18 Médaillons d'Or)
  const medallionMeshes = new Map<string, THREE.Group>();
  const coinGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.16, 20);
  coinGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.95, 0.07, 8, 24);
  for (const med of MEDALLIONS) {
    const mGroup = new THREE.Group();
    const coin = new THREE.Mesh(coinGeo, mats.medallionGold);
    const halo = new THREE.Mesh(ringGeo, mats.brushedGold);
    mGroup.add(coin, halo);
    mGroup.position.set(med.position[0], med.position[1], med.position[2]);
    group.add(mGroup);
    medallionMeshes.set(med.id, mGroup);
  }

  // 10. Monument Discovery Ground Rings
  const discoveryRings = new Map<string, THREE.Mesh>();
  const ringMatBase = new THREE.MeshBasicMaterial({
    color: 0xe7b85a,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const monumentRingPositions: [string, number, number, number, number][] = [
    ['eiffel', -88, 0.08, 56, 15],
    ['arc', -95, 0.38, -68, 17],
    ['concorde', -26, 0.22, -24, 15],
    ['louvre', 36, 0.28, -34, 16],
    ['notredame', 86, 0.26, 12, 18],
    ['sacrecoeur', 56, 8.58, -108, 17],
    ['republique', 118, 0.24, -58, 19],
  ];
  for (const [id, rx, ry, rz, rad] of monumentRingPositions) {
    const rMesh = new THREE.Mesh(
      new THREE.RingGeometry(rad - 0.45, rad, 48),
      ringMatBase.clone()
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(rx, ry, rz);
    group.add(rMesh);
    discoveryRings.set(id, rMesh);
  }

  return { group, medallionMeshes, bateaux, discoveryRings, buildingColliders };
}
