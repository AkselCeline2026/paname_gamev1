import * as THREE from 'three';
import { ENTERABLE_BUILDINGS } from '../data/monuments';
import { EnterableBuildingDefinition } from '../types';
import { ParisMaterials } from './materials';

export interface InteriorHostNpc {
  buildingId: string;
  name: string;
  role: string;
  pos: THREE.Vector3;
  root: THREE.Group;
}

export interface BuiltInteriors {
  group: THREE.Group;
  hosts: InteriorHostNpc[];
  storefrontColliders: { minX: number; maxX: number; minZ: number; maxZ: number }[];
}

export function buildEnterableBuildingsAndInteriors(mats: ParisMaterials): BuiltInteriors {
  const group = new THREE.Group();
  const hosts: InteriorHostNpc[] = [];
  const storefrontColliders: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

  const warmWallMat = new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.85 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ color: 0xc8bca8, roughness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4c2e1e, roughness: 0.55 });
  const zincBarMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cc, roughness: 0.28, metalness: 0.78 });
  const glowPortalMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const serviceRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b897, roughness: 0.7 });

  for (const b of ENTERABLE_BUILDINGS) {
    // 1. Exterior Street Storefront behind b.doorPosition
    const ext = new THREE.Group();
    const dx = Math.sin(b.exteriorFacingYaw);
    const dz = Math.cos(b.exteriorFacingYaw);
    // Place building body 5.2 units behind the door threshold so player stands cleanly on the sidewalk
    const bodyX = b.doorPosition[0] - dx * 5.2;
    const bodyZ = b.doorPosition[2] - dz * 5.2;

    const facade = new THREE.Mesh(new THREE.BoxGeometry(9.6, 9.2, 8.8), mats.haussmannFacade);
    facade.position.set(0, 4.6, 0);
    facade.castShadow = true;
    facade.receiveShadow = true;
    ext.add(facade);

    // Protruding 2nd & 5th floor Haussmann cornices + wrought-iron balcony rails
    const lowCornice = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.28, 9.25), mats.limestone);
    lowCornice.position.set(0, 3.65, 0);
    const highCornice = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.34, 9.35), mats.limestone);
    highCornice.position.set(0, 8.9, 0);
    const upperBalconyRail = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.45, 0.14), mats.wroughtIron);
    upperBalconyRail.position.set(0, 7.6, 4.6);
    ext.add(lowCornice, highCornice, upperBalconyRail);

    // True bevelled Mansard zinc roof + lucarne dormer + terracotta chimneys
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.9, 2.7, 4), mats.zincRoof);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 10.55, 0);
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.8), mats.limestone);
    dormer.position.set(0, 10.2, 4.1);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 0.75), mats.terracottaChimney);
    chimney.position.set(-2.4, 12.1, -1.5);
    ext.add(roof, dormer, chimney);

    const awningMat = new THREE.MeshStandardMaterial({ color: b.accentHex, roughness: 0.7 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 2.2), awningMat);
    awning.position.set(0, 3.1, 4.8);
    awning.rotation.x = 0.24;
    ext.add(awning);

    // Warm lit streetfront doorway & windows
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.9, 0.3), darkWoodMat);
    doorFrame.position.set(0, 1.45, 4.42);
    const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.55), mats.lampGlow);
    doorGlow.position.set(0, 1.32, 4.59);
    ext.add(doorFrame, doorGlow);

    [-2.8, 2.8].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), mats.lampGlow);
      win.position.set(wx, 1.85, 4.45);
      ext.add(win);
    });

    ext.position.set(bodyX, b.doorPosition[1], bodyZ);
    ext.rotation.y = b.exteriorFacingYaw;
    group.add(ext);

    // Doorway threshold ring right at b.doorPosition
    const doorRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.65, 28), glowPortalMat);
    doorRing.rotation.x = -Math.PI / 2;
    doorRing.position.set(b.doorPosition[0], b.doorPosition[1] + 0.08, b.doorPosition[2]);
    group.add(doorRing);

    // Register exterior collider around facade body (leaving doorPosition clear)
    storefrontColliders.push({
      minX: bodyX - 4.7,
      maxX: bodyX + 4.7,
      minZ: bodyZ - 4.7,
      maxZ: bodyZ + 4.7,
    });

    // 2. Full 3D Interior Room at b.interiorCenter
    const [cx, cy, cz] = b.interiorCenter;
    const room = new THREE.Group();
    room.position.set(cx, cy, cz);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 14), tileFloorMat);
    floor.position.set(0, -0.1, 0);
    floor.receiveShadow = true;
    room.add(floor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 14), darkWoodMat);
    ceiling.position.set(0, 5.2, 0);
    room.add(ceiling);

    // Walls (North, West, East, South with doorway gap)
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.35), warmWallMat);
    wallN.position.set(0, 2.6, -7);
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 14), warmWallMat);
    wallW.position.set(-8, 2.6, 0);
    const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 14), warmWallMat);
    wallE.position.set(8, 2.6, 0);
    const wallSL = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 0.35), warmWallMat);
    wallSL.position.set(-4.8, 2.6, 7);
    const wallSR = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 0.35), warmWallMat);
    wallSR.position.set(4.8, 2.6, 7);
    room.add(wallN, wallW, wallE, wallSL, wallSR);

    // Interior Exit Door Portal at local (0, 0, 5.6)
    const exitDoorMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), mats.lampGlow);
    exitDoorMesh.position.set(0, 1.7, 6.78);
    exitDoorMesh.rotation.y = Math.PI;
    const exitRing = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.55, 28), glowPortalMat);
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(0, 0.05, 5.6);
    room.add(exitDoorMesh, exitRing);

    // Counter / Bar / Gallery Reception Desk at local (0, 0, -4.0)
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.15, 1.4),
      b.category === 'bistrot' ? zincBarMat : darkWoodMat
    );
    counter.position.set(0, 0.58, -4.0);
    room.add(counter);

    // Service trigger ring in front of the counter at local (0, 0, -2.2)
    const srvRing = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 28), serviceRingMat);
    srvRing.rotation.x = -Math.PI / 2;
    srvRing.position.set(0, 0.05, -2.2);
    room.add(srvRing);

    // Bistro tables / art pedestals
    const decorMat = new THREE.MeshStandardMaterial({ color: b.accentHex, roughness: 0.72 });
    [
      [-5.2, -1.2],
      [-5.2, 2.6],
      [5.2, -1.2],
      [5.2, 2.6],
    ].forEach(([tx, tz]) => {
      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 14), darkWoodMat);
      tableTop.position.set(tx, 0.85, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.85, 8), zincBarMat);
      leg.position.set(tx, 0.42, tz);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 0.65), decorMat);
      seat.position.set(tx + (tx < 0 ? 1.1 : -1.1), 0.24, tz);
      room.add(tableTop, leg, seat);
    });

    // Wall Art / Mirrors
    [-3.6, 0, 3.6].forEach((ax) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.12), mats.brushedGold);
      frame.position.set(ax, 2.9, -6.78);
      const canvas = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.14), decorMat);
      canvas.position.set(ax, 2.9, -6.76);
      room.add(frame, canvas);
    });

    // Warm Chandelier + PointLight
    const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mats.lampGlow);
    lampShade.position.set(0, 4.3, -0.5);
    const roomLight = new THREE.PointLight(0xffdca8, 34, 24, 1.6);
    roomLight.position.set(0, 4.1, -0.5);
    room.add(lampShade, roomLight);

    // Host NPC standing behind the counter at local (0, 0, -5.4)
    const hostRoot = new THREE.Group();
    const hostCoat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.9, 8), decorMat);
    hostCoat.position.y = 1.15;
    const hostHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skinMat);
    hostHead.position.y = 1.78;
    const hostLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.72, 8), darkWoodMat);
    hostLegs.position.y = 0.36;
    hostRoot.add(hostCoat, hostHead, hostLegs);
    hostRoot.position.set(0, 0, -5.3);
    room.add(hostRoot);

    group.add(room);

    hosts.push({
      buildingId: b.id,
      name: b.hostName,
      role: b.hostRole,
      pos: new THREE.Vector3(cx, cy, cz - 2.2),
      root: hostRoot,
    });
  }

  return { group, hosts, storefrontColliders };
}

export function getBuildingAtDoor(
  x: number,
  z: number
): EnterableBuildingDefinition | null {
  for (const b of ENTERABLE_BUILDINGS) {
    const d = Math.hypot(x - b.doorPosition[0], z - b.doorPosition[2]);
    if (d < 3.2) return b;
  }
  return null;
}
