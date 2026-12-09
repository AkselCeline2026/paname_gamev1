import * as THREE from 'three';

export interface DisposeStats {
  disposedGeometries: number;
  disposedMaterials: number;
  disposedTextures: number;
}

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'envMap',
] as const;

export function markShared<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(
  asset: T
): T {
  asset.userData.shared = true;
  return asset;
}

function disposeSingleMaterial(
  mat: THREE.Material,
  seenMaterials: Set<THREE.Material>,
  seenTextures: Set<THREE.Texture>,
  includeShared: boolean
): { mats: number; textures: number } {
  if (seenMaterials.has(mat)) return { mats: 0, textures: 0 };
  if (!includeShared && mat.userData?.shared) return { mats: 0, textures: 0 };
  seenMaterials.add(mat);

  let textures = 0;
  const record = mat as unknown as Record<string, unknown>;
  for (const slot of TEXTURE_SLOTS) {
    const tex = record[slot];
    if (tex instanceof THREE.Texture && !seenTextures.has(tex)) {
      if (includeShared || !tex.userData?.shared) {
        seenTextures.add(tex);
        tex.dispose();
        textures++;
      }
    }
  }

  mat.dispose();
  return { mats: 1, textures };
}

/**
 * Detaches an Object3D from its parent and disposes its geometries, materials,
 * and textures. Module-level shared assets (marked via `markShared`) are
 * preserved unless `includeShared` is true (e.g. full engine teardown).
 */
export function disposeObject3D(root: THREE.Object3D, includeShared = false): DisposeStats {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();
  let disposedGeometries = 0;
  let disposedMaterials = 0;
  let disposedTextures = 0;

  root.traverse((obj) => {
    const renderable = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (renderable.geometry && !seenGeos.has(renderable.geometry)) {
      if (includeShared || !renderable.geometry.userData?.shared) {
        seenGeos.add(renderable.geometry);
        renderable.geometry.dispose();
        disposedGeometries++;
      }
    }

    if (renderable.material) {
      const mats = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material];
      for (const m of mats) {
        const res = disposeSingleMaterial(m, seenMats, seenTextures, includeShared);
        disposedMaterials += res.mats;
        disposedTextures += res.textures;
      }
    }
  });

  root.removeFromParent();
  return { disposedGeometries, disposedMaterials, disposedTextures };
}
