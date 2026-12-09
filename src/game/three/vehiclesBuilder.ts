import * as THREE from 'three';
import {
  GARAGE_SPOTS,
  METRO_STATIONS,
  ROADWORK_ZONES,
  SPEED_RADARS,
  STREET_SIGNS,
  STUNT_RAMPS,
  TERRACE_SPOTS,
  VELIB_STATIONS,
} from '../data/monuments';
import { VehicleKind } from '../types';
import { markShared } from './disposeUtils';

export interface VehicleHandlingProfile {
  brakeDecel: number;
  coastDamping: number;
  driftGrip: number;
  maxSlipRad: number;
  rollFactor: number;
  pitchFactor: number;
  highSpeedSteerScale: number;
  collisionRadius: number;
}

export interface VehicleStats {
  label: string;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  colorHex: number;
  handling: VehicleHandlingProfile;
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleStats> = {
  sport: {
    label: 'Coupé Élégance GT',
    maxSpeed: 45,
    accel: 38,
    turnRate: 2.55,
    colorHex: 0xb82428,
    handling: {
      brakeDecel: 48,
      coastDamping: 1.4,
      driftGrip: 4.5,
      maxSlipRad: 0.56,
      rollFactor: 0.045,
      pitchFactor: 0.032,
      highSpeedSteerScale: 0.72,
      collisionRadius: 1.55,
    },
  },
  taxi: {
    label: 'Taxi Parisien G7',
    maxSpeed: 32,
    accel: 25,
    turnRate: 2.4,
    colorHex: 0x20252d,
    handling: {
      brakeDecel: 34,
      coastDamping: 1.8,
      driftGrip: 7.2,
      maxSlipRad: 0.34,
      rollFactor: 0.095,
      pitchFactor: 0.045,
      highSpeedSteerScale: 0.82,
      collisionRadius: 1.5,
    },
  },
  vintage2cv: {
    label: 'Deuche Rétro 1968',
    maxSpeed: 25,
    accel: 18,
    turnRate: 2.75,
    colorHex: 0x5c859e,
    handling: {
      brakeDecel: 26,
      coastDamping: 1.35,
      driftGrip: 6.4,
      maxSlipRad: 0.38,
      rollFactor: 0.22,
      pitchFactor: 0.085,
      highSpeedSteerScale: 0.92,
      collisionRadius: 1.32,
    },
  },
  sedan: {
    label: 'Berline Haussmann',
    maxSpeed: 30,
    accel: 22,
    turnRate: 2.25,
    colorHex: 0x3b4856,
    handling: {
      brakeDecel: 32,
      coastDamping: 1.7,
      driftGrip: 7.4,
      maxSlipRad: 0.3,
      rollFactor: 0.09,
      pitchFactor: 0.042,
      highSpeedSteerScale: 0.82,
      collisionRadius: 1.5,
    },
  },
  police: {
    label: 'Police Nationale',
    maxSpeed: 37,
    accel: 31,
    turnRate: 2.55,
    colorHex: 0xf4f5f7,
    handling: {
      brakeDecel: 38,
      coastDamping: 1.65,
      driftGrip: 7.8,
      maxSlipRad: 0.34,
      rollFactor: 0.08,
      pitchFactor: 0.04,
      highSpeedSteerScale: 0.8,
      collisionRadius: 1.5,
    },
  },
  scooter: {
    label: 'Scooter Paname 300',
    maxSpeed: 35,
    accel: 36,
    turnRate: 3.65,
    colorHex: 0x15803d,
    handling: {
      brakeDecel: 42,
      coastDamping: 2.3,
      driftGrip: 13.5,
      maxSlipRad: 0.14,
      rollFactor: 0.42,
      pitchFactor: 0.055,
      highSpeedSteerScale: 0.86,
      collisionRadius: 0.82,
    },
  },
  boat: {
    label: 'Hors-Bord de la Seine',
    maxSpeed: 38,
    accel: 26,
    turnRate: 2.1,
    colorHex: 0x7c3f1c,
    handling: {
      brakeDecel: 22,
      coastDamping: 1.2,
      driftGrip: 3.8,
      maxSlipRad: 0.42,
      rollFactor: 0.18,
      pitchFactor: 0.09,
      highSpeedSteerScale: 0.85,
      collisionRadius: 1.8,
    },
  },
  bike: {
    label: 'Vélib’ Métropole',
    maxSpeed: 23,
    accel: 28,
    turnRate: 3.8,
    colorHex: 0x0f9d6e,
    handling: {
      brakeDecel: 34,
      coastDamping: 2.6,
      driftGrip: 15,
      maxSlipRad: 0.08,
      rollFactor: 0.34,
      pitchFactor: 0.03,
      highSpeedSteerScale: 0.94,
      collisionRadius: 0.65,
    },
  },
  undercover: {
    label: 'Berline Banalisée BAC',
    maxSpeed: 40,
    accel: 33,
    turnRate: 2.65,
    colorHex: 0x1a202b,
    handling: {
      brakeDecel: 42,
      coastDamping: 1.55,
      driftGrip: 6.2,
      maxSlipRad: 0.4,
      rollFactor: 0.065,
      pitchFactor: 0.038,
      highSpeedSteerScale: 0.78,
      collisionRadius: 1.5,
    },
  },
  van: {
    label: 'Fourgonnette Paname Express',
    maxSpeed: 28,
    accel: 20,
    turnRate: 2.0,
    colorHex: 0xf1f2ee,
    handling: {
      brakeDecel: 25,
      coastDamping: 1.45,
      driftGrip: 8.2,
      maxSlipRad: 0.24,
      rollFactor: 0.12,
      pitchFactor: 0.055,
      highSpeedSteerScale: 0.84,
      collisionRadius: 1.65,
    },
  },
  vtc: {
    label: 'Berline VTC Électrique',
    maxSpeed: 37,
    accel: 34,
    turnRate: 2.55,
    colorHex: 0x171a21,
    handling: {
      brakeDecel: 40,
      coastDamping: 2.0,
      driftGrip: 8.6,
      maxSlipRad: 0.28,
      rollFactor: 0.06,
      pitchFactor: 0.03,
      highSpeedSteerScale: 0.8,
      collisionRadius: 1.5,
    },
  },
};

export interface BuiltVehicle {
  id: string;
  kind: VehicleKind;
  name: string;
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Group[];
  sirenRed?: THREE.Mesh;
  sirenBlue?: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  speed: number;
  health: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  handling: VehicleHandlingProfile;
  isPolice: boolean;
  isUndercover: boolean;
  isScooter: boolean;
  isBoat: boolean;
  isBike: boolean;
  aiMode: 'parked' | 'cruise' | 'chase';
  aiLaneIndex: number;
  aiCruiseDir: 1 | -1;
  aiCruiseAxis: 'x' | 'z';
}

// --- Shared PBR Materials & Contoured Procedural Geometries ---

const TIRE_MAT = markShared(new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.9, metalness: 0.05 }));
const ALLOY_MAT = markShared(new THREE.MeshPhysicalMaterial({
  color: 0xcad2dc,
  roughness: 0.22,
  metalness: 0.88,
  clearcoat: 0.4,
}));
const DARK_ALLOY_MAT = markShared(new THREE.MeshPhysicalMaterial({
  color: 0x3b424d,
  roughness: 0.28,
  metalness: 0.84,
}));
const CHROME_MAT = markShared(new THREE.MeshPhysicalMaterial({
  color: 0xe8edf2,
  roughness: 0.12,
  metalness: 0.95,
}));
const TRIM_BLACK_MAT = markShared(new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.72, metalness: 0.1 }));
const GLASS_MAT = markShared(new THREE.MeshPhysicalMaterial({
  color: 0x13202d,
  roughness: 0.05,
  metalness: 0.14,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.65,
}));
const WINDSCREEN_CLEAR_MAT = markShared(new THREE.MeshPhysicalMaterial({
  color: 0x99bfd6,
  roughness: 0.05,
  metalness: 0.05,
  transparent: true,
  opacity: 0.42,
  clearcoat: 1.0,
  envMapIntensity: 1.5,
}));
const HEADLIGHT_MAT = markShared(new THREE.MeshStandardMaterial({
  color: 0xfff8e2,
  emissive: new THREE.Color(0xffeeb8),
  emissiveIntensity: 2.2,
  roughness: 0.1,
}));
const TAILLIGHT_MAT = markShared(new THREE.MeshStandardMaterial({
  color: 0xf23636,
  emissive: new THREE.Color(0xe62020),
  emissiveIntensity: 1.9,
  roughness: 0.15,
}));
const PLATE_MAT = markShared(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.45 }));
const PLATE_EU_MAT = markShared(new THREE.MeshStandardMaterial({ color: 0x15469c, roughness: 0.4 }));
const CALIPER_RED_MAT = markShared(new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.35, metalness: 0.3 }));

function createContactShadowMaterial(): THREE.MeshBasicMaterial {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
      grad.addColorStop(0, 'rgba(10, 12, 16, 0.56)');
      grad.addColorStop(0.55, 'rgba(10, 12, 16, 0.26)');
      grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(canvas);
      return markShared(
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
    }
  }
  return markShared(
    new THREE.MeshBasicMaterial({
      color: 0x0a0c10,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    })
  );
}
const CONTACT_SHADOW_MAT = createContactShadowMaterial();
const CONTACT_SHADOW_GEO = markShared(new THREE.PlaneGeometry(1, 1));
CONTACT_SHADOW_GEO.rotateX(-Math.PI / 2);

// Contoured Lathe Tire Geometry (sidewall bulge + tread)
function createTireLatheGeometry(radius: number, halfWidth: number): THREE.LatheGeometry {
  const rInner = radius * 0.6;
  const pts = [
    new THREE.Vector2(rInner, -halfWidth * 0.88),
    new THREE.Vector2(radius * 0.86, -halfWidth),
    new THREE.Vector2(radius, -halfWidth * 0.82),
    new THREE.Vector2(radius, halfWidth * 0.82),
    new THREE.Vector2(radius * 0.86, halfWidth),
    new THREE.Vector2(rInner, halfWidth * 0.88),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const CAR_TIRE_GEO = markShared(createTireLatheGeometry(0.37, 0.13));
const SCOOTER_TIRE_GEO = markShared(createTireLatheGeometry(0.27, 0.09));
const BIKE_TIRE_GEO = markShared(new THREE.TorusGeometry(0.33, 0.036, 10, 24));
BIKE_TIRE_GEO.rotateY(Math.PI / 2);
const BIKE_RIM_GEO = markShared(new THREE.TorusGeometry(0.295, 0.016, 6, 24));
BIKE_RIM_GEO.rotateY(Math.PI / 2);

const CAR_RIM_RING_GEO = markShared(new THREE.CylinderGeometry(0.23, 0.23, 0.2, 16, 1, true));
CAR_RIM_RING_GEO.rotateZ(Math.PI / 2);
const CAR_HUB_GEO = markShared(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 12));
CAR_HUB_GEO.rotateZ(Math.PI / 2);
const CAR_SPOKE_GEO = markShared(new THREE.BoxGeometry(0.035, 0.21, 0.04));
const CAR_DISC_GEO = markShared(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14));
CAR_DISC_GEO.rotateZ(Math.PI / 2);

function buildCarWheelAssembly(isSport: boolean, is2cv: boolean): THREE.Group {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(CAR_TIRE_GEO, TIRE_MAT);
  tire.castShadow = true;
  wheel.add(tire);

  const rimMat = isSport ? DARK_ALLOY_MAT : ALLOY_MAT;
  const barrel = new THREE.Mesh(CAR_RIM_RING_GEO, rimMat);
  const hub = new THREE.Mesh(CAR_HUB_GEO, is2cv ? CHROME_MAT : rimMat);
  const brakeDisc = new THREE.Mesh(CAR_DISC_GEO, CHROME_MAT);
  wheel.add(barrel, hub, brakeDisc);

  if (isSport) {
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.07), CALIPER_RED_MAT);
    caliper.position.set(0, 0.09, -0.11);
    wheel.add(caliper);
  }

  if (is2cv) {
    // Classic domed hubcap disc
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.24, 14), CHROME_MAT);
    cap.rotation.z = Math.PI / 2;
    wheel.add(cap);
  } else {
    // 5-spoke star alloy wheel
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(CAR_SPOKE_GEO, rimMat);
      spoke.position.set(0, Math.cos(a) * 0.11, Math.sin(a) * 0.11);
      spoke.rotation.x = a;
      wheel.add(spoke);
    }
  }
  return wheel;
}

function buildSpokedBikeWheel(): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(BIKE_TIRE_GEO, TIRE_MAT);
  tire.castShadow = true;
  const rim = new THREE.Mesh(BIKE_RIM_GEO, CHROME_MAT);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), CHROME_MAT);
  hub.rotation.z = Math.PI / 2;
  wg.add(tire, rim, hub);

  const spokeGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.58, 4);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(spokeGeo, CHROME_MAT);
    sp.rotation.x = (i * Math.PI) / 6;
    wg.add(sp);
  }
  return wg;
}

function buildScooterWheel(): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(SCOOTER_TIRE_GEO, TIRE_MAT);
  tire.castShadow = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 14), ALLOY_MAT);
  hub.rotation.z = Math.PI / 2;
  wg.add(tire, hub);
  return wg;
}

/**
 * Extrudes a 2D side silhouette (u = +Z forward, v = +Y up) centered across X width.
 */
function extrudeSideProfile(
  shape: THREE.Shape,
  width: number,
  bevelSize = 0.075,
  bevelThickness = 0.085
): THREE.ExtrudeGeometry {
  const innerDepth = Math.max(0.1, width - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createLicensePlate(zPos: number, yPos: number, facingFront: boolean): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.02), PLATE_MAT);
  const euro = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.024), PLATE_EU_MAT);
  euro.position.x = facingFront ? 0.2 : -0.2;
  g.add(plate, euro);
  g.position.set(0, yPos, zPos);
  return g;
}

function createCarProfileGeo(kind: VehicleKind): {
  bodyGeo: THREE.ExtrudeGeometry;
  glassGeo: THREE.ExtrudeGeometry;
  width: number;
  length: number;
  wheelBaseHalf: number;
} {
  if (kind === 'sport') {
    const s = new THREE.Shape();
    s.moveTo(-2.12, 0.34);
    s.lineTo(2.14, 0.3);
    s.quadraticCurveTo(2.26, 0.48, 2.18, 0.64); // sculpted front nose
    s.quadraticCurveTo(1.5, 0.78, 0.84, 0.8); // low hood
    s.lineTo(0.16, 1.18); // raked windshield
    s.quadraticCurveTo(-0.45, 1.24, -1.05, 1.12); // sleek roofline
    s.lineTo(-1.82, 0.9); // fastback rear slope
    s.lineTo(-2.16, 0.86); // spoiler tail
    s.lineTo(-2.12, 0.34);

    const g = new THREE.Shape();
    g.moveTo(-1.58, 0.9);
    g.lineTo(0.84, 0.78);
    g.lineTo(0.18, 1.15);
    g.quadraticCurveTo(-0.44, 1.2, -1.02, 1.09);
    g.lineTo(-1.58, 0.9);

    return {
      bodyGeo: extrudeSideProfile(s, 1.96, 0.085, 0.095),
      glassGeo: extrudeSideProfile(g, 1.62, 0.03, 0.03),
      width: 1.96,
      length: 4.35,
      wheelBaseHalf: 1.38,
    };
  }

  if (kind === 'vintage2cv') {
    const s = new THREE.Shape();
    s.moveTo(-1.74, 0.36);
    s.lineTo(1.76, 0.38);
    s.quadraticCurveTo(1.86, 0.62, 1.72, 0.78); // front grille & rounded nose
    s.quadraticCurveTo(1.22, 0.92, 0.78, 0.94); // sloped classic hood
    s.lineTo(0.45, 1.36); // upright windscreen
    s.quadraticCurveTo(-0.22, 1.52, -0.95, 1.34); // iconic arched 2CV roof
    s.quadraticCurveTo(-1.48, 1.1, -1.78, 0.72); // sloping fastback boot
    s.lineTo(-1.74, 0.36);

    const g = new THREE.Shape();
    g.moveTo(-1.26, 0.96);
    g.lineTo(0.76, 0.92);
    g.lineTo(0.45, 1.32);
    g.quadraticCurveTo(-0.2, 1.45, -0.88, 1.29);
    g.lineTo(-1.26, 0.96);

    return {
      bodyGeo: extrudeSideProfile(s, 1.66, 0.08, 0.09),
      glassGeo: extrudeSideProfile(g, 1.44, 0.025, 0.025),
      width: 1.66,
      length: 3.6,
      wheelBaseHalf: 1.16,
    };
  }

  if (kind === 'van') {
    const s = new THREE.Shape();
    s.moveTo(-2.22, 0.36);
    s.lineTo(2.12, 0.36);
    s.quadraticCurveTo(2.26, 0.58, 2.12, 0.9); // steep van nose
    s.lineTo(1.52, 1.04); // short hood
    s.lineTo(1.02, 1.84); // tall utility windshield
    s.lineTo(-2.14, 1.84); // flat high cargo roof
    s.quadraticCurveTo(-2.26, 1.72, -2.22, 0.36);

    const g = new THREE.Shape();
    g.moveTo(0.24, 1.06);
    g.lineTo(1.48, 1.02);
    g.lineTo(0.98, 1.76);
    g.lineTo(0.24, 1.76);
    g.lineTo(0.24, 1.06);

    return {
      bodyGeo: extrudeSideProfile(s, 1.98, 0.075, 0.085),
      glassGeo: extrudeSideProfile(g, 1.72, 0.025, 0.025),
      width: 1.98,
      length: 4.46,
      wheelBaseHalf: 1.44,
    };
  }

  // Modern French Executive Sedan / Taxi / VTC / Police / BAC
  const s = new THREE.Shape();
  s.moveTo(-2.06, 0.35);
  s.lineTo(2.08, 0.35);
  s.quadraticCurveTo(2.2, 0.56, 2.08, 0.76); // front bumper & grille fascia
  s.quadraticCurveTo(1.48, 0.88, 0.92, 0.92); // sculpted hood
  s.lineTo(0.28, 1.38); // raked windshield
  s.quadraticCurveTo(-0.32, 1.42, -0.86, 1.37); // arched roof
  s.lineTo(-1.58, 0.98); // rear window slope
  s.lineTo(-2.08, 0.92); // boot deck
  s.quadraticCurveTo(-2.16, 0.65, -2.06, 0.35);

  const g = new THREE.Shape();
  g.moveTo(-1.46, 0.97);
  g.lineTo(0.92, 0.91);
  g.lineTo(0.29, 1.34);
  g.quadraticCurveTo(-0.32, 1.38, -0.84, 1.33);
  g.lineTo(-1.46, 0.97);

  return {
    bodyGeo: extrudeSideProfile(s, 1.9, 0.08, 0.09),
    glassGeo: extrudeSideProfile(g, 1.64, 0.025, 0.025),
    width: 1.9,
    length: 4.18,
    wheelBaseHalf: 1.34,
  };
}

export function createVehicleMesh(
  id: string,
  kind: VehicleKind,
  x: number,
  y: number,
  z: number,
  yaw: number,
  aiMode: 'parked' | 'cruise' | 'chase',
  aiLaneIndex = 0,
  aiCruiseDir: 1 | -1 = 1,
  paintColorOverride?: number,
  aiCruiseAxis: 'x' | 'z' = 'x'
): BuiltVehicle {
  const spec = VEHICLE_SPECS[kind];
  const bodyColorHex = paintColorOverride ?? spec.colorHex;
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;

  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  // =========================================================================
  // 1. SCOOTER PANAME 300 (Sculpted European Vespa/Django silhouette)
  // =========================================================================
  if (kind === 'scooter') {
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: bodyColorHex,
      roughness: 0.2,
      metalness: 0.38,
      clearcoat: 0.92,
    });
    const leatherSeatMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b2618,
      roughness: 0.55,
      clearcoat: 0.22,
    });

    // Sculpted extruded scooter body profile
    const scShape = new THREE.Shape();
    scShape.moveTo(-0.78, 0.42);
    scShape.lineTo(0.55, 0.28);
    scShape.quadraticCurveTo(0.72, 0.55, 0.62, 1.05); // front curved legshield
    scShape.lineTo(0.46, 1.12);
    scShape.lineTo(0.38, 0.44); // floorboard step-through
    scShape.lineTo(-0.08, 0.44);
    scShape.quadraticCurveTo(-0.18, 0.82, -0.68, 0.84); // rounded rear cowl
    scShape.quadraticCurveTo(-0.88, 0.65, -0.78, 0.42);

    const bodyMesh = new THREE.Mesh(extrudeSideProfile(scShape, 0.52, 0.06, 0.07), paintMat);
    bodyMesh.castShadow = true;
    bodyTiltGroup.add(bodyMesh);

    // Side body teardrops (classic Vespa cheeks)
    [-0.24, 0.24].forEach((sx) => {
      const cheek = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.44, 6, 12), paintMat);
      cheek.rotation.x = Math.PI / 2;
      cheek.scale.set(0.55, 1.0, 1.05);
      cheek.position.set(sx, 0.58, -0.36);
      cheek.castShadow = true;
      bodyTiltGroup.add(cheek);
    });

    // Dark floorboard mat + stitched leather saddle + chrome passenger rail
    const floorMat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.46), TRIM_BLACK_MAT);
    floorMat.position.set(0, 0.45, 0.16);
    const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 10), leatherSeatMat);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.25, 0.55, 1.0);
    saddle.position.set(0, 0.87, -0.32);
    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 6, 12, Math.PI), CHROME_MAT);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.86, -0.64);
    bodyTiltGroup.add(floorMat, saddle, grabRail);

    // Handlebar nacelle, windscreen, mirrors & chrome exhaust
    const headCowling = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), paintMat);
    headCowling.scale.set(1.25, 0.85, 1.1);
    headCowling.position.set(0, 1.17, 0.52);
    const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 14), HEADLIGHT_MAT);
    headlamp.rotation.x = Math.PI / 2;
    headlamp.position.set(0, 1.17, 0.69);
    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.025), WINDSCREEN_CLEAR_MAT);
    windscreen.position.set(0, 1.4, 0.56);
    windscreen.rotation.x = -0.22;
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), CHROME_MAT);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 1.18, 0.5);
    bodyTiltGroup.add(headCowling, headlamp, windscreen, hbar);

    [-0.31, 0.31].forEach((mx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), CHROME_MAT);
      stalk.position.set(mx, 1.28, 0.5);
      stalk.rotation.z = mx > 0 ? -0.32 : 0.32;
      const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), CHROME_MAT);
      mirror.scale.set(1.3, 0.8, 0.4);
      mirror.position.set(mx * 1.15, 1.36, 0.49);
      bodyTiltGroup.add(stalk, mirror);
    });

    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.58, 10), CHROME_MAT);
    muffler.rotation.x = Math.PI / 2 + 0.12;
    muffler.position.set(0.24, 0.32, -0.52);
    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), TAILLIGHT_MAT);
    taillight.position.set(0, 0.66, -0.82);
    bodyTiltGroup.add(muffler, taillight);

    // Mudguard + Steerable front wheel + rear wheel
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, 0.27, 0.7);
    const fWheel = buildScooterWheel();
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12, 1, true, -0.8, 1.6),
      paintMat
    );
    fender.rotation.z = Math.PI / 2;
    frontPivot.add(fWheel, fender);
    root.add(frontPivot);
    frontSteerPivots.push(frontPivot);
    wheels.push(fWheel);

    const rWheel = buildScooterWheel();
    rWheel.position.set(0, 0.27, -0.64);
    root.add(rWheel);
    wheels.push(rWheel);

    const scShadow = new THREE.Mesh(CONTACT_SHADOW_GEO, CONTACT_SHADOW_MAT);
    scShadow.position.set(0, 0.04, 0.02);
    scShadow.scale.set(0.95, 1, 1.95);
    root.add(scShadow);

    return {
      id,
      kind,
      name: spec.label,
      root,
      bodyTiltGroup,
      wheels,
      frontSteerPivots,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw,
      speed: 0,
      health: 100,
      maxSpeed: spec.maxSpeed,
      accel: spec.accel,
      turnRate: spec.turnRate,
      handling: spec.handling,
      isPolice: false,
      isUndercover: false,
      isScooter: true,
      isBoat: false,
      isBike: false,
      aiMode,
      aiLaneIndex,
      aiCruiseDir,
      aiCruiseAxis,
    };
  }

  // =========================================================================
  // 2. VÉLIB' MÉTROPOLE (Tubular frame, spoked wheels, mudguards & basket)
  // =========================================================================
  if (kind === 'bike') {
    const velibMat = new THREE.MeshPhysicalMaterial({
      color: spec.colorHex,
      roughness: 0.24,
      metalness: 0.42,
      clearcoat: 0.8,
    });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.7 });

    // Tubular city-bike frame
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.78, 10), velibMat);
    downTube.position.set(0, 0.59, 0.15);
    downTube.rotation.x = 0.78;
    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.76, 10), velibMat);
    seatTube.position.set(0, 0.68, -0.2);
    seatTube.rotation.x = -0.22;
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 10), velibMat);
    topTube.position.set(0, 0.84, 0.12);
    topTube.rotation.x = Math.PI / 2;

    // Chainstays & Seatstays
    [-0.06, 0.06].forEach((sx) => {
      const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6), velibMat);
      stay.position.set(sx, 0.36, -0.34);
      stay.rotation.x = Math.PI / 2 - 0.12;
      const upperStay = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.58, 6), velibMat);
      upperStay.position.set(sx, 0.58, -0.4);
      upperStay.rotation.x = -0.78;
      bodyTiltGroup.add(stay, upperStay);
    });

    // Crankset + pedals + curved rear mudguard
    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), CHROME_MAT);
    crank.rotation.z = Math.PI / 2;
    crank.position.set(0.04, 0.34, -0.1);
    const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 6, 8), TRIM_BLACK_MAT);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.4, 0.65, 1.0);
    saddle.position.set(0, 1.07, -0.28);

    const rearFender = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.028, 6, 16, Math.PI * 0.85),
      velibMat
    );
    rearFender.rotation.y = Math.PI / 2;
    rearFender.rotation.z = 0.3;
    rearFender.position.set(0, 0.34, -0.58);
    const rearLed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), TAILLIGHT_MAT);
    rearLed.position.set(0, 0.54, -0.92);

    // Head tube, curved handlebars, grips, bell & Vélib' front basket
    const headTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), velibMat);
    headTube.position.set(0, 0.85, 0.47);
    headTube.rotation.x = -0.2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), CHROME_MAT);
    stem.position.set(0, 1.06, 0.43);
    stem.rotation.x = -0.18;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 8), CHROME_MAT);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.22, 0.41);
    [-0.27, 0.27].forEach((gx) => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 8), TRIM_BLACK_MAT);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(gx, 1.22, 0.41);
      bodyTiltGroup.add(grip);
    });
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), CHROME_MAT);
    bell.position.set(-0.16, 1.25, 0.42);

    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.21, 0.28), basketMat);
    basket.position.set(0, 0.99, 0.62);
    const basketRim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.3), velibMat);
    basketRim.position.set(0, 1.09, 0.62);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.06, 10), HEADLIGHT_MAT);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.84, 0.62);

    bodyTiltGroup.add(
      downTube,
      seatTube,
      topTube,
      crank,
      saddle,
      rearFender,
      rearLed,
      headTube,
      stem,
      bar,
      bell,
      basket,
      basketRim,
      lamp
    );

    // Front Fork & Steerable Spoked Wheel
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, 0.34, 0.64);
    const fWheel = buildSpokedBikeWheel();
    [-0.055, 0.055].forEach((fx) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.44, 6), velibMat);
      fork.position.set(fx, 0.2, -0.05);
      fork.rotation.x = -0.2;
      frontPivot.add(fork);
    });
    frontPivot.add(fWheel);
    root.add(frontPivot);
    frontSteerPivots.push(frontPivot);
    wheels.push(fWheel);

    const rWheel = buildSpokedBikeWheel();
    rWheel.position.set(0, 0.34, -0.58);
    root.add(rWheel);
    wheels.push(rWheel);

    return {
      id,
      kind,
      name: spec.label,
      root,
      bodyTiltGroup,
      wheels,
      frontSteerPivots,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw,
      speed: 0,
      health: 100,
      maxSpeed: spec.maxSpeed,
      accel: spec.accel,
      turnRate: spec.turnRate,
      handling: spec.handling,
      isPolice: false,
      isUndercover: false,
      isScooter: false,
      isBoat: false,
      isBike: true,
      aiMode,
      aiLaneIndex,
      aiCruiseDir,
      aiCruiseAxis,
    };
  }

  // =========================================================================
  // 3. HORS-BORD DE LA SEINE (Riva Aquarama sculpted mahogany speedboat)
  // =========================================================================
  if (kind === 'boat') {
    const woodMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c3b18,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.96,
      clearcoatRoughness: 0.08,
    });
    const hullCream = new THREE.MeshPhysicalMaterial({
      color: 0xf4efe4,
      roughness: 0.25,
      clearcoat: 0.85,
    });
    const leatherCream = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.55 });

    // Sculpted extruded Riva hull side profile
    const boatShape = new THREE.Shape();
    boatShape.moveTo(-2.7, 0.06);
    boatShape.lineTo(1.75, 0.06);
    boatShape.quadraticCurveTo(3.2, 0.18, 3.65, 0.62); // sweeping V-bow
    boatShape.lineTo(2.4, 0.72);
    boatShape.lineTo(-2.75, 0.62);
    boatShape.lineTo(-2.7, 0.06);

    const hullMesh = new THREE.Mesh(extrudeSideProfile(boatShape, 2.08, 0.09, 0.14), hullCream);
    hullMesh.castShadow = true;
    bodyTiltGroup.add(hullMesh);

    // Varnished mahogany foredeck + gunwales
    const deckShape = new THREE.Shape();
    deckShape.moveTo(-2.65, 0.6);
    deckShape.lineTo(3.52, 0.62);
    deckShape.lineTo(3.45, 0.71);
    deckShape.lineTo(0.85, 0.74);
    deckShape.lineTo(-2.68, 0.66);
    const deckMesh = new THREE.Mesh(extrudeSideProfile(deckShape, 1.96, 0.04, 0.06), woodMat);
    bodyTiltGroup.add(deckMesh);

    // Chrome bow rub-rail trim & deck pinstripe
    const stripeInlay = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 2.3), hullCream);
    stripeInlay.position.set(0, 0.73, 1.95);
    const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 2.35), TRIM_BLACK_MAT);
    cockpitFloor.position.set(0, 0.62, -0.7);
    bodyTiltGroup.add(stripeInlay, cockpitFloor);

    // Wraparound tinted glass cockpit windshield + chrome frame
    const windFront = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.44, 0.05), GLASS_MAT);
    windFront.position.set(0, 0.88, 0.56);
    windFront.rotation.x = -0.55;
    const windFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.07), CHROME_MAT);
    windFrame.position.set(0, 1.06, 0.44);
    bodyTiltGroup.add(windFront, windFrame);
    [-0.84, 0.84].forEach((wx) => {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.75), GLASS_MAT);
      sideGlass.position.set(wx, 0.85, 0.16);
      bodyTiltGroup.add(sideGlass);
    });

    // Twin cream leather captain seats & chrome steering wheel
    [-0.42, 0.42].forEach((sx) => {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.52), leatherCream);
      seatBase.position.set(sx, 0.74, -0.2);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.14), leatherCream);
      seatBack.position.set(sx, 0.96, -0.42);
      seatBack.rotation.x = -0.15;
      bodyTiltGroup.add(seatBase, seatBack);
    });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.56), leatherCream);
    bench.position.set(0, 0.8, -1.55);
    const wheelHelm = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), CHROME_MAT);
    wheelHelm.position.set(-0.42, 0.94, 0.28);
    wheelHelm.rotation.x = 0.45;
    bodyTiltGroup.add(bench, wheelHelm);

    // Twin outboard motors + navigation light
    [-0.36, 0.36].forEach((ox) => {
      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.44), TRIM_BLACK_MAT);
      engine.position.set(ox, 0.52, -2.84);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.42), ALLOY_MAT);
      cap.position.set(ox, 0.86, -2.84);
      bodyTiltGroup.add(engine, cap);
    });
    const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), HEADLIGHT_MAT);
    bowLight.position.set(0, 0.76, 3.22);
    bodyTiltGroup.add(bowLight);

    return {
      id,
      kind,
      name: spec.label,
      root,
      bodyTiltGroup,
      wheels,
      frontSteerPivots,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw,
      speed: 0,
      health: 100,
      maxSpeed: spec.maxSpeed,
      accel: spec.accel,
      turnRate: spec.turnRate,
      handling: spec.handling,
      isPolice: false,
      isUndercover: false,
      isScooter: false,
      isBoat: true,
      isBike: false,
      aiMode,
      aiLaneIndex,
      aiCruiseDir,
      aiCruiseAxis,
    };
  }

  // =========================================================================
  // 4. REALISTIC 4-WHEELED PARISIAN CARS (Sculpted ExtrudeGeometry + Details)
  // =========================================================================
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColorHex,
    roughness: 0.16,
    metalness: 0.5,
    clearcoat: 0.98,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
  });

  const isSport = kind === 'sport';
  const is2cv = kind === 'vintage2cv';
  const profile = createCarProfileGeo(kind);
  const { width, length, wheelBaseHalf } = profile;

  const carShadow = new THREE.Mesh(CONTACT_SHADOW_GEO, CONTACT_SHADOW_MAT);
  carShadow.position.set(0, 0.045, 0);
  carShadow.scale.set(width * 1.24, 1, length * 1.14);
  root.add(carShadow);

  const sculptedBody = new THREE.Mesh(profile.bodyGeo, paintMat);
  sculptedBody.castShadow = true;
  sculptedBody.receiveShadow = true;
  bodyTiltGroup.add(sculptedBody);

  // Recessed tinted greenhouse cabin glass
  const greenhouse = new THREE.Mesh(profile.glassGeo, GLASS_MAT);
  bodyTiltGroup.add(greenhouse);

  // Lower rocker skirts & dark undertray
  const undertray = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, 0.16, length * 0.94),
    TRIM_BLACK_MAT
  );
  undertray.position.y = 0.28;
  bodyTiltGroup.add(undertray);

  // Front Grille + Bumpers + License Plates
  const bumperMat = is2cv ? CHROME_MAT : TRIM_BLACK_MAT;
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.14, 0.16),
    bumperMat
  );
  frontBumper.position.set(0, 0.34, length * 0.5);
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.15, 0.16),
    bumperMat
  );
  rearBumper.position.set(0, 0.35, -length * 0.5);
  bodyTiltGroup.add(frontBumper, rearBumper);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.44, 0.2, 0.06),
    isSport ? TRIM_BLACK_MAT : CHROME_MAT
  );
  grille.position.set(0, 0.55, length * 0.505);
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), CHROME_MAT);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.58, length * 0.515);
  bodyTiltGroup.add(grille, emblem);

  bodyTiltGroup.add(
    createLicensePlate(length * 0.52, 0.35, true),
    createLicensePlate(-length * 0.52, 0.37, false)
  );

  // Side wing mirrors (on non-2CV or slim stalks)
  const mirrorX = width * 0.5 + 0.09;
  [-mirrorX, mirrorX].forEach((mx) => {
    const mHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, 0.12),
      is2cv ? CHROME_MAT : paintMat
    );
    mHousing.position.set(mx, 0.96, 0.52);
    bodyTiltGroup.add(mHousing);
  });

  // Door handles
  [-width * 0.505, width * 0.505].forEach((hx) => {
    const handleF = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.18), CHROME_MAT);
    handleF.position.set(hx, 0.78, 0.15);
    bodyTiltGroup.add(handleF);
    if (!isSport) {
      const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.18), CHROME_MAT);
      handleR.position.set(hx, 0.78, -0.58);
      bodyTiltGroup.add(handleR);
    }
  });

  // Twin chrome exhaust tailpipes
  const exhaustXs = isSport ? [-0.52, -0.36, 0.36, 0.52] : [-0.46, 0.46];
  exhaustXs.forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10), CHROME_MAT);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.26, -length * 0.5);
    bodyTiltGroup.add(pipe);
  });

  // Sculpted Projector Headlights & LED Taillights
  if (is2cv) {
    // Classic protruding round frog-eye headlights on fenders
    [-0.58, 0.58].forEach((lx) => {
      const bucket = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), CHROME_MAT);
      bucket.position.set(lx, 0.78, 1.48);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), HEADLIGHT_MAT);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, 0.78, 1.59);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), TAILLIGHT_MAT);
      tail.position.set(lx * 1.15, 0.58, -length * 0.49);
      bodyTiltGroup.add(bucket, lens, tail);
    });
    // Roll-back dark canvas sunroof strip
    const canvasTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.15), TRIM_BLACK_MAT);
    canvasTop.position.set(0, 1.44, -0.2);
    bodyTiltGroup.add(canvasTop);
  } else {
    [-width * 0.34, width * 0.34].forEach((lx) => {
      const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.1), TRIM_BLACK_MAT);
      hlHousing.position.set(lx, 0.61, length * 0.49);
      const hlGlow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.06), HEADLIGHT_MAT);
      hlGlow.position.set(lx, 0.61, length * 0.505);
      const tlGlow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.08), TAILLIGHT_MAT);
      tlGlow.position.set(lx, 0.68, -length * 0.495);
      bodyTiltGroup.add(hlHousing, hlGlow, tlGlow);
    });
    if (isSport) {
      // Full-width GT rear LED bar + Aero Carbon Rear Wing
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, 0.05, 0.06), TAILLIGHT_MAT);
      ledBar.position.set(0, 0.68, -length * 0.505);
      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.05, 0.28), TRIM_BLACK_MAT);
      wingBlade.position.set(0, 1.12, -1.96);
      [-0.55, 0.55].forEach((px) => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.16), TRIM_BLACK_MAT);
        pylon.position.set(px, 0.98, -1.94);
        bodyTiltGroup.add(pylon);
      });
      bodyTiltGroup.add(ledBar, wingBlade);
    }
  }

  // Livery & Beacons for Police / Taxi / Van / VTC / Undercover BAC
  if (kind === 'police') {
    const stripeMat = new THREE.MeshPhysicalMaterial({
      color: 0x18479e,
      roughness: 0.25,
      clearcoat: 0.8,
    });
    const sideStripe = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.22, length * 0.72),
      stripeMat
    );
    sideStripe.position.set(0, 0.63, -0.05);
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.03, 0.8), stripeMat);
    hoodStripe.position.set(0, 0.88, 1.38);
    bodyTiltGroup.add(sideStripe, hoodStripe);
  } else if (kind === 'van') {
    const expressStripe = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.24, length * 0.68),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
    );
    expressStripe.position.set(0, 1.05, -0.45);
    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 2.2), CHROME_MAT);
    roofRack.position.set(0, 1.9, -0.65);
    const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.15, 0.04), TRIM_BLACK_MAT);
    rearSeam.position.set(0, 1.12, -length * 0.502);
    bodyTiltGroup.add(expressStripe, roofRack, rearSeam);
  } else if (kind === 'vtc') {
    const vtcBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    vtcBadge.position.set(0.42, 1.04, 0.78);
    const glassRoof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 1.25), GLASS_MAT);
    glassRoof.position.set(0, 1.42, -0.22);
    bodyTiltGroup.add(vtcBadge, glassRoof);
  }

  let sirenRed: THREE.Mesh | undefined;
  let sirenBlue: THREE.Mesh | undefined;
  if (kind === 'taxi') {
    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.16, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffd56b })
    );
    taxiSign.position.set(0, 1.48, -0.1);
    const signBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.28), TRIM_BLACK_MAT);
    signBase.position.set(0, 1.4, -0.1);
    bodyTiltGroup.add(taxiSign, signBase);
  } else if (kind === 'police') {
    const barHousing = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.28), TRIM_BLACK_MAT);
    barHousing.position.set(0, 1.42, -0.18);
    sirenRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b })
    );
    sirenRed.position.set(-0.28, 1.48, -0.18);
    sirenBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.14, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x267dff })
    );
    sirenBlue.position.set(0.28, 1.48, -0.18);
    bodyTiltGroup.add(barHousing, sirenRed, sirenBlue);
  } else if (kind === 'undercover') {
    // Hidden interior dash & grille strobes (invisible until BAC activates chase)
    sirenRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b })
    );
    sirenRed.position.set(-0.24, 1.06, 0.62);
    sirenRed.visible = false;
    sirenBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x267dff })
    );
    sirenBlue.position.set(0.22, 0.56, length * 0.515);
    sirenBlue.visible = false;
    bodyTiltGroup.add(sirenRed, sirenBlue);
  }

  // 4 Realistic Multi-Spoke Wheels with Front Steering Pivots
  const wheelX = width * 0.49;
  const wheelCoords: [number, number, boolean][] = [
    [-wheelX, wheelBaseHalf, true],
    [wheelX, wheelBaseHalf, true],
    [-wheelX, -wheelBaseHalf, false],
    [wheelX, -wheelBaseHalf, false],
  ];
  for (const [wx, wz, isFront] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.37, wz);
    const wheelAsm = buildCarWheelAssembly(isSport, is2cv);
    pivot.add(wheelAsm);
    root.add(pivot);
    wheels.push(wheelAsm);
    if (isFront) frontSteerPivots.push(pivot);
  }

  return {
    id,
    kind,
    name: spec.label,
    root,
    bodyTiltGroup,
    wheels,
    frontSteerPivots,
    sirenRed,
    sirenBlue,
    pos: new THREE.Vector3(x, y, z),
    vel: new THREE.Vector3(),
    yaw,
    speed: 0,
    health: 100,
    maxSpeed: spec.maxSpeed,
    accel: spec.accel,
    turnRate: spec.turnRate,
    handling: spec.handling,
    isPolice: kind === 'police' || kind === 'undercover',
    isUndercover: kind === 'undercover',
    isScooter: false,
    isBoat: false,
    isBike: false,
    aiMode,
    aiLaneIndex,
    aiCruiseDir,
    aiCruiseAxis,
  };
}

export function buildStuntRampsAndGarages(): {
  group: THREE.Group;
  radarFlashes: Map<string, THREE.Mesh>;
} {
  const group = new THREE.Group();

  // Stunt Ramps
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(8.5, 0);
  rampShape.lineTo(8.5, 2.7);
  rampShape.closePath();

  const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
    depth: 5.0,
    bevelEnabled: false,
  });
  rampGeo.translate(-4.25, 0, -2.5);
  rampGeo.rotateY(Math.PI / 2);

  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.6,
    metalness: 0.15,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  for (const r of STUNT_RAMPS) {
    const rGroup = new THREE.Group();
    const wedge = new THREE.Mesh(rampGeo, rampMat);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    rGroup.add(wedge);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.18, 0.45), stripeMat);
    glowStrip.position.set(0, 2.72, 4.1);
    rGroup.add(glowStrip);

    rGroup.position.set(r.position[0], r.position[1], r.position[2]);
    rGroup.rotation.y = r.rotationY;
    group.add(rGroup);
  }

  // Clandestine Repaint Garages
  const garageMat = new THREE.MeshStandardMaterial({
    color: 0x2a313d,
    roughness: 0.55,
    metalness: 0.4,
  });
  const neonMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  for (const g of GARAGE_SPOTS) {
    const gGroup = new THREE.Group();
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.2, 6), garageMat);
    archLeft.position.set(-3.2, 2.1, 0);
    const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.2, 6), garageMat);
    archRight.position.set(3.2, 2.1, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 6), garageMat);
    roof.position.set(0, 4.35, 0);
    const neonFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.3), neonMat);
    neonFrame.position.set(0, 3.85, 2.95);
    const floorBeacon = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), neonMat);
    floorBeacon.rotation.x = -Math.PI / 2;
    floorBeacon.position.y = 0.06;
    gGroup.add(archLeft, archRight, roof, neonFrame, floorBeacon);
    gGroup.position.set(g.position[0], g.position[1], g.position[2]);
    group.add(gGroup);
  }

  // Parisian Metro Entrances (Guimard-inspired emerald & cream kiosks)
  const metroIronMat = new THREE.MeshStandardMaterial({ color: 0x1c6b4e, roughness: 0.42, metalness: 0.45 });
  const metroSignMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
  const metroGlobeMat = new THREE.MeshBasicMaterial({ color: 0xff9b3d });
  for (const st of METRO_STATIONS) {
    const mGroup = new THREE.Group();
    const baseRim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 3.6), metroIronMat);
    baseRim.position.y = 0.45;
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.2, 8), metroIronMat);
    postL.position.set(-1.9, 1.6, 1.5);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.2, 8), metroIronMat);
    postR.position.set(1.9, 1.6, 1.5);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, 0.3), metroSignMat);
    arch.position.set(0, 3.2, 1.5);
    const globeL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), metroGlobeMat);
    globeL.position.set(-1.9, 3.4, 1.5);
    const globeR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), metroGlobeMat);
    globeR.position.set(1.9, 3.4, 1.5);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.1, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    mGroup.add(baseRim, postL, postR, arch, globeL, globeR, ring);
    mGroup.position.set(st.position[0], st.position[1], st.position[2]);
    group.add(mGroup);
  }

  // Parisian Vélib' Self-Service Bike Docks
  const velibGreenMat = new THREE.MeshStandardMaterial({ color: 0x0f9d6e, roughness: 0.35, metalness: 0.25 });
  const velibGlowMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  for (const vs of VELIB_STATIONS) {
    const vGroup = new THREE.Group();
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.35, 0.4), velibGreenMat);
    kiosk.position.set(-2.3, 1.18, 0);
    kiosk.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.44), velibGlowMat);
    screen.position.set(-2.3, 1.7, 0);
    const rackBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.45), ALLOY_MAT);
    rackBar.position.set(0.3, 0.08, 0);
    const totemL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), velibGreenMat);
    totemL.position.set(-0.6, 0.45, 0);
    const totemR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), velibGreenMat);
    totemR.position.set(1.2, 0.45, 0);
    vGroup.add(kiosk, screen, rackBar, totemL, totemR);

    [-0.6, 1.2].forEach((bx) => {
      const dummyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.1), velibGreenMat);
      dummyFrame.position.set(bx, 0.52, 0.55);
      vGroup.add(dummyFrame);
    });

    vGroup.position.set(vs.position[0], vs.position[1], vs.position[2]);
    vGroup.rotation.y = vs.yaw;
    group.add(vGroup);
  }

  // Parisian Speed Radars (Radars Automatiques with flash dome)
  const radarBodyMat = new THREE.MeshStandardMaterial({ color: 0x434954, roughness: 0.45, metalness: 0.55 });
  const radarYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
  const radarFlashes = new Map<string, THREE.Mesh>();
  for (const sr of SPEED_RADARS) {
    const rGroup = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.7), TRIM_BLACK_MAT);
    plinth.position.y = 0.12;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.85, 0.48), radarBodyMat);
    tower.position.y = 1.15;
    tower.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.5), radarYellowMat);
    stripe.position.y = 1.9;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), TRIM_BLACK_MAT);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.48, 0.25);
    const flashDome = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc })
    );
    flashDome.position.set(0, 1.72, 0.25);
    flashDome.visible = false;
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.06;
    rGroup.add(plinth, tower, stripe, lens, flashDome, floorRing);
    rGroup.position.set(sr.position[0], sr.position[1], sr.position[2]);
    rGroup.rotation.y = sr.rotationY;
    group.add(rGroup);
    radarFlashes.set(sr.id, flashDome);
  }

  // Parisian Roadworks (Travaux : cônes orange, barrières, gyrophare chantier)
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const barrierWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
  const workBeaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (const rw of ROADWORK_ZONES) {
    const wGroup = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), coneOrangeMat);
      cone.position.set(i * 1.9, 0.36, -1.4);
      cone.castShadow = true;
      const coneStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.18, 10), barrierWhiteMat);
      coneStrip.position.set(i * 1.9, 0.42, -1.4);
      wGroup.add(cone, coneStrip);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 0.14), barrierWhiteMat);
    bar.position.set(0, 0.85, 0.6);
    const barRed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.27, 0.15), coneOrangeMat);
    barRed.position.set(0, 0.85, 0.6);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.6), TRIM_BLACK_MAT);
    legL.position.set(-1.8, 0.45, 0.6);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.6), TRIM_BLACK_MAT);
    legR.position.set(1.8, 0.45, 0.6);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), workBeaconMat);
    beacon.position.set(1.8, 1.08, 0.6);
    wGroup.add(bar, barRed, legL, legR, beacon);
    wGroup.position.set(rw.position[0], rw.position[1], rw.position[2]);
    wGroup.rotation.y = rw.yaw;
    group.add(wGroup);
  }

  // Parisian Café Terraces (Auvents rayés, tables rondes de bistrot & chaises)
  const bistroTableMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.35, metalness: 0.2 });
  const bistroChairMat = new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.65 });
  for (const ts of TERRACE_SPOTS) {
    const tGroup = new THREE.Group();
    const awningMat = new THREE.MeshStandardMaterial({ color: ts.awningColorHex, roughness: 0.6 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 2.2), awningMat);
    awning.position.set(0, 2.8, -0.4);
    awning.rotation.x = 0.25;
    awning.castShadow = true;
    tGroup.add(awning);

    [-2.2, 0, 2.2].forEach((tx) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.72, 8), TRIM_BLACK_MAT);
      ped.position.set(tx, 0.36, 0.2);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 14), bistroTableMat);
      top.position.set(tx, 0.74, 0.2);
      top.castShadow = true;
      const chairL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.38), bistroChairMat);
      chairL.position.set(tx - 0.68, 0.23, 0.2);
      const chairR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.38), bistroChairMat);
      chairR.position.set(tx + 0.68, 0.23, 0.2);
      tGroup.add(ped, top, chairL, chairR);
    });
    tGroup.position.set(ts.position[0], ts.position[1], ts.position[2]);
    tGroup.rotation.y = ts.yaw;
    group.add(tGroup);
  }

  // Classic Blue Parisian Enamel Street Signs
  const signBlueMat = new THREE.MeshStandardMaterial({ color: 0x16418a, roughness: 0.35 });
  const signRimMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.4 });
  for (const ss of STREET_SIGNS) {
    const sGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.75, 8), TRIM_BLACK_MAT);
    post.position.y = 1.38;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.08), signBlueMat);
    plate.position.y = 2.55;
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.47, 0.05), signRimMat);
    border.position.y = 2.55;
    sGroup.add(post, border, plate);
    sGroup.position.set(ss.position[0], ss.position[1], ss.position[2]);
    sGroup.rotation.y = ss.yaw;
    group.add(sGroup);
  }

  return { group, radarFlashes };
}

// =========================================================================
// 5. REALISTIC ARTICULATED PARISIAN PEDESTRIANS
// =========================================================================

export interface PedestrianNpc {
  id: string;
  name: string;
  role: string;
  root: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  fleeTimer: number;
  stunTimer: number;
  greetTimer: number;
  talkCooldown: number;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
}

const PARISIAN_PERSONAS: {
  name: string;
  role: string;
  coat: number;
  trousers: number;
  skin: number;
  hair: number;
  hasBeret?: boolean;
  hasApron?: boolean;
  hasBag?: boolean;
}[] = [
  { name: 'Lucie', role: 'Artiste de Montmartre', coat: 0x6b3a54, trousers: 0x24262e, skin: 0xe6baa0, hair: 0x3b2418, hasBeret: true, hasBag: true },
  { name: 'Henri', role: 'Serveur de Bistrot', coat: 0x22262e, trousers: 0x16181e, skin: 0xdfb193, hair: 0x2a201b, hasApron: true },
  { name: 'Colette', role: 'Bouquiniste des Quais', coat: 0x3c5848, trousers: 0x2b2926, skin: 0xe5b89a, hair: 0x7a5c48, hasBag: true },
  { name: 'Bastien', role: 'Coursier à Vélo', coat: 0x364d68, trousers: 0x1d222b, skin: 0xc99372, hair: 0x1a1817 },
  { name: 'Amélie', role: 'Flâneuse du Marais', coat: 0x7a4236, trousers: 0x23252c, skin: 0xebbfa6, hair: 0x2d1e15, hasBeret: true, hasBag: true },
  { name: 'Gérard', role: 'Habitué du PMU', coat: 0x7c6443, trousers: 0x2d2a24, skin: 0xdda889, hair: 0x9aa0a8 },
  { name: 'Chloé', role: 'Photographe de Rue', coat: 0x2b3648, trousers: 0x1c1e24, skin: 0xb67e5f, hair: 0x191615, hasBag: true },
  { name: 'Rémi', role: 'Accordéoniste', coat: 0x52342c, trousers: 0x1b1c22, skin: 0xe4b598, hair: 0x3d2a20, hasBeret: true },
  { name: 'Milo', role: 'Tubiste de la Fanfare', coat: 0x6d28d9, trousers: 0x1d2028, skin: 0xe5b89a, hair: 0x261a14, hasBeret: true },
  { name: 'Sonia', role: 'Déléguée du Sit-in', coat: 0xc2410c, trousers: 0x1e2028, skin: 0xdca788, hair: 0x181412, hasBag: true },
  { name: 'Nabil', role: 'Porteur de Drapeau', coat: 0xb91c1c, trousers: 0x191c22, skin: 0xc68e6e, hair: 0x151515 },
];

export function spawnParisPedestrians(count: number): {
  group: THREE.Group;
  npcs: PedestrianNpc[];
} {
  const group = new THREE.Group();
  const npcs: PedestrianNpc[] = [];

  const beretMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.85 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.88 });
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1715, roughness: 0.42, clearcoat: 0.25 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.55 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.2 });

  const legUpperGeo = new THREE.CapsuleGeometry(0.075, 0.28, 4, 8);
  const legLowerGeo = new THREE.CapsuleGeometry(0.062, 0.26, 4, 8);
  const armGeo = new THREE.CapsuleGeometry(0.052, 0.36, 4, 8);
  const shoeGeo = new THREE.CapsuleGeometry(0.058, 0.1, 4, 8);
  shoeGeo.rotateX(Math.PI / 2);

  // Shared NPC contact shadow disc texture
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 48;
  sCanvas.height = 48;
  const sCtx = sCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(24, 24, 3, 24, 24, 22);
  grad.addColorStop(0, 'rgba(10, 10, 14, 0.48)');
  grad.addColorStop(1, 'rgba(10, 10, 14, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 48, 48);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(sCanvas),
    transparent: true,
    depthWrite: false,
  });

  const hubs: [number, number][] = [
    [-88, 68],
    [-26, -24],
    [36, -28],
    [80, 12],
    [-85, -55],
    [56, -92],
    [118, -58],
    [112, -52],
  ];

  for (let i = 0; i < count; i++) {
    const hub = hubs[i % hubs.length];
    const isRepubliqueHub = hub[0] > 100;
    const persona = isRepubliqueHub
      ? PARISIAN_PERSONAS[8 + (i % 3)]
      : PARISIAN_PERSONAS[i % 8];
    const angle = (i * 2.39996) % (Math.PI * 2);
    const dist = isRepubliqueHub ? 11 + (i % 4) * 2.5 : 8 + (i % 7) * 3.5;
    const x = hub[0] + Math.cos(angle) * dist;
    const z = hub[1] + Math.sin(angle) * dist;

    const root = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: persona.coat, roughness: 0.82 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: persona.trousers, roughness: 0.86 });
    const skinMat = new THREE.MeshPhysicalMaterial({ color: persona.skin, roughness: 0.58, clearcoat: 0.05 });
    const hairMat = new THREE.MeshStandardMaterial({ color: persona.hair, roughness: 0.76 });

    // Legs (articulated hip pivot + thigh + shin + shoe)
    const buildNpcLeg = (lx: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.84, 0);
      const thigh = new THREE.Mesh(legUpperGeo, trouserMat);
      thigh.position.y = -0.19;
      thigh.castShadow = true;
      const shin = new THREE.Mesh(legLowerGeo, trouserMat);
      shin.position.y = -0.54;
      shin.castShadow = true;
      const shoe = new THREE.Mesh(shoeGeo, shoeMat);
      shoe.scale.set(1.0, 0.72, 1.0);
      shoe.position.set(0, -0.78, 0.04);
      legPivot.add(thigh, shin, shoe);
      return legPivot;
    };
    const leftLeg = buildNpcLeg(-0.11);
    const rightLeg = buildNpcLeg(0.11);

    // Tailored Coat Torso & Shoulders
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.66, 12), coatMat);
    torso.scale.set(1.05, 1.0, 0.74);
    torso.position.y = 1.2;
    torso.castShadow = true;
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.34, 4, 10), coatMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.scale.set(1.0, 1.0, 0.82);
    shoulders.position.y = 1.48;

    // Articulated Left & Right Arms
    const buildNpcArm = (ax: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, 1.48, 0);
      const sleeve = new THREE.Mesh(armGeo, coatMat);
      sleeve.position.y = -0.24;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), skinMat);
      hand.position.y = -0.5;
      armPivot.add(sleeve, hand);
      return armPivot;
    };
    const leftArm = buildNpcArm(-0.26);
    const rightArm = buildNpcArm(0.26);

    // Neck & Sculpted Oval Head + Facial Details
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.12, 8), skinMat);
    neck.position.y = 1.6;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
    head.scale.set(0.92, 1.12, 0.96);
    head.position.y = 1.78;
    head.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.052, 6), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, 1.77, 0.148);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0.25, 1.65),
      hairMat
    );
    hair.position.set(0, 1.8, -0.014);

    [-0.045, 0.045].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeWhiteMat);
      eye.position.set(ex, 1.8, 0.132);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), pupilMat);
      pupil.position.set(ex, 1.8, 0.142);
      root.add(eye, pupil);
    });

    const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.04;

    root.add(
      torso,
      shoulders,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      neck,
      head,
      nose,
      hair,
      shadowDisc
    );

    if (persona.hasBeret) {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 14), beretMat);
      beret.position.set(-0.02, 1.94, -0.01);
      beret.rotation.z = 0.16;
      root.add(beret);
    }
    if (persona.hasApron) {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.08), apronMat);
      apron.position.set(0, 0.85, 0.15);
      root.add(apron);
    }
    if (persona.hasBag) {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.22), bagMat);
      bag.position.set(0.23, 0.96, 0);
      root.add(bag);
    }

    root.position.set(x, 0, z);
    group.add(root);

    npcs.push({
      id: `npc-${i}`,
      name: persona.name,
      role: persona.role,
      root,
      x,
      z,
      yaw: angle,
      speed: 2.1 + (i % 3) * 0.45,
      walkPhase: i * 0.8,
      fleeTimer: 0,
      stunTimer: 0,
      greetTimer: 0,
      talkCooldown: 0,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
    });
  }

  return { group, npcs };
}

export interface BuiltRoadblock {
  id: string;
  name: string;
  root: THREE.Group;
  barriersGroup: THREE.Group;
  pos: THREE.Vector3;
  active: boolean;
  breached: boolean;
}

export function createPoliceRoadblock(
  id: string,
  name: string,
  x: number,
  y: number,
  z: number,
  yaw: number
): BuiltRoadblock {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  root.visible = false;

  const copLeft = createVehicleMesh(`${id}-c1`, 'police', -3.4, 0, 0.6, Math.PI / 2 - 0.35, 'parked');
  const copRight = createVehicleMesh(`${id}-c2`, 'police', 3.4, 0, -0.6, -Math.PI / 2 - 0.35, 'parked');
  root.add(copLeft.root, copRight.root);

  const barriersGroup = new THREE.Group();
  const redBarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  const whiteBarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const orangeConeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 0.35), redBarMat);
  beam.position.set(0, 0.55, 0);
  beam.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 0.38), whiteBarMat);
  stripe.position.set(0, 0.55, 0);
  barriersGroup.add(beam, stripe);

  [-2.1, -0.7, 0.7, 2.1].forEach((cx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 8), orangeConeMat);
    cone.position.set(cx, 0.35, 1.3);
    const flare = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat);
    flare.position.set(cx, 0.78, 1.3);
    barriersGroup.add(cone, flare);
  });

  root.add(barriersGroup);

  return {
    id,
    name,
    root,
    barriersGroup,
    pos: new THREE.Vector3(x, y, z),
    active: false,
    breached: false,
  };
}

export interface BuiltHelicopter {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  beamMesh: THREE.Mesh;
  searchlightDisc: THREE.Mesh;
  strobeRed: THREE.Mesh;
  strobeBlue: THREE.Mesh;
  pos: THREE.Vector3;
  beamPos: THREE.Vector3;
  yaw: number;
  active: boolean;
}

export function createPoliceHelicopter(): BuiltHelicopter {
  const root = new THREE.Group();
  root.visible = false;

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const navyMat = new THREE.MeshPhysicalMaterial({
    color: 0x162b4d,
    roughness: 0.22,
    metalness: 0.42,
    clearcoat: 0.9,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48 });

  // Sculpted Aerodynamic AS350 Écureuil Helicopter Fuselage (ExtrudeGeometry)
  const heliShape = new THREE.Shape();
  heliShape.moveTo(-1.85, -0.5);
  heliShape.quadraticCurveTo(0.2, -0.95, 2.4, -0.52); // lower belly
  heliShape.quadraticCurveTo(2.95, -0.1, 2.35, 0.55); // curved nose
  heliShape.quadraticCurveTo(1.2, 1.05, -0.6, 1.02); // turbine cowling roof
  heliShape.lineTo(-2.15, 0.48); // tail taper
  heliShape.lineTo(-1.85, -0.5);

  const fuselage = new THREE.Mesh(extrudeSideProfile(heliShape, 1.85, 0.18, 0.22), navyMat);
  fuselage.castShadow = true;
  bodyGroup.add(fuselage);

  // Wraparound Tinted Cockpit Bubble
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(0.85, -0.35);
  canopyShape.lineTo(2.42, -0.35);
  canopyShape.quadraticCurveTo(2.86, 0.05, 2.25, 0.54);
  canopyShape.lineTo(0.85, 0.65);
  const canopy = new THREE.Mesh(extrudeSideProfile(canopyShape, 1.72, 0.08, 0.1), GLASS_MAT);
  bodyGroup.add(canopy);

  // Tapered Tail Boom, Vertical Fin & Shrouded Tail Rotor Ring
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 4.3, 12), navyMat);
  tailBoom.rotation.z = Math.PI / 2;
  tailBoom.rotation.y = Math.PI / 2;
  tailBoom.position.set(0, 0.28, -3.7);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.78), whiteMat);
  tailFin.position.set(0, 0.76, -5.75);
  tailFin.rotation.x = -0.18;
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.45), whiteMat);
  hStab.position.set(0, 0.32, -4.9);
  const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 18), navyMat);
  shroud.rotation.y = Math.PI / 2;
  shroud.position.set(0.24, 0.65, -5.75);
  bodyGroup.add(tailBoom, tailFin, hStab, shroud);

  // Police white livery stripe along sides
  [-0.92, 0.92].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 2.8), whiteMat);
    stripe.position.set(sx, 0.02, -0.2);
    bodyGroup.add(stripe);
  });

  // Landing skids with angled support struts
  [-0.98, 0.98].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 8), ALLOY_MAT);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -1.28, 0.35);
    [-0.75, 1.05].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), ALLOY_MAT);
      strut.position.set(sx * 0.82, -0.92, sz);
      strut.rotation.z = sx > 0 ? -0.35 : 0.35;
      bodyGroup.add(strut);
    });
    bodyGroup.add(skid);
  });

  // Nose Searchlight / FLIR Gimbal Turret
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bladeMat);
  gimbal.position.set(0, -0.78, 1.55);
  const gimbalLens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), HEADLIGHT_MAT);
  gimbalLens.position.set(0, -0.98, 1.55);
  bodyGroup.add(gimbal, gimbalLens);

  // Main 3-blade rotor + hub mast
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.24, 0.1);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.35, 10), ALLOY_MAT);
  mast.position.y = -0.14;
  mainRotor.add(mast);
  for (let i = 0; i < 3; i++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.y = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 4.75), bladeMat);
    blade.position.z = 2.38;
    bladePivot.add(blade);
    mainRotor.add(bladePivot);
  }
  bodyGroup.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.24, 0.65, -5.75);
  const tBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.14), bladeMat);
  const tBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 1.32), bladeMat);
  tailRotor.add(tBlade1, tBlade2);
  bodyGroup.add(tailRotor);

  // Strobes
  const strobeRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2b2b })
  );
  strobeRed.position.set(0, 1.56, -5.75);
  const strobeBlue = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  strobeBlue.position.set(0, -0.82, -0.5);
  bodyGroup.add(strobeRed, strobeBlue);

  // Volumetric Searchlight Beam Cone & Ground Disc
  const beamGeo = new THREE.ConeGeometry(8.5, 29, 20, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, -14.5, 1.55);
  root.add(beamMesh);

  const searchlightDisc = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfff2b2,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  searchlightDisc.rotation.x = -Math.PI / 2;
  searchlightDisc.visible = false;

  return {
    root,
    bodyGroup,
    mainRotor,
    tailRotor,
    beamMesh,
    searchlightDisc,
    strobeRed,
    strobeBlue,
    pos: new THREE.Vector3(-120, 28, -120),
    beamPos: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    active: false,
  };
}
