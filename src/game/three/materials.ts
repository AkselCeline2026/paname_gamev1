import * as THREE from 'three';
import { ParisTextures } from './textures';

export interface ParisMaterials {
  cobble: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  roadMarking: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  whiteTravertine: THREE.MeshStandardMaterial;
  haussmannFacade: THREE.MeshStandardMaterial;
  zincRoof: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  eiffelIron: THREE.MeshStandardMaterial;
  eiffelLattice: THREE.MeshStandardMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  louvreGlass: THREE.MeshPhysicalMaterial;
  steelFrame: THREE.MeshStandardMaterial;
  pinkGranite: THREE.MeshStandardMaterial;
  roseGlass: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  seineWater: THREE.MeshPhysicalMaterial;
  riverBed: THREE.MeshStandardMaterial;
  missionGuide: THREE.MeshBasicMaterial;
  foliage: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  medallionGold: THREE.MeshPhysicalMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  terracottaChimney: THREE.MeshStandardMaterial;
  sidewalkStone: THREE.MeshStandardMaterial;
  waterUniforms: { uTime: { value: number } };
  setNightFactor: (nightFactor: number) => void;
  dispose: () => void;
}

export function createParisMaterials(
  textures: ParisTextures,
  isSoftwareGl: boolean
): ParisMaterials {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  const cobble = reg(
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      bumpMap: textures.cobbleBumpMap,
      bumpScale: 0.08,
      roughnessMap: textures.cobbleRoughnessMap,
      roughness: 0.95,
      metalness: 0.06,
      envMapIntensity: 0.9,
    })
  );

  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltMap,
      roughnessMap: textures.asphaltRoughnessMap,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.06,
      envMapIntensity: 0.85,
    })
  );

  const roadMarking = reg(
    new THREE.MeshStandardMaterial({
      color: 0xedeae0,
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const limestone = reg(
    new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBumpMap,
      bumpScale: 0.055,
      color: 0xe8ddc8,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.85,
    })
  );

  const whiteTravertine = reg(
    new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBumpMap,
      bumpScale: 0.04,
      color: 0xf6f3eb,
      roughness: 0.65,
      metalness: 0.04,
      envMapIntensity: 1.0,
    })
  );

  const haussmannFacade = reg(
    new THREE.MeshStandardMaterial({
      map: textures.haussmannMap,
      bumpMap: textures.haussmannBumpMap,
      bumpScale: 0.085,
      roughnessMap: textures.haussmannRoughnessMap,
      roughness: 1.0,
      emissiveMap: textures.haussmannEmissiveMap,
      emissive: new THREE.Color(0xffb95e),
      emissiveIntensity: 0.0,
      metalness: 0.08,
      envMapIntensity: 1.15,
    })
  );

  const zincRoof = reg(
    new THREE.MeshStandardMaterial({
      map: textures.zincRoofMap,
      bumpMap: textures.zincBumpMap,
      bumpScale: 0.05,
      color: 0xc2ccd4,
      roughness: 0.42,
      metalness: 0.54,
      envMapIntensity: 1.25,
    })
  );

  const slateRoof = reg(
    new THREE.MeshStandardMaterial({
      color: 0x363f48,
      roughness: 0.58,
      metalness: 0.24,
      envMapIntensity: 0.9,
    })
  );

  const eiffelIron = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6b5343,
      roughness: 0.46,
      metalness: 0.64,
      envMapIntensity: 1.1,
    })
  );

  const eiffelLattice = reg(
    new THREE.MeshStandardMaterial({
      map: textures.eiffelLatticeMap,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      roughness: 0.46,
      metalness: 0.65,
    })
  );

  const brushedGold = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4c254,
      roughness: 0.16,
      metalness: 0.95,
      anisotropy: isSoftwareGl ? 0 : 0.8,
      clearcoat: 0.5,
      envMapIntensity: 1.5,
    })
  );

  const louvreGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe8f5,
      roughness: 0.06,
      metalness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.84,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 1.0,
      ior: 1.52,
      thickness: 0.9,
      clearcoat: 1.0,
      envMapIntensity: 1.65,
    })
  );

  const steelFrame = reg(
    new THREE.MeshStandardMaterial({
      color: 0xa6aeb8,
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.35,
    })
  );

  const pinkGranite = reg(
    new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBumpMap,
      bumpScale: 0.03,
      color: 0xc99b88,
      roughness: 0.62,
      metalness: 0.06,
    })
  );

  const roseGlass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.roseWindowMap,
      emissiveMap: textures.roseWindowMap,
      emissive: new THREE.Color(0xffdfa8),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.12,
    })
  );

  const lawn = reg(
    new THREE.MeshStandardMaterial({
      map: textures.lawnMap,
      bumpMap: textures.lawnBumpMap,
      bumpScale: 0.04,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const waterUniforms = { uTime: { value: 0 } };
  const seineWater = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x164a5e,
      roughness: 0.1,
      metalness: 0.18,
      normalMap: textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.68, 0.68),
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.92,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.85,
    })
  );

  seineWater.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(position.x * 0.18 + uTime * 1.4) * 0.06
                        + cos(position.z * 0.25 + uTime * 1.1) * 0.04;`
      );
  };

  const riverBed = reg(
    new THREE.MeshStandardMaterial({
      color: 0x091922,
      roughness: 0.96,
      metalness: 0.02,
    })
  );

  const missionGuide = reg(
    new THREE.MeshBasicMaterial({
      map: textures.guideArrowMap,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const foliage = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4b743f,
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.7,
    })
  );

  const bark = reg(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.stoneBumpMap,
      bumpScale: 0.05,
      color: 0x594637,
      roughness: 0.93,
      metalness: 0.0,
    })
  );

  const lampGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: new THREE.Color(0xffb84d),
      emissiveIntensity: 0.65,
      roughness: 0.18,
    })
  );

  const medallionGold = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd25a,
      emissive: new THREE.Color(0xc98312),
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.85,
      envMapIntensity: 1.5,
    })
  );

  const wroughtIron = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1b2026,
      roughness: 0.38,
      metalness: 0.76,
      envMapIntensity: 1.1,
    })
  );

  const terracottaChimney = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb56747,
      roughness: 0.84,
      metalness: 0.04,
    })
  );

  const sidewalkStone = reg(
    new THREE.MeshStandardMaterial({
      map: textures.stoneMap,
      bumpMap: textures.stoneBumpMap,
      bumpScale: 0.03,
      color: 0xa6a095,
      roughness: 0.84,
      metalness: 0.04,
    })
  );

  const setNightFactor = (nightFactor: number) => {
    haussmannFacade.emissiveIntensity = THREE.MathUtils.lerp(0.05, 1.35, nightFactor);
    lampGlow.emissiveIntensity = THREE.MathUtils.lerp(0.45, 3.2, nightFactor);
    roseGlass.emissiveIntensity = THREE.MathUtils.lerp(0.35, 1.9, nightFactor);
  };

  return {
    cobble,
    asphalt,
    roadMarking,
    limestone,
    whiteTravertine,
    haussmannFacade,
    zincRoof,
    slateRoof,
    eiffelIron,
    eiffelLattice,
    brushedGold,
    louvreGlass,
    steelFrame,
    pinkGranite,
    roseGlass,
    lawn,
    seineWater,
    riverBed,
    missionGuide,
    foliage,
    bark,
    lampGlow,
    medallionGold,
    wroughtIron,
    terracottaChimney,
    sidewalkStone,
    waterUniforms,
    setNightFactor,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
