import * as THREE from 'three';
import { MONUMENT_BY_ID } from '../data/monuments';
import { CameraMode, EnterableBuildingDefinition, MonumentId, TimeOfDay } from '../types';
import { ParisMaterials } from './materials';
import { groundHeightAt } from './terrain';

export interface TimePreset {
  zenithColor: THREE.Color;
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  sunColor: THREE.Color;
  sunHaloColor: THREE.Color;
  sunIntensity: number;
  sunPos: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  nightFactor: number;
  exposure: number;
}

export const TIME_PRESETS: Record<TimeOfDay, TimePreset> = {
  morning: {
    zenithColor: new THREE.Color(0x4b87c9),
    skyColor: new THREE.Color(0xc5dced),
    fogColor: new THREE.Color(0xcfdde8),
    fogDensity: 0.0032,
    sunColor: new THREE.Color(0xfff1dc),
    sunHaloColor: new THREE.Color(0xfff8e7),
    sunIntensity: 2.15,
    sunPos: new THREE.Vector3(75, 85, 65),
    hemiSky: new THREE.Color(0xbcd6ef),
    hemiGround: new THREE.Color(0x6e6659),
    hemiIntensity: 0.95,
    nightFactor: 0.0,
    exposure: 1.06,
  },
  golden: {
    zenithColor: new THREE.Color(0x4b6ba1),
    skyColor: new THREE.Color(0xebba88),
    fogColor: new THREE.Color(0xdfad7c),
    fogDensity: 0.0034,
    sunColor: new THREE.Color(0xffb45c),
    sunHaloColor: new THREE.Color(0xffd28a),
    sunIntensity: 2.7,
    sunPos: new THREE.Vector3(-120, 46, 55),
    hemiSky: new THREE.Color(0xffd2a1),
    hemiGround: new THREE.Color(0x52463d),
    hemiIntensity: 0.9,
    nightFactor: 0.18,
    exposure: 1.1,
  },
  twilight: {
    zenithColor: new THREE.Color(0x162244),
    skyColor: new THREE.Color(0x635782),
    fogColor: new THREE.Color(0x465178),
    fogDensity: 0.0038,
    sunColor: new THREE.Color(0xff8e63),
    sunHaloColor: new THREE.Color(0xff7f5c),
    sunIntensity: 1.2,
    sunPos: new THREE.Vector3(-135, 20, -40),
    hemiSky: new THREE.Color(0x5b70a3),
    hemiGround: new THREE.Color(0x282a38),
    hemiIntensity: 0.74,
    nightFactor: 0.68,
    exposure: 1.04,
  },
  night: {
    zenithColor: new THREE.Color(0x050914),
    skyColor: new THREE.Color(0x13203d),
    fogColor: new THREE.Color(0x111a2e),
    fogDensity: 0.0042,
    sunColor: new THREE.Color(0x9cb4e8),
    sunHaloColor: new THREE.Color(0x637db8),
    sunIntensity: 0.58,
    sunPos: new THREE.Vector3(60, 95, -50),
    hemiSky: new THREE.Color(0x263963),
    hemiGround: new THREE.Color(0x161822),
    hemiIntensity: 0.58,
    nightFactor: 1.0,
    exposure: 1.06,
  },
};

export interface ParisSkyDome {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunHaloColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uNightFactor: { value: number };
    uTime: { value: number };
  };
}

export function createParisSkyDome(): ParisSkyDome {
  const golden = TIME_PRESETS.golden;
  const uniforms = {
    uZenithColor: { value: golden.zenithColor.clone() },
    uHorizonColor: { value: golden.skyColor.clone() },
    uSunHaloColor: { value: golden.sunHaloColor.clone() },
    uSunDir: { value: golden.sunPos.clone().normalize() },
    uNightFactor: { value: golden.nightFactor },
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunHaloColor;
      uniform vec3 uSunDir;
      uniform float uNightFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Atmospheric Rayleigh-like vertical blend
        float grad = pow(h, 0.52);
        vec3 col = mix(uHorizonColor, uZenithColor, grad);

        // Warm horizon atmospheric scatter band
        float horizonGlow = exp(-abs(dir.y) * 9.0);
        col = mix(col, uHorizonColor * 1.08, horizonGlow * 0.45);

        // Sun / Moon disc & Mie atmospheric scattering halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieGlow = pow(sunDot, 7.0) * (0.42 - uNightFactor * 0.28);
        float tightHalo = pow(sunDot, 48.0) * (0.55 - uNightFactor * 0.35);
        float disc = smoothstep(0.9985, 0.9994, sunDot) * (1.25 - uNightFactor * 0.55);
        col += uSunHaloColor * (mieGlow + tightHalo + disc);

        // Drifting Parisian cirrus clouds in upper hemisphere
        if (dir.y > 0.03) {
          vec2 cloudUv = dir.xz / (dir.y + 0.24) * 1.45 + vec2(uTime * 0.008, uTime * 0.003);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.03, 0.26, dir.y);
          vec3 cloudCol = mix(uHorizonColor * 1.15, uSunHaloColor * 1.18, pow(sunDot, 3.0) * 0.65);
          col = mix(col, cloudCol, cloudMask * (0.42 - uNightFactor * 0.3));
        }

        // Crisp twinkling stars at night
        if (uNightFactor > 0.35 && dir.y > 0.08) {
          vec2 starUv = floor((dir.xz / (dir.y + 0.5)) * 180.0);
          float s = hash21(starUv);
          if (s > 0.992) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.6 + s * 90.0);
            float starAlpha = smoothstep(0.35, 0.9, uNightFactor) * smoothstep(0.08, 0.35, dir.y);
            col += vec3(0.9, 0.94, 1.0) * twinkle * starAlpha * 0.85;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), material);
  mesh.name = 'paris-sky-dome';
  mesh.frustumCulled = false;

  return { mesh, material, uniforms };
}

const _camDesired = new THREE.Vector3();
const _camLookDesired = new THREE.Vector3();
const _shakeVec = new THREE.Vector3();
const _sunDirScratch = new THREE.Vector3();

export interface AtmosphereState {
  currentTimeOfDay: TimeOfDay;
  skyColorCurrent: THREE.Color;
  fogColorCurrent: THREE.Color;
  nightFactorCurrent: number;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  mats: ParisMaterials;
  skyDome?: ParisSkyDome | null;
  cameraPos?: THREE.Vector3;
  eiffelSparkles?: THREE.Points;
  eiffelBeaconLight?: THREE.PointLight;
  eternalFlame?: THREE.Mesh;
}

export function updateAtmosphere(state: AtmosphereState, dt: number, elapsed: number): void {
  const target = TIME_PRESETS[state.currentTimeOfDay];
  const k = 1 - Math.exp(-2.8 * dt);

  state.skyColorCurrent.lerp(target.skyColor, k);
  state.fogColorCurrent.lerp(target.fogColor, k);
  if (state.scene.fog instanceof THREE.FogExp2) {
    state.scene.fog.color.copy(state.fogColorCurrent);
    state.scene.fog.density = THREE.MathUtils.lerp(
      state.scene.fog.density,
      target.fogDensity,
      k
    );
  }

  state.sunLight.color.lerp(target.sunColor, k);
  state.sunLight.intensity = THREE.MathUtils.lerp(
    state.sunLight.intensity,
    target.sunIntensity,
    k
  );

  state.hemiLight.color.lerp(target.hemiSky, k);
  state.hemiLight.groundColor.lerp(target.hemiGround, k);
  state.hemiLight.intensity = THREE.MathUtils.lerp(
    state.hemiLight.intensity,
    target.hemiIntensity,
    k
  );

  state.nightFactorCurrent = THREE.MathUtils.lerp(
    state.nightFactorCurrent,
    target.nightFactor,
    k
  );
  state.mats.setNightFactor(state.nightFactorCurrent);
  state.renderer.toneMappingExposure = THREE.MathUtils.lerp(
    state.renderer.toneMappingExposure,
    target.exposure,
    k
  );

  if (state.skyDome) {
    state.skyDome.uniforms.uZenithColor.value.lerp(target.zenithColor, k);
    state.skyDome.uniforms.uHorizonColor.value.copy(state.skyColorCurrent);
    state.skyDome.uniforms.uSunHaloColor.value.lerp(target.sunHaloColor, k);
    _sunDirScratch.copy(target.sunPos).normalize();
    state.skyDome.uniforms.uSunDir.value.lerp(_sunDirScratch, k).normalize();
    state.skyDome.uniforms.uNightFactor.value = state.nightFactorCurrent;
    state.skyDome.uniforms.uTime.value = elapsed;
    if (state.cameraPos) {
      state.skyDome.mesh.position.copy(state.cameraPos);
    }
  }

  if (state.eiffelSparkles && state.eiffelBeaconLight) {
    const sMat = state.eiffelSparkles.material as THREE.PointsMaterial;
    const shimmer = 0.55 + 0.45 * Math.sin(elapsed * 5.2);
    sMat.opacity = Math.min(1, state.nightFactorCurrent * shimmer);
    state.eiffelBeaconLight.intensity = state.nightFactorCurrent * 28;
  }

  if (state.eternalFlame) {
    const flicker = 0.85 + Math.sin(elapsed * 14) * 0.18 + Math.cos(elapsed * 23) * 0.1;
    state.eternalFlame.scale.set(1, flicker, 1);
  }
}

export function updateTitleCamera(
  camera: THREE.PerspectiveCamera,
  camCurrentPos: THREE.Vector3,
  camCurrentLook: THREE.Vector3,
  dt: number,
  elapsed: number
): void {
  const t = elapsed * 0.085;
  const radius = 108;
  const centerX = -15;
  const centerZ = -8;
  _camDesired.set(
    centerX + Math.cos(t) * radius,
    36 + Math.sin(elapsed * 0.25) * 6,
    centerZ + Math.sin(t) * radius
  );
  _camLookDesired.set(Math.cos(t + 0.5) * 28, 14, Math.sin(t + 0.5) * 24);

  const k = 1 - Math.exp(-3.0 * dt);
  camCurrentPos.lerp(_camDesired, k);
  camCurrentLook.lerp(_camLookDesired, k);
  camera.position.copy(camCurrentPos);
  camera.lookAt(camCurrentLook);
}

export function updateInspectionCamera(
  camera: THREE.PerspectiveCamera,
  camCurrentPos: THREE.Vector3,
  camCurrentLook: THREE.Vector3,
  monumentId: MonumentId,
  orbitAngle: number,
  isDragging: boolean,
  dt: number
): number {
  const m = MONUMENT_BY_ID[monumentId];
  if (!m) return orbitAngle;

  const nextAngle = isDragging ? orbitAngle : orbitAngle + dt * 0.32;
  const dist = Math.hypot(m.inspectOffset[0], m.inspectOffset[2]);
  _camDesired.set(
    m.position[0] + Math.cos(nextAngle) * dist,
    m.position[1] + m.inspectOffset[1],
    m.position[2] + Math.sin(nextAngle) * dist
  );
  _camLookDesired.set(
    m.position[0],
    m.position[1] + (m.id === 'eiffel' ? 24 : 10),
    m.position[2]
  );

  const k = 1 - Math.exp(-5.0 * dt);
  camCurrentPos.lerp(_camDesired, k);
  camCurrentLook.lerp(_camLookDesired, k);
  camera.position.copy(camCurrentPos);
  camera.lookAt(camCurrentLook);
  return nextAngle;
}

export interface GameplayCameraParams {
  camera: THREE.PerspectiveCamera;
  camCurrentPos: THREE.Vector3;
  camCurrentLook: THREE.Vector3;
  focus: THREE.Vector3;
  inVehicle: boolean;
  speedNorm: number;
  nitroActive?: boolean;
  headingRad?: number;
  travelYawRad?: number;
  cameraMode: CameraMode;
  insideBuilding: EnterableBuildingDefinition | null;
  camYaw: number;
  camPitch: number;
  camDistance: number;
  camShake: number;
  dt: number;
}

export function updateGameplayCamera(params: GameplayCameraParams): number {
  const {
    camera,
    camCurrentPos,
    camCurrentLook,
    focus,
    inVehicle,
    speedNorm,
    nitroActive = false,
    headingRad,
    travelYawRad,
    cameraMode,
    insideBuilding,
    camYaw,
    camPitch,
    camDistance,
    dt,
  } = params;
  let { camShake } = params;

  const desiredFov =
    cameraMode === 'aerial' ? 54 : 54 + speedNorm * 11 + (nitroActive ? 4 : 0);
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7, dt);
    camera.updateProjectionMatrix();
  }

  if (insideBuilding) {
    const dist = 7.4;
    const horizDist = Math.cos(camPitch * 0.7) * dist;
    const vertDist = Math.min(3.8, Math.sin(camPitch * 0.7) * dist + 2.2);
    const cx = insideBuilding.interiorCenter[0];
    const cz = insideBuilding.interiorCenter[2];
    _camDesired.set(
      THREE.MathUtils.clamp(focus.x + Math.sin(camYaw) * horizDist, cx - 7.1, cx + 7.1),
      focus.y + vertDist,
      THREE.MathUtils.clamp(focus.z + Math.cos(camYaw) * horizDist, cz - 6.1, cz + 6.1)
    );
    _camLookDesired.set(focus.x, focus.y + 1.8, focus.z);
  } else if (cameraMode === 'aerial') {
    _camDesired.set(
      focus.x + Math.sin(camYaw) * 34,
      focus.y + 38,
      focus.z + Math.cos(camYaw) * 34
    );
    _camLookDesired.set(focus.x, focus.y + 2, focus.z);
  } else {
    const dist = inVehicle
      ? Math.max(11.8, camDistance) + speedNorm * 2.1 + (nitroActive ? 1.1 : 0)
      : camDistance;
    const horizDist = Math.cos(camPitch) * dist;
    const vertDist = Math.sin(camPitch) * dist + (inVehicle ? 2.35 + speedNorm * 0.35 : 2.6);
    _camDesired.set(
      focus.x + Math.sin(camYaw) * horizDist,
      focus.y + vertDist,
      focus.z + Math.cos(camYaw) * horizDist
    );
    const camGround = Math.max(0, groundHeightAt(_camDesired.x, _camDesired.z));
    if (_camDesired.y < camGround + 1.5) {
      _camDesired.y = camGround + 1.5;
    }

    const lookYaw = travelYawRad ?? headingRad ?? camYaw + Math.PI;
    const lookAhead = inVehicle ? speedNorm * 2.8 : 0;
    _camLookDesired.set(
      focus.x + Math.sin(lookYaw) * lookAhead,
      focus.y + (inVehicle ? 1.55 : 2.1),
      focus.z + Math.cos(lookYaw) * lookAhead
    );
  }

  const posDamp = inVehicle && cameraMode === 'third-person' ? 8.5 : 10.0;
  const kPos = 1 - Math.exp(-posDamp * dt);
  const kLook = 1 - Math.exp(-11.5 * dt);
  camCurrentPos.lerp(_camDesired, kPos);
  camCurrentLook.lerp(_camLookDesired, kLook);

  if (camShake > 0.001) {
    camShake = Math.max(0, camShake - dt * 2.5);
    _shakeVec.set(
      (Math.random() - 0.5) * camShake,
      (Math.random() - 0.5) * camShake,
      (Math.random() - 0.5) * camShake
    );
    camera.position.copy(camCurrentPos).add(_shakeVec);
  } else {
    camera.position.copy(camCurrentPos);
  }
  camera.lookAt(camCurrentLook);
  return camShake;
}
