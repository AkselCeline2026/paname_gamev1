import { groundHeightAt, isInSeineWater, WORLD_COLLIDERS } from './terrain';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionResolution {
  x: number;
  z: number;
  hit: boolean;
  normalX: number;
  normalZ: number;
}

export function resolveWorldCollisions(
  nx: number,
  nz: number,
  py: number,
  entityRadius: number,
  prevX: number,
  prevZ: number,
  extraBoxes: BoxCollider[] = []
): CollisionResolution {
  let x = nx;
  let z = nz;
  let hit = false;
  let normalX = 0;
  let normalZ = 0;

  if (isInSeineWater(x, z)) {
    hit = true;
    if (!isInSeineWater(prevX, z)) {
      normalX = prevX < x ? -1 : 1;
      x = prevX;
    } else if (!isInSeineWater(x, prevZ)) {
      normalZ = prevZ < z ? -1 : 1;
      z = prevZ;
    } else {
      normalZ = prevZ < z ? -1 : 1;
      x = prevX;
      z = prevZ;
    }
  }

  const prevGround = groundHeightAt(prevX, prevZ);
  const nextGround = groundHeightAt(x, z);
  if (nextGround - prevGround > 1.35 && py < nextGround - 0.8) {
    hit = true;
    const dx = prevX - x;
    const dz = prevZ - z;
    const d = Math.hypot(dx, dz) || 1;
    normalX += dx / d;
    normalZ += dz / d;
    x = prevX;
    z = prevZ;
  }

  const checkBox = (box: BoxCollider) => {
    const minX = box.minX - entityRadius;
    const maxX = box.maxX + entityRadius;
    const minZ = box.minZ - entityRadius;
    const maxZ = box.maxZ + entityRadius;
    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      hit = true;
      const dLeft = Math.abs(x - minX);
      const dRight = Math.abs(maxX - x);
      const dTop = Math.abs(z - minZ);
      const dBottom = Math.abs(maxZ - z);
      const m = Math.min(dLeft, dRight, dTop, dBottom);
      if (m === dLeft) {
        x = minX;
        normalX -= 1;
      } else if (m === dRight) {
        x = maxX;
        normalX += 1;
      } else if (m === dTop) {
        z = minZ;
        normalZ -= 1;
      } else {
        z = maxZ;
        normalZ += 1;
      }
    }
  };

  for (const box of WORLD_COLLIDERS.boxes) checkBox(box);
  for (const box of extraBoxes) checkBox(box);

  for (const cyl of WORLD_COLLIDERS.cylinders) {
    const dx = x - cyl.x;
    const dz = z - cyl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = cyl.radius + entityRadius;
    if (dist < minDist && dist > 0.0001) {
      hit = true;
      const cxN = dx / dist;
      const czN = dz / dist;
      x = cyl.x + cxN * minDist;
      z = cyl.z + czN * minDist;
      normalX += cxN;
      normalZ += czN;
    }
  }

  const nLen = Math.hypot(normalX, normalZ);
  if (nLen > 0.0001) {
    normalX /= nLen;
    normalZ /= nLen;
  }

  return { x, z, hit, normalX, normalZ };
}
