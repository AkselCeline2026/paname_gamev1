import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SoundEngine } from '../audio/soundEngine';
import {
  FANFARE_PASSIONS_LINES,
  MEDALLIONS,
  METRO_STATIONS,
  MISSIONS,
  MONUMENTS,
  MONUMENT_BY_ID,
  RADIO_SATIRE_LINES,
  ROADBLOCK_SPOTS,
  VELIB_STATIONS,
} from '../data/monuments';
import {
  GARAGE_CATALOG,
  loadGarageSave,
  saveGarageData,
} from '../data/persistence';
import {
  ActiveDialogState,
  CameraMode,
  DialogOption,
  EnterableBuildingDefinition,
  GamePhase,
  GarageSaveData,
  GarageVehicleKind,
  HudSnapshot,
  IntroCompletionSummary,
  MetroStationDefinition,
  MissionResultSummary,
  MonumentId,
  RadioStationId,
  SceneStatus,
  TimeOfDay,
  VehicleKind,
} from '../types';
import {
  createParisSkyDome,
  ParisSkyDome,
  TIME_PRESETS,
  updateAtmosphere,
  updateGameplayCamera,
  updateInspectionCamera,
  updateTitleCamera,
} from './cameraRig';
import { buildParisCity, CityBuildResult } from './cityBuilder';
import { BoxCollider, resolveWorldCollisions } from './collisionSystem';
import { disposeObject3D, markShared } from './disposeUtils';
import {
  buildEnterableBuildingsAndInteriors,
  BuiltInteriors,
  getBuildingAtDoor,
} from './interiorsBuilder';
import { createParisMaterials, ParisMaterials } from './materials';
import { buildMinimapBlips } from './minimapBuilder';
import {
  computeActiveMissionLabel,
  MissionRuntimeState,
  updateWantedAndMissionsState,
} from './missionChallengeSystem';
import {
  createMissionGuide,
  MissionGuideController,
  resolveMissionGuideTarget,
} from './missionGuide';
import {
  buildArcDeTriomphe,
  buildConcorde,
  buildEiffelTower,
  buildLouvre,
  buildNotreDame,
  buildPlaceDeLaRepublique,
  buildSacreCoeur,
} from './monumentsBuilder';
import { buildPlayerCharacter, PlayerRig } from './playerBuilder';
import {
  computeVehicleExitPosition,
  DrivingRuntimeState,
  OnFootState,
  TouchInputState,
  updateDrivenVehicleState,
  updateOnFootPlayer,
  updateParisPedestrians,
} from './playerVehicleController';
import {
  resetTacticalPursuit,
  spawnPoliceBackupUnit,
  updateRoadblocksAndHelicopter,
  updateTrafficAndPursuitVehicles,
} from './policeAiSystem';
import { groundHeightAt, resolveDistrictName, seineCenterZ } from './terrain';
import { createParisTextures, ParisTextures } from './textures';
import {
  buildStuntRampsAndGarages,
  BuiltHelicopter,
  BuiltRoadblock,
  BuiltVehicle,
  createPoliceHelicopter,
  createPoliceRoadblock,
  createVehicleMesh,
  PedestrianNpc,
  spawnParisPedestrians,
} from './vehiclesBuilder';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
}

const _dummy = new THREE.Object3D();

export interface ParisEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMonumentDiscovered: (monumentId: MonumentId) => void;
  onMedallionCollected: (medallionId: string, totalCollected: number) => void;
  onToast: (message: string) => void;
  onInteractMonument: (monumentId: MonumentId) => void;
  onToggleCodex: () => void;
  onToggleGarage: () => void;
  onTogglePause: () => void;
  onToggleHud: () => void;
  onToggleMute: () => void;
}

export class ParisEngine {
  private container: HTMLElement;
  private callbacks: ParisEngineCallbacks;
  private sound: SoundEngine;

  private renderer: THREE.WebGLRenderer | null = null;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private composerTarget: THREE.WebGLRenderTarget | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private isSoftwareGl = false;
  private webglReady = false;
  private sceneStatus: SceneStatus = 'loading';
  private webglErrorMessage: string | null = null;

  private textures: ParisTextures | null = null;
  private mats: ParisMaterials | null = null;
  private city: CityBuildResult | null = null;
  private player: PlayerRig | null = null;
  private skyDome: ParisSkyDome | null = null;

  private sunLight!: THREE.DirectionalLight;
  private sunDirOffset = TIME_PRESETS.golden.sunPos.clone();
  private shadowFrustumHalf = 132;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private eiffelSparkles?: THREE.Points;
  private eiffelBeaconLight?: THREE.PointLight;
  private eternalFlame?: THREE.Mesh;

  // Entities
  private vehicles: BuiltVehicle[] = [];
  private roadblocks: BuiltRoadblock[] = [];
  private helicopter: BuiltHelicopter | null = null;
  private npcs: PedestrianNpc[] = [];
  private interiors: BuiltInteriors | null = null;
  private republiqueAnimate: ((elapsed: number) => void) | null = null;
  private republiqueChantLine: string | null = null;
  private fanfareHeadlineIdx = 0;
  private worldObstacleColliders: BoxCollider[] = [];
  private missionStartMarkers = new Map<string, THREE.Mesh>();
  private activeCheckpointMesh: THREE.Mesh | null = null;
  private missionGuide: MissionGuideController | null = null;

  // Enterable buildings & RPG state
  private insideBuilding: EnterableBuildingDefinition | null = null;
  private nearbyBuilding: EnterableBuildingDefinition | null = null;
  private nearbyBuildingAction: 'enter' | 'exit' | 'service' | null = null;
  private nearbyNpc: PedestrianNpc | null = null;
  private activeDialog: ActiveDialogState | null = null;
  private chatterState = { text: null as string | null, timer: 0, idx: 0 };
  private punchCooldown = 0;
  private galleryPayoutCooldown = 0;

  // Atmospheric state
  private currentTimeOfDay: TimeOfDay = 'golden';
  private skyColorCurrent = new THREE.Color(0xe6b685);
  private fogColorCurrent = new THREE.Color(0xdfad7c);
  private nightFactorCurrent = 0.18;

  // Game & player state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'third-person';
  private inspectingMonumentId: MonumentId | null = null;
  private inspectOrbitAngle = 0;

  private footState: OnFootState = {
    playerPos: new THREE.Vector3(-88, 0, 86),
    playerVel: new THREE.Vector3(),
    playerYaw: Math.PI,
    isGrounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
  };
  private playerHealth = 100;

  // Driving, Nitro, Drift & Radars
  private activeVehicle: BuiltVehicle | null = null;
  private lastVehicleKind: VehicleKind | null = null;
  private nearbyVehicle: BuiltVehicle | null = null;
  private radarFlashes = new Map<string, THREE.Mesh>();
  private radarFlashTimers = new Map<string, number>();
  private radarCooldowns = new Map<string, number>();
  private nearMissCooldowns = new Map<string, number>();
  private spokenNpcIds = new Set<string>();
  private drvState: DrivingRuntimeState = {
    nitroCharge: 1.0,
    nitroActive: false,
    nitroWasActive: false,
    driftComboScore: 0,
    driftActive: false,
    driftSlipAngle: 0,
    isBraking: false,
    comboMultiplier: 1,
    comboTimer: 0,
    surfaceType: 'asphalt',
    challengeJumps: 0,
    challengeRadars: 0,
    challengeDriftScore: 0,
    vehicleAirTimer: 0,
    stuntCooldown: 0,
    garageCooldown: 0,
    wantedStars: 0,
    wantedEvadeTimer: 0,
    camYaw: 0,
  };
  private touchKeys: TouchInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    brake: false,
    nitro: false,
  };

  // Wanted, Economy & Missions
  private garageSave: GarageSaveData = loadGarageSave();
  private cash = this.garageSave.cash;
  private policeSpawnTimer = 0;
  private bustedReason: 'arrested' | 'wrecked' | null = null;
  private pinnedTimer = 0;
  private inHeliSpotlight = false;
  private stealthEvading = false;
  private fragileShockAlertTimer = 0;
  private secondWindUsedInRun = false;

  private activeMissionId: string | null = null;
  private activeMissionStepIndex = 0;
  private activeMissionTimer = 0;
  private challengeEvadeClock = 0;
  private nearbyMissionId: string | null = null;
  private nearbyMetro: MetroStationDefinition | null = null;
  private suggestGarageUpgrade = false;
  private introCompletionSummary: IntroCompletionSummary | null = null;
  private missionResultSummary: MissionResultSummary | null = null;

  // Persistent Progression Sets (hydrated from garageSave.progress)
  private discovered = new Set<MonumentId>(this.garageSave.progress.discoveredMonuments);
  private collected = new Set<string>(this.garageSave.progress.collectedMedallions);
  private solvedQuizzes = new Set<MonumentId>(this.garageSave.progress.solvedQuizzes);
  private completedMissions = new Set<string>(this.garageSave.progress.completedMissions);
  private nearbyMonumentId: MonumentId | null = null;

  // Radio Parisienne
  private radioStation: RadioStationId = 'frenchtouch';
  private radioHeadline: string | null = null;
  private radioHeadlineTimer = 0;
  private radioHeadlineIdx = 0;

  // Camera
  private camPitch = 0.28;
  private camDistance = 13.5;
  private camCurrentPos = new THREE.Vector3(-88, 9, 102);
  private camCurrentLook = new THREE.Vector3(-88, 8, 56);
  private camShake = 0;
  private hitstopTimer = 0;

  // Input
  private heldKeys = new Set<string>();
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerDownTime = 0;

  // Pooled particles
  private particleMesh: THREE.InstancedMesh | null = null;
  private particles: ParticleSlot[] = [];

  private frameId = 0;
  private clock = new THREE.Clock();
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    callbacks: ParisEngineCallbacks
  ) {
    this.container = container;
    this.sound = sound;
    this.callbacks = callbacks;

    this.initRendererAndScene();
    if (!this.webglReady) {
      this.sceneStatus = 'unavailable';
      this.emitHudSnapshot(
        this.webglErrorMessage ?? 'WebGL n’est pas disponible sur ce navigateur.'
      );
      return;
    }

    this.sceneStatus = 'ready';
    this.bindEvents();
    this.sound.setRadioStation(this.radioStation);
    this.emitHudSnapshot();
    this.clock.start();
    this.tick();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene() {
    this.sceneStatus = 'loading';
    this.isSoftwareGl = this.detectSoftwareGl();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });

      const width = Math.max(1, this.container.clientWidth);
      const height = Math.max(1, this.container.clientHeight);
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
      );
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = TIME_PRESETS.golden.exposure;
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      const preset = TIME_PRESETS[this.currentTimeOfDay];
      this.skyColorCurrent.copy(preset.skyColor);
      this.fogColorCurrent.copy(preset.fogColor);
      this.scene.background = this.skyColorCurrent;
      this.scene.fog = new THREE.FogExp2(this.fogColorCurrent.getHex(), preset.fogDensity);

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      this.camera = new THREE.PerspectiveCamera(54, width / height, 0.3, 620);
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);

      // Procedural Atmospheric Sky Dome
      this.skyDome = createParisSkyDome();
      this.skyDome.mesh.position.copy(this.camCurrentPos);
      this.scene.add(this.skyDome.mesh);

      // 3-Point Lighting
      this.hemiLight = new THREE.HemisphereLight(
        preset.hemiSky,
        preset.hemiGround,
        preset.hemiIntensity
      );
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
      this.sunDirOffset.copy(preset.sunPos);
      this.sunLight.position.copy(preset.sunPos);
      this.sunLight.castShadow = !this.isSoftwareGl;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 360;
      const d = this.shadowFrustumHalf;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.00045;
      this.sunLight.shadow.normalBias = 0.025;
      this.sunLight.shadow.radius = 2.6;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      this.rimLight = new THREE.DirectionalLight(0x8bb6f2, 0.52);
      this.rimLight.position.set(110, 45, -120);
      this.scene.add(this.rimLight);

      // GPU Post-Processing (HDR Multisampled Bloom + ACES OutputPass)
      if (!this.isSoftwareGl) {
        const gl = this.renderer.getContext();
        const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
        const pr = this.renderer.getPixelRatio();
        this.composerTarget = new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(width * pr)),
          Math.max(1, Math.floor(height * pr)),
          {
            type: THREE.HalfFloatType,
            samples: isWebGL2 ? 4 : 0,
          }
        );
        this.composer = new EffectComposer(this.renderer, this.composerTarget);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(
          new THREE.Vector2(width, height),
          0.22,
          0.45,
          0.92
        );
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
      }

      // Textures & Materials
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.textures = createParisTextures(maxAniso);
      this.mats = createParisMaterials(this.textures, this.isSoftwareGl);
      this.mats.setNightFactor(preset.nightFactor);

      // Cityscape
      this.city = buildParisCity(this.mats);
      this.scene.add(this.city.group);
      this.applyPersistedWorldStateToMeshes();

      // 6 Monuments
      const eiffelBuilt = buildEiffelTower(this.mats);
      eiffelBuilt.group.position.set(-88, 0, 56);
      this.eiffelSparkles = eiffelBuilt.sparkles;
      this.eiffelBeaconLight = eiffelBuilt.beaconLight;
      this.scene.add(eiffelBuilt.group);

      const arcBuilt = buildArcDeTriomphe(this.mats);
      arcBuilt.group.position.set(-95, 0, -68);
      this.eternalFlame = arcBuilt.flame;
      this.scene.add(arcBuilt.group);

      const concordeBuilt = buildConcorde(this.mats);
      concordeBuilt.position.set(-26, 0, -24);
      this.scene.add(concordeBuilt);

      const louvreBuilt = buildLouvre(this.mats);
      louvreBuilt.position.set(36, 0, -34);
      this.scene.add(louvreBuilt);

      const ndBuilt = buildNotreDame(this.mats);
      ndBuilt.position.set(86, 0, 12);
      this.scene.add(ndBuilt);

      const scBuilt = buildSacreCoeur(this.mats);
      scBuilt.position.set(56, 8.5, -108);
      this.scene.add(scBuilt);

      const repBuilt = buildPlaceDeLaRepublique(this.mats, maxAniso);
      repBuilt.group.position.set(118, 0, -58);
      this.republiqueAnimate = repBuilt.animate;
      this.scene.add(repBuilt.group);

      // Stunt Ramps, Garages, Radars, Roadworks, Terraces, Metro & Vélib'
      const extras = buildStuntRampsAndGarages();
      this.radarFlashes = extras.radarFlashes;
      this.scene.add(extras.group);

      // Enterable Parisian Storefronts & 3D Interiors
      this.interiors = buildEnterableBuildingsAndInteriors(this.mats);
      this.scene.add(this.interiors.group);

      this.worldObstacleColliders = [
        ...(this.city?.buildingColliders ?? []),
        ...(this.interiors?.storefrontColliders ?? []),
      ];

      // Mission Start Beacons + Active Checkpoint Column
      const beaconGeo = markShared(new THREE.CylinderGeometry(1.6, 1.6, 5.5, 20, 1, true));
      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      for (const m of MISSIONS) {
        const b = new THREE.Mesh(beaconGeo, beaconMat.clone());
        b.position.set(m.startPos[0], 2.75, m.startPos[2]);
        this.scene.add(b);
        this.missionStartMarkers.set(m.id, b);
      }
      beaconMat.dispose();

      this.activeCheckpointMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.2, 18, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.activeCheckpointMesh.visible = false;
      this.scene.add(this.activeCheckpointMesh);

      this.missionGuide = createMissionGuide(this.mats, this.textures.guideArrowMap);
      this.scene.add(this.missionGuide.mesh);

      this.spawnInitialVehicles();

      this.roadblocks = ROADBLOCK_SPOTS.map((spot) => {
        const rb = createPoliceRoadblock(
          spot.id,
          spot.name,
          spot.position[0],
          Math.max(0, groundHeightAt(spot.position[0], spot.position[2])),
          spot.position[2],
          spot.yaw
        );
        this.scene?.add(rb.root);
        return rb;
      });
      this.helicopter = createPoliceHelicopter();
      this.scene.add(this.helicopter.root);
      this.scene.add(this.helicopter.searchlightDisc);

      const pedGroup = spawnParisPedestrians(26);
      this.npcs = pedGroup.npcs;
      this.scene.add(pedGroup.group);

      this.player = buildPlayerCharacter();
      this.player.root.position.copy(this.footState.playerPos);
      this.player.root.rotation.y = this.footState.playerYaw;
      this.scene.add(this.player.root);

      // Particle Pool
      const pCount = 110;
      const pGeo = new THREE.OctahedronGeometry(0.2, 0);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
      this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
      this.particleMesh.frustumCulled = false;
      for (let i = 0; i < pCount; i++) {
        this.particles.push({
          active: false,
          life: 0,
          maxLife: 1,
          pos: new THREE.Vector3(0, -50, 0),
          vel: new THREE.Vector3(),
          color: new THREE.Color(0xffd25a),
        });
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        this.particleMesh.setColorAt(i, this.particles[i].color);
      }
      this.particleMesh.instanceMatrix.needsUpdate = true;
      this.scene.add(this.particleMesh);

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }
      this.webglReady = true;
      this.sceneStatus = 'ready';
      this.webglErrorMessage = null;
    } catch {
      this.webglReady = false;
      this.sceneStatus = 'unavailable';
      this.webglErrorMessage = 'WebGL n’est pas disponible sur ce navigateur (rendu 3D désactivé).';
      this.cleanupFailedInit();
    }
  }

  private cleanupFailedInit() {
    if (this.scene) {
      disposeObject3D(this.scene, true);
      this.scene.environment?.dispose();
      this.scene = null;
    }
    this.mats?.dispose();
    this.textures?.dispose();
    if (this.renderer) {
      if (this.renderer.domElement.parentElement === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  private applyPersistedWorldStateToMeshes() {
    if (!this.city) return;
    this.city.medallionMeshes.forEach((mesh, id) => {
      mesh.visible = !this.collected.has(id);
    });
    this.city.discoveryRings.forEach((ring, id) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (this.discovered.has(id as MonumentId)) {
        mat.color.setHex(0x63d49b);
        mat.opacity = 0.55;
      } else {
        mat.color.setHex(0xe7b85a);
        mat.opacity = 0.35;
      }
    });
  }

  private persistProgress() {
    this.garageSave.progress = {
      discoveredMonuments: Array.from(this.discovered),
      collectedMedallions: Array.from(this.collected),
      solvedQuizzes: Array.from(this.solvedQuizzes),
      completedMissions: Array.from(this.completedMissions),
    };
    saveGarageData(this.garageSave);
  }

  private spawnInitialVehicles() {
    if (!this.scene) return;
    for (const v of this.vehicles) {
      disposeObject3D(v.root, false);
    }
    this.vehicles = [];

    const initialSpawns: {
      kind: VehicleKind;
      x: number;
      z: number;
      yaw: number;
      mode: 'parked' | 'cruise';
      lane?: number;
      dir?: 1 | -1;
      axis?: 'x' | 'z';
    }[] = [
      { kind: 'scooter', x: -88, z: 79, yaw: Math.PI, mode: 'parked' },
      { kind: 'sport', x: -79, z: 84, yaw: Math.PI, mode: 'parked' },
      { kind: 'van', x: -74, z: 76, yaw: Math.PI, mode: 'parked' },
      { kind: 'vtc', x: -98, z: 68, yaw: 0.4, mode: 'parked' },
      { kind: 'taxi', x: -96, z: 78, yaw: 0, mode: 'parked' },
      { kind: 'vintage2cv', x: -34, z: -20, yaw: Math.PI / 2, mode: 'parked' },
      { kind: 'scooter', x: -16, z: -28, yaw: 0, mode: 'parked' },
      { kind: 'sedan', x: 24, z: -30, yaw: -Math.PI / 2, mode: 'parked' },
      { kind: 'sport', x: -84, z: -56, yaw: 0.5, mode: 'parked' },
      { kind: 'vintage2cv', x: 64, z: 8, yaw: Math.PI, mode: 'parked' },
      { kind: 'scooter', x: 52, z: -66, yaw: 0.3, mode: 'parked' },
      { kind: 'taxi', x: 56, z: -64, yaw: 0, mode: 'parked' },
      { kind: 'van', x: 30, z: -68, yaw: Math.PI / 2, mode: 'parked' },
      { kind: 'boat', x: -80, z: 16.5, yaw: Math.PI / 2, mode: 'parked' },
      { kind: 'boat', x: -30, z: 15.0, yaw: Math.PI / 2, mode: 'parked' },
      { kind: 'taxi', x: -50, z: -56, yaw: Math.PI / 2, mode: 'cruise', lane: -56, dir: 1 },
      { kind: 'vtc', x: -32, z: -56, yaw: Math.PI / 2, mode: 'cruise', lane: -56, dir: 1 },
      { kind: 'van', x: -12, z: -56, yaw: Math.PI / 2, mode: 'cruise', lane: -56, dir: 1 },
      { kind: 'sedan', x: 20, z: -60, yaw: -Math.PI / 2, mode: 'cruise', lane: -60, dir: -1 },
      { kind: 'vintage2cv', x: 75, z: -56, yaw: Math.PI / 2, mode: 'cruise', lane: -56, dir: 1 },
      { kind: 'police', x: -10, z: -60, yaw: -Math.PI / 2, mode: 'cruise', lane: -60, dir: -1 },
      { kind: 'undercover', x: -72, z: -56, yaw: Math.PI / 2, mode: 'cruise', lane: -56, dir: 1 },
      { kind: 'undercover', x: 52, z: -60, yaw: -Math.PI / 2, mode: 'cruise', lane: -60, dir: -1 },
      { kind: 'taxi', x: -40, z: -38, yaw: 0, mode: 'cruise', lane: -40, dir: 1, axis: 'z' },
      { kind: 'sedan', x: -40, z: 34, yaw: Math.PI, mode: 'cruise', lane: -40, dir: -1, axis: 'z' },
      { kind: 'vtc', x: 16, z: -26, yaw: 0, mode: 'cruise', lane: 16, dir: 1, axis: 'z' },
      { kind: 'vintage2cv', x: 16, z: 42, yaw: Math.PI, mode: 'cruise', lane: 16, dir: -1, axis: 'z' },
      { kind: 'taxi', x: -58, z: 27, yaw: Math.PI / 2, mode: 'cruise', lane: 27, dir: 1, axis: 'x' },
      { kind: 'van', x: 46, z: -18, yaw: -Math.PI / 2, mode: 'cruise', lane: -18, dir: -1, axis: 'x' },
      { kind: 'sedan', x: -42, z: 64, yaw: Math.PI / 2, mode: 'cruise', lane: 64, dir: 1, axis: 'x' },
      { kind: 'vtc', x: 24, z: 64, yaw: -Math.PI / 2, mode: 'cruise', lane: 64, dir: -1, axis: 'x' },
      { kind: 'vintage2cv', x: 62, z: -34, yaw: 0, mode: 'cruise', lane: 62, dir: 1, axis: 'z' },
      { kind: 'taxi', x: 62, z: 42, yaw: Math.PI, mode: 'cruise', lane: 62, dir: -1, axis: 'z' },
    ];

    initialSpawns.forEach((s, idx) => {
      const y = s.kind === 'boat' ? -1.42 : Math.max(0, groundHeightAt(s.x, s.z));
      const v = createVehicleMesh(
        `veh-${idx}`,
        s.kind,
        s.x,
        y,
        s.z,
        s.yaw,
        s.mode,
        s.lane ?? -56,
        s.dir ?? 1,
        undefined,
        s.axis ?? 'x'
      );
      this.scene?.add(v.root);
      this.vehicles.push(v);
    });

    VELIB_STATIONS.forEach((vs, idx) => {
      const bx = vs.position[0] + Math.sin(vs.yaw) * 1.4;
      const bz = vs.position[2] + Math.cos(vs.yaw) * 1.4;
      const by = Math.max(0, groundHeightAt(bx, bz));
      const bike = createVehicleMesh(`velib-${idx}`, 'bike', bx, by, bz, vs.yaw, 'parked');
      this.scene?.add(bike.root);
      this.vehicles.push(bike);
    });
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.addEventListener('pointerdown', this.onPointerDown);
      window.addEventListener('pointermove', this.onPointerMove);
      window.addEventListener('pointerup', this.onPointerUp);
      dom.addEventListener('wheel', this.onWheel, { passive: true });
      dom.addEventListener('webglcontextlost', this.onContextLost);
      dom.addEventListener('webglcontextrestored', this.onContextRestored);
    }
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.sceneStatus = 'unavailable';
    this.webglErrorMessage = 'Le contexte graphique WebGL a été interrompu.';
    this.emitHudSnapshot(this.webglErrorMessage);
  };

  private onContextRestored = () => {
    if (!this.webglReady) return;
    this.sceneStatus = 'ready';
    this.webglErrorMessage = null;
    this.emitHudSnapshot(null);
    this.clock.start();
    this.tick();
  };

  private onResize = () => {
    if (!this.webglReady || !this.renderer || !this.camera) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.isDragging = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.sound.unlockAudio();
    const code = e.code;

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startCourierCampaign();
      }
      return;
    }

    if (code === 'Escape') {
      e.preventDefault();
      if (this.phase === 'dialogue') {
        this.closeDialogue();
      } else if (this.inspectingMonumentId) {
        this.stopInspection();
      } else {
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (code === 'KeyM') {
      this.callbacks.onToggleMute();
      return;
    }
    if (code === 'KeyH' && this.phase === 'playing') {
      this.callbacks.onToggleHud();
      return;
    }
    if (code === 'KeyC' && (this.phase === 'playing' || this.phase === 'codex')) {
      this.callbacks.onToggleCodex();
      return;
    }
    if (code === 'KeyB' && (this.phase === 'playing' || this.phase === 'garage')) {
      this.callbacks.onToggleGarage();
      return;
    }
    if (this.phase === 'dialogue' && code === 'KeyE') {
      this.closeDialogue();
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.repeat && (code === 'KeyF' || code === 'KeyE' || code === 'KeyG' || code === 'KeyR')) {
      return;
    }

    if (code === 'Space') {
      e.preventDefault();
      if (this.activeVehicle?.isBike) {
        this.sound.playBikeBell();
      } else if (!this.activeVehicle) {
        this.footState.jumpBufferTimer = 0.14;
      }
    }

    if (code === 'KeyF' && !this.insideBuilding) {
      e.preventDefault();
      this.handleVehicleToggle();
    }
    if (code === 'KeyG' && !this.activeVehicle) {
      e.preventDefault();
      this.performPunch();
    }
    if (code === 'KeyR') {
      e.preventDefault();
      this.cycleRadioStation();
    }

    if (code === 'KeyE') {
      if (this.inspectingMonumentId) {
        this.stopInspection();
      } else if (this.insideBuilding) {
        if (this.nearbyBuildingAction === 'exit') this.exitBuilding();
        else if (this.nearbyBuildingAction === 'service') this.useBuildingService();
      } else if (!this.activeVehicle?.isBoat && this.nearbyBuildingAction === 'enter' && this.nearbyBuilding) {
        const targetB = this.nearbyBuilding;
        if (this.activeVehicle) this.handleVehicleToggle();
        this.enterBuilding(targetB);
      } else if (this.activeVehicle?.isBike) {
        this.handleVehicleToggle();
      } else if (!this.activeVehicle && this.nearbyNpc) {
        this.openNpcDialogue(this.nearbyNpc);
      } else if (this.nearbyMetro && !this.activeVehicle) {
        this.useMetroStation();
      } else if (this.nearbyMissionId && !this.activeMissionId) {
        this.startMission(this.nearbyMissionId);
      } else if (this.nearbyMonumentId) {
        this.callbacks.onInteractMonument(this.nearbyMonumentId);
      }
    }

    const quickMap: Record<string, MonumentId> = {
      Digit1: 'eiffel',
      Digit2: 'arc',
      Digit3: 'concorde',
      Digit4: 'louvre',
      Digit5: 'notredame',
      Digit6: 'sacrecoeur',
      Digit7: 'republique',
    };
    if (quickMap[code] && !this.insideBuilding) {
      this.teleportToMonument(quickMap[code]);
    }

    this.heldKeys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.sound.unlockAudio();
    if (this.phase !== 'playing') return;
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerDownTime = performance.now();
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.inspectingMonumentId) {
      this.inspectOrbitAngle -= dx * 0.007;
    } else {
      this.drvState.camYaw -= dx * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.08, 1.05);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (
      this.isDragging &&
      this.phase === 'playing' &&
      e.button === 0 &&
      !this.activeVehicle &&
      !this.inspectingMonumentId
    ) {
      const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      const elapsedMs = performance.now() - this.pointerDownTime;
      if (moved < 6 && elapsedMs < 240) {
        this.performPunch();
      }
    }
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.012, 7.0, 36);
  };

  // --- Radio, Metro & Vehicle Hijack ---

  public cycleRadioStation() {
    const order: RadioStationId[] = ['frenchtouch', 'rap', 'fanfare', 'info', 'off'];
    const next = order[(order.indexOf(this.radioStation) + 1) % order.length];
    this.setRadioStation(next);
  }

  public setRadioStation(station: RadioStationId) {
    this.sound.unlockAudio();
    this.radioStation = station;
    this.sound.setRadioStation(station);
    if (station === 'info') {
      this.radioHeadline = RADIO_SATIRE_LINES[this.radioHeadlineIdx % RADIO_SATIRE_LINES.length];
      this.radioHeadlineIdx++;
      this.radioHeadlineTimer = 6.5;
      this.sound.speakRadioLine(this.radioHeadline);
    } else if (station === 'frenchtouch') {
      this.radioHeadline = '101.2 FM · French Touch Électro';
      this.radioHeadlineTimer = 3.5;
    } else if (station === 'rap') {
      this.radioHeadline = '94.8 FM · Paname Rap & Trap';
      this.radioHeadlineTimer = 3.5;
    } else if (station === 'fanfare') {
      this.radioHeadline =
        FANFARE_PASSIONS_LINES[this.fanfareHeadlineIdx % FANFARE_PASSIONS_LINES.length];
      this.fanfareHeadlineIdx++;
      this.radioHeadlineTimer = 3.9;
    } else {
      this.radioHeadline = null;
    }
    this.emitHudSnapshot();
  }

  public useMetroStation() {
    if (!this.nearbyMetro || this.activeVehicle) return;
    const idx = METRO_STATIONS.findIndex((s) => s.id === this.nearbyMetro!.id);
    const dest = METRO_STATIONS[(idx + 1) % METRO_STATIONS.length];
    const tx = dest.position[0] + dest.exitOffset[0];
    const tz = dest.position[2] + dest.exitOffset[2];
    this.footState.playerPos.set(tx, Math.max(0, groundHeightAt(tx, tz)), tz);
    this.footState.playerVel.set(0, 0, 0);
    if (this.drvState.wantedStars > 0) {
      this.drvState.wantedStars = Math.max(0, this.drvState.wantedStars - 2);
      this.drvState.wantedEvadeTimer = 0;
    }
    this.sound.playMissionComplete();
    this.spawnBurst(tx, 1.5, tz, 0x34d399, 22);
    this.callbacks.onToast(`Métro Express → ${dest.name} !`);
    this.emitHudSnapshot();
  }

  public handleVehicleToggle() {
    if (!this.player) return;
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const exitPos = computeVehicleExitPosition(v, this.worldObstacleColliders);
      this.footState.playerPos.copy(exitPos);
      this.footState.playerVel.set(0, 0, 0);
      this.player.root.position.copy(exitPos);
      this.player.root.visible = true;
      v.aiMode = 'parked';
      v.speed = v.isBike ? 0 : v.speed * 0.35;
      this.drvState.driftSlipAngle = 0;
      this.drvState.isBraking = false;
      this.lastVehicleKind = v.kind;
      this.activeVehicle = null;
      this.heldKeys.clear();
      this.sound.updateEngineHum(false, 0);
      this.sound.playDoorHijack();
      if (v.isBike) {
        this.callbacks.onToast('Vélib’ posé.');
      }
      this.emitHudSnapshot();
      return;
    }

    if (this.nearbyVehicle) {
      const target = this.nearbyVehicle;
      if (target.isBike) {
        this.sound.playBikeBell();
        this.callbacks.onToast('Vélib’ déverrouillé · F ou E pour descendre !');
      } else if (target.isPolice || target.aiMode === 'cruise') {
        if (target.aiMode === 'cruise') {
          this.chatterState.text = 'Conducteur éjecté : « Eh oh ! Ma bagnole ! Au voleur ! »';
          this.chatterState.timer = 4.2;
          const driver = this.npcs[0];
          if (driver) {
            driver.x = target.pos.x - Math.cos(target.yaw) * 2.2;
            driver.z = target.pos.z + Math.sin(target.yaw) * 2.2;
            driver.fleeTimer = 5.0;
          }
        }
        this.addWantedStar(1);
        this.callbacks.onToast(
          target.isUndercover
            ? 'Berline BAC réquisitionnée ! +1 ★'
            : target.isPolice
            ? 'Véhicule de Police réquisitionné ! +1 ★'
            : 'Voiture volée en pleine rue ! +1 ★'
        );
      }
      target.aiMode = 'parked';
      target.speed = 0;
      this.activeVehicle = target;
      this.lastVehicleKind = target.kind;
      this.player.root.visible = false;
      this.drvState.camYaw = target.yaw + Math.PI;
      if (!target.isBike) {
        this.sound.setRadioStation(this.radioStation);
      }
      this.sound.playDoorHijack();
      this.emitHudSnapshot();
    }
  }

  // --- Melee Punch, Buildings & RPG Dialogue ---

  public performPunch() {
    if (this.activeVehicle || this.phase !== 'playing' || this.punchCooldown > 0 || !this.player) {
      return;
    }
    this.punchCooldown = 0.36;
    this.player.triggerPunch();

    if (!this.insideBuilding) {
      let hitNpc: PedestrianNpc | null = null;
      let bestDist = 2.75;
      for (const npc of this.npcs) {
        const d = Math.hypot(
          npc.x - this.footState.playerPos.x,
          npc.z - this.footState.playerPos.z
        );
        if (d < bestDist) {
          bestDist = d;
          hitNpc = npc;
        }
      }
      if (hitNpc) {
        const dx = hitNpc.x - this.footState.playerPos.x;
        const dz = hitNpc.z - this.footState.playerPos.z;
        const len = Math.max(0.1, Math.hypot(dx, dz));
        hitNpc.x += (dx / len) * 1.4;
        hitNpc.z += (dz / len) * 1.4;
        hitNpc.yaw = Math.atan2(dx, dz);
        hitNpc.stunTimer = 0.7;
        hitNpc.fleeTimer = 5.5;
        this.sound.playPunch(true);
        this.camShake = 0.16;
        this.hitstopTimer = 0.03;
        this.spawnBurst(hitNpc.x, this.footState.playerPos.y + 1.3, hitNpc.z, 0xfbbf24, 14);
        this.addCash(45);
        this.addWantedStar(1);
        this.chatterState.text = `${hitNpc.name} : « Aïe ! Appelez la Préfecture ! »`;
        this.chatterState.timer = 4.0;
        this.callbacks.onToast('Coup porté ! +45 € · +1 ★');
        this.emitHudSnapshot();
        return;
      }

      for (const v of this.vehicles) {
        if (v.isBoat) continue;
        const d = Math.hypot(
          v.pos.x - this.footState.playerPos.x,
          v.pos.z - this.footState.playerPos.z
        );
        if (d < 3.0) {
          v.health = Math.max(10, v.health - 12);
          this.sound.playPunch(true);
          this.sound.playCrash(0.45);
          this.camShake = 0.12;
          this.spawnBurst(v.pos.x, v.pos.y + 0.9, v.pos.z, 0xffaa33, 10);
          if (v.isPolice || v.aiMode === 'cruise') {
            this.addWantedStar(1);
          }
          this.emitHudSnapshot();
          return;
        }
      }
    }

    this.sound.playPunch(false);
  }

  public enterBuilding(b: EnterableBuildingDefinition) {
    if (this.activeVehicle) return;
    this.insideBuilding = b;
    this.footState.playerPos.set(
      b.interiorCenter[0],
      b.interiorCenter[1],
      b.interiorCenter[2] + 4.3
    );
    this.footState.playerVel.set(0, 0, 0);
    this.footState.playerYaw = Math.PI;
    this.drvState.camYaw = 0;
    this.heldKeys.clear();
    this.sound.playDoorHijack();
    this.callbacks.onToast(`Bienvenue dans : ${b.name}`);
    this.emitHudSnapshot();
  }

  public exitBuilding() {
    if (!this.insideBuilding) return;
    const b = this.insideBuilding;
    this.insideBuilding = null;
    const dx = Math.sin(b.exteriorFacingYaw);
    const dz = Math.cos(b.exteriorFacingYaw);
    const ex = b.doorPosition[0] + dx * 1.4;
    const ez = b.doorPosition[2] + dz * 1.4;
    this.footState.playerPos.set(ex, Math.max(0, groundHeightAt(ex, ez)), ez);
    this.footState.playerVel.set(0, 0, 0);
    this.footState.playerYaw = b.exteriorFacingYaw;
    this.drvState.camYaw = b.exteriorFacingYaw + Math.PI;
    this.heldKeys.clear();
    this.sound.playDoorHijack();
    this.emitHudSnapshot();
  }

  public useBuildingService() {
    const b = this.insideBuilding;
    if (!b) return;
    if (b.serviceKind === 'heal') {
      if (this.cash < b.serviceCost) {
        this.callbacks.onToast('Pas assez d’euros pour le Café Crème !');
        return;
      }
      this.addCash(-b.serviceCost);
      this.playerHealth = 100;
      this.sound.playMedallion();
      this.callbacks.onToast(`${b.hostName} : « Et un p’tit noir bien chaud ! » (Santé 100%)`);
    } else if (b.serviceKind === 'bribe') {
      if (this.drvState.wantedStars === 0) {
        this.callbacks.onToast(`${b.hostName} : « Vous n’êtes même pas recherché ! »`);
        return;
      }
      if (this.cash < b.serviceCost) {
        this.callbacks.onToast('Pas assez d’euros pour effacer le dossier !');
        return;
      }
      this.addCash(-b.serviceCost);
      this.drvState.wantedStars = Math.max(0, this.drvState.wantedStars - 2);
      this.drvState.wantedEvadeTimer = 0;
      this.sound.playMissionComplete();
      this.callbacks.onToast(`${b.hostName} : « Dossier classé sans suite ! » (-2 ★)`);
    } else if (b.serviceKind === 'payout') {
      if (this.galleryPayoutCooldown > 0) {
        this.callbacks.onToast(`${b.hostName} : « Revenez plus tard avec de nouveaux croquis ! »`);
        return;
      }
      this.addCash(250);
      this.galleryPayoutCooldown = 25;
      this.sound.playMedallion();
      this.callbacks.onToast(`${b.hostName} : « Magnifique vue de Paname ! +250 € »`);
    }
    this.emitHudSnapshot();
  }

  public triggerBuildingInteract() {
    if (this.insideBuilding) {
      if (this.nearbyBuildingAction === 'exit') this.exitBuilding();
      else if (this.nearbyBuildingAction === 'service') this.useBuildingService();
    } else if (!this.activeVehicle?.isBoat && this.nearbyBuildingAction === 'enter' && this.nearbyBuilding) {
      const targetB = this.nearbyBuilding;
      if (this.activeVehicle) this.handleVehicleToggle();
      this.enterBuilding(targetB);
    }
  }

  public openNpcDialogue(npc?: PedestrianNpc | null) {
    const target = npc ?? this.nearbyNpc;
    if (!target || this.activeVehicle || this.insideBuilding) return;
    target.greetTimer = 12;
    target.yaw = Math.atan2(
      this.footState.playerPos.x - target.x,
      this.footState.playerPos.z - target.z
    );
    target.root.rotation.y = target.yaw;

    const alreadySpoken = this.spokenNpcIds.has(target.id);
    const district = resolveDistrictName(target.x, target.z);
    let greeting = `« Bonjour ! En tant que ${target.role.toLowerCase()} du côté de ${district}, je vois passer tout Paris ici. Qu’est-ce qui vous amène ? »`;
    if (this.drvState.wantedStars >= 2) {
      greeting = `« Chut ! Baissez la tête, les sirènes rôdent dans le secteur ${district}... Que voulez-vous ? »`;
    } else if (district.includes('République')) {
      greeting = `« Place de la République en ébullition ! Entre le sit-in, les drapeaux et la fanfare sur "J’ai deux passions", personne ne lâche le pavé ! »`;
    } else if (this.lastVehicleKind === 'taxi') {
      greeting = `« Un collègue en Taxi G7 ! Dans ${district}, la Préfecture vous laisse tranquille. Que puis-je pour vous ? »`;
    } else if (this.lastVehicleKind === 'van') {
      greeting = `« Avec votre Fourgonnette dans ${district}, aucun colis fragile ne craint les chocs ! Besoin d’un renseignement ? »`;
    } else if (this.lastVehicleKind === 'scooter') {
      greeting = `« Malin le Scooter pour slalomer entre les travaux de ${district} ! Qu’est-ce qui vous amène ? »`;
    } else if (this.lastVehicleKind === 'vtc') {
      greeting = `« Silence royal avec cette berline électrique dans ${district} ! Vous cherchez un tuyau ? »`;
    } else if (this.lastVehicleKind === 'sport') {
      greeting = `« Sacré Coupé GT garé dans ${district} ! Vous visez les radars ce soir ? »`;
    } else if (this.lastVehicleKind === 'boat') {
      greeting = `« Vous venez d’accoster sur la Seine près de ${district} ? Malin pour éviter les barrages ! »`;
    }

    this.heldKeys.clear();
    this.phase = 'dialogue';
    const options: DialogOption[] = [
      alreadySpoken
        ? {
            id: 'rumor',
            label: 'Demander les dernières rumeurs du quartier',
            outcomeText:
              '« Je vous ai déjà filé le tuyau et les 60 € pour le café ! Gardez l’œil sur la Seine et les bouches de Métro. »',
          }
        : {
            id: 'rumor',
            label: 'Demander les bons plans du quartier (+60 €)',
            outcomeText:
              '« Passez par les bouches de Métro pour semer les gyrophares, ou filez sur les quais prendre un hors-bord ! Tenez, 60 € pour le café. »',
            cashDelta: 60,
          },
      {
        id: 'alibi',
        label: 'Négocier un alibi discret (-1 ★)',
        outcomeText:
          '« Chut... si les flics demandent, vous étiez en terrasse avec moi depuis midi. »',
        wantedDelta: -1,
      },
      {
        id: 'provoke',
        label: 'Provoquer à la parisienne',
        outcomeText:
          '« Oh là, vous cherchez les ennuis ?! Allez ouste, je préviens la ronde ! »',
        wantedDelta: 1,
        hostile: true,
      },
    ];
    if (district.includes('République')) {
      options.unshift({
        id: 'chant',
        label: 'Entonner « J’ai deux passions » avec le sit-in (+20 % Santé)',
        outcomeText:
          '« J’ai deux passions, la fanfare, la révolution ! Ça réchauffe le cœur sur les pavés de République ! »',
        healthDelta: 20,
      });
    }

    this.activeDialog = {
      npcId: target.id,
      npcName: target.name,
      npcRole: target.role,
      greeting,
      options,
      resolvedText: null,
    };
    this.emitHudSnapshot();
  }

  public chooseDialogOption(optionId: string) {
    if (!this.activeDialog || this.activeDialog.resolvedText) return;
    const opt = this.activeDialog.options.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.cashDelta) {
      if (this.activeDialog.npcId) {
        this.spokenNpcIds.add(this.activeDialog.npcId);
      }
      this.addCash(opt.cashDelta);
      this.sound.playMedallion();
    }
    if (opt.healthDelta) {
      this.playerHealth = THREE.MathUtils.clamp(this.playerHealth + opt.healthDelta, 0, 100);
    }
    if (opt.wantedDelta) {
      if (opt.wantedDelta > 0) this.addWantedStar(opt.wantedDelta);
      else this.drvState.wantedStars = Math.max(0, this.drvState.wantedStars + opt.wantedDelta);
    }
    if (opt.hostile) {
      const npc = this.npcs.find((n) => n.id === this.activeDialog?.npcId);
      if (npc) npc.fleeTimer = 5.0;
      this.sound.playPunch(false);
    }

    this.activeDialog = {
      ...this.activeDialog,
      resolvedText: opt.outcomeText,
    };
    this.emitHudSnapshot();
  }

  public closeDialogue() {
    this.activeDialog = null;
    if (this.phase === 'dialogue') {
      this.phase = 'playing';
    }
    this.emitHudSnapshot();
  }

  private addWantedStar(delta: number) {
    const prev = this.drvState.wantedStars;
    this.drvState.wantedStars = Math.min(5, this.drvState.wantedStars + delta);
    this.drvState.wantedEvadeTimer = 0;
    if (this.drvState.wantedStars > prev && this.drvState.wantedStars > 0) {
      if (prev < 2 && this.drvState.wantedStars >= 2) {
        this.callbacks.onToast('2 ★ · Brigades BAC banalisées déployées !');
      } else if (prev < 3 && this.drvState.wantedStars >= 3) {
        this.callbacks.onToast('3 ★ · Barrages de police dressés dans Paris !');
      } else if (prev < 4 && this.drvState.wantedStars >= 4) {
        this.callbacks.onToast('4 ★ · Hélicoptère de la Gendarmerie en chasse !');
      }
      if (this.scene) {
        const refPos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
        spawnPoliceBackupUnit(
          this.scene,
          this.vehicles,
          refPos,
          this.drvState.wantedStars,
          Boolean(this.activeVehicle?.isBoat)
        );
      }
    }
  }

  // --- Missions & Express Challenges ---

  private addCash(delta: number) {
    this.cash = Math.max(0, this.cash + delta);
    this.garageSave.cash = this.cash;
    saveGarageData(this.garageSave);
  }

  public isSceneReady(): boolean {
    return (
      this.sceneStatus === 'ready' &&
      this.webglReady &&
      Boolean(this.scene && this.camera && this.renderer && this.player)
    );
  }

  public getSceneUnavailableReason(): string {
    if (this.sceneStatus === 'loading') {
      return 'La scène 3D est encore en cours de chargement.';
    }
    return this.webglErrorMessage ?? 'Le rendu 3D WebGL est indisponible sur ce navigateur.';
  }

  public startMission(missionId: string, instantDeploy = false): boolean {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission || !this.isSceneReady() || !this.scene || !this.player) return false;
    this.sound.unlockAudio();
    this.activeMissionId = mission.id;
    this.activeMissionStepIndex = 0;
    this.activeMissionTimer = mission.timeLimitSec;
    this.drvState.challengeJumps = 0;
    this.drvState.challengeRadars = 0;
    this.drvState.challengeDriftScore = 0;
    this.challengeEvadeClock = 0;
    this.secondWindUsedInRun = false;
    this.fragileShockAlertTimer = 0;
    this.stealthEvading = false;
    this.introCompletionSummary = null;
    this.missionResultSummary = null;
    this.insideBuilding = null;

    const currentRef = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
    const distToStart = Math.hypot(
      currentRef.x - mission.startPos[0],
      currentRef.z - mission.startPos[2]
    );

    if (instantDeploy || distToStart > 16) {
      const sx = mission.startPos[0];
      const sz = mission.startPos[2];
      const sy = Math.max(0, groundHeightAt(sx, sz));
      if (this.activeVehicle) {
        this.activeVehicle.pos.set(sx, sy, sz);
        this.activeVehicle.speed = 0;
        this.activeVehicle.health = 100;
        this.activeVehicle.root.position.copy(this.activeVehicle.pos);
      } else {
        this.footState.playerPos.set(sx, sy, sz);
        this.footState.playerVel.set(0, 0, 0);
      }

      if (
        mission.spawnVehicleKind &&
        (!this.activeVehicle || this.activeVehicle.isBike || this.activeVehicle.isBoat)
      ) {
        const veh = createVehicleMesh(
          `challenge-veh-${Date.now()}`,
          mission.spawnVehicleKind,
          sx,
          sy,
          sz,
          Math.PI / 2,
          'parked',
          0,
          1,
          this.garageSave.selectedVehicle === mission.spawnVehicleKind
            ? this.garageSave.selectedColorHex
            : undefined
        );
        this.scene.add(veh.root);
        this.vehicles.push(veh);
        if (this.activeVehicle) {
          this.activeVehicle.aiMode = 'parked';
        }
        this.activeVehicle = veh;
        this.player.root.visible = false;
      }
    }

    if (mission.wantedOnStart > 0) {
      this.drvState.wantedStars = Math.max(this.drvState.wantedStars, mission.wantedOnStart);
      this.drvState.wantedEvadeTimer = 0;
    }
    this.phase = 'playing';
    this.updateMissionCheckpointVisual();
    this.callbacks.onToast(`Défi lancé : ${mission.title}`);
    this.emitHudSnapshot();
    return true;
  }

  private updateMissionCheckpointVisual() {
    if (!this.activeCheckpointMesh) return;
    if (!this.activeMissionId) {
      this.activeCheckpointMesh.visible = false;
      return;
    }
    const mission = MISSIONS.find((m) => m.id === this.activeMissionId);
    if (!mission || mission.challengeKind === 'evasion-survive' || mission.challengeKind === 'stunt-radar') {
      this.activeCheckpointMesh.visible = false;
      return;
    }
    const step = mission.steps[this.activeMissionStepIndex];
    if (!step) {
      this.activeCheckpointMesh.visible = false;
      return;
    }
    this.activeCheckpointMesh.position.set(step.target[0], step.target[1] + 9, step.target[2]);
    this.activeCheckpointMesh.visible = true;
  }

  // --- Garage, Touch Controls & Second Souffle ---

  public setTouchControl(
    key: 'forward' | 'backward' | 'left' | 'right' | 'brake' | 'nitro',
    active: boolean
  ) {
    this.sound.unlockAudio();
    this.touchKeys[key] = active;
  }

  public unlockGarageVehicle(kind: GarageVehicleKind): boolean {
    if (this.garageSave.unlockedVehicles.includes(kind)) return true;
    const item = GARAGE_CATALOG.find((c) => c.id === kind);
    if (!item || this.cash < item.price) return false;
    this.addCash(-item.price);
    this.garageSave.unlockedVehicles.push(kind);
    this.garageSave.selectedVehicle = kind;
    this.garageSave.selectedColorHex = item.defaultColorHex;
    saveGarageData(this.garageSave);
    this.sound.playMissionComplete();
    this.callbacks.onToast(`Véhicule débloqué : ${item.name}`);
    this.emitHudSnapshot();
    return true;
  }

  public selectGarageVehicle(kind: GarageVehicleKind) {
    if (!this.garageSave.unlockedVehicles.includes(kind)) return;
    this.garageSave.selectedVehicle = kind;
    saveGarageData(this.garageSave);
    this.emitHudSnapshot();
  }

  public setGaragePaint(colorHex: number) {
    this.garageSave.selectedColorHex = colorHex;
    saveGarageData(this.garageSave);
    this.emitHudSnapshot();
  }

  public buyGarageUpgrade(kind: 'speed' | 'nitro' | 'armor'): boolean {
    const level = this.garageSave.upgrades[kind];
    if (level >= 3) return false;
    const cost = (level + 1) * 600;
    if (this.cash < cost) return false;
    this.addCash(-cost);
    this.garageSave.upgrades[kind] = level + 1;
    saveGarageData(this.garageSave);
    this.sound.playMedallion();
    this.callbacks.onToast(`Amélioration Niveau ${level + 1} installée !`);
    this.emitHudSnapshot();
    return true;
  }

  public grantRewardedCash(amount: number) {
    this.addCash(amount);
    this.sound.playMissionComplete();
    this.callbacks.onToast(`Bonus sponsor : +${amount} € !`);
    this.emitHudSnapshot();
  }

  public deliverGarageVehicle(): boolean {
    const kind = this.garageSave.selectedVehicle;
    if (!this.isSceneReady() || !this.garageSave.unlockedVehicles.includes(kind) || !this.scene || !this.player) {
      return false;
    }
    this.introCompletionSummary = null;
    this.missionResultSummary = null;
    this.insideBuilding = null;
    const refPos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
    const sx = THREE.MathUtils.clamp(refPos.x + 3.2, -165, 165);
    const sz = THREE.MathUtils.clamp(refPos.z + 2.0, -145, 125);
    const sy = Math.max(0, groundHeightAt(sx, sz));

    this.vehicles = this.vehicles.filter((v) => {
      if (v.id === 'player-custom-garage') {
        disposeObject3D(v.root, false);
        return false;
      }
      return true;
    });

    const veh = createVehicleMesh(
      'player-custom-garage',
      kind,
      sx,
      sy,
      sz,
      this.footState.playerYaw,
      'parked',
      0,
      1,
      this.garageSave.selectedColorHex
    );
    this.scene.add(veh.root);
    this.vehicles.push(veh);

    if (this.activeVehicle) {
      this.activeVehicle.aiMode = 'parked';
    }
    this.activeVehicle = veh;
    this.player.root.visible = false;
    this.phase = 'playing';
    this.sound.unlockAudio();
    this.sound.playDoorHijack();
    this.spawnBurst(sx, sy + 1, sz, 0xe7b85a, 24);
    this.callbacks.onToast(`${veh.name} livré et prêt à rouler !`);
    this.emitHudSnapshot();
    return true;
  }

  public reviveInPlace() {
    if (this.secondWindUsedInRun) return;
    this.secondWindUsedInRun = true;
    this.bustedReason = null;
    this.playerHealth = 100;
    this.pinnedTimer = 0;
    this.drvState.nitroCharge = 1.0;

    if (this.activeVehicle) {
      this.activeVehicle.health = 100;
      this.activeVehicle.speed = 0;
    }
    const refPos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
    for (const v of this.vehicles) {
      if (!v.isPolice) continue;
      const dx = v.pos.x - refPos.x;
      const dz = v.pos.z - refPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 26) {
        const nx = d > 0.1 ? dx / d : 1;
        const nz = d > 0.1 ? dz / d : 0;
        v.pos.x += nx * 24;
        v.pos.z += nz * 24;
        v.speed = 0;
        v.root.position.copy(v.pos);
      }
    }
    if (this.drvState.wantedStars > 1) {
      this.drvState.wantedStars = Math.max(1, this.drvState.wantedStars - 1);
    }
    if (this.activeMissionId && this.activeMissionTimer < 15) {
      this.activeMissionTimer += 15;
    }

    this.phase = 'playing';
    this.sound.unlockAudio();
    this.sound.playMissionComplete();
    this.spawnBurst(refPos.x, refPos.y + 1.5, refPos.z, 0x38bdf8, 28);
    this.callbacks.onToast('Second souffle activé ! Véhicule réparé à 100 % !');
    this.emitHudSnapshot();
  }

  // --- Public Navigation / Reset API ---

  public startCourierCampaign(): boolean {
    if (!this.isSceneReady()) {
      this.emitHudSnapshot();
      return false;
    }
    this.sound.unlockAudio();
    this.sound.setRadioStation(this.radioStation);
    this.phase = 'playing';
    this.inspectingMonumentId = null;
    if (!this.completedMissions.has('mission-intro-coursier') && !this.activeMissionId) {
      return this.startMission('mission-intro-coursier', true);
    }
    this.emitHudSnapshot();
    return true;
  }

  public startExploring(): boolean {
    if (!this.isSceneReady()) {
      this.emitHudSnapshot();
      return false;
    }
    this.sound.unlockAudio();
    this.sound.setRadioStation(this.radioStation);
    this.phase = 'playing';
    this.inspectingMonumentId = null;
    this.emitHudSnapshot();
    return true;
  }

  public dismissGarageSuggestion() {
    this.suggestGarageUpgrade = false;
    this.emitHudSnapshot();
  }

  public dismissIntroCompletionSummary() {
    this.introCompletionSummary = null;
    this.emitHudSnapshot();
  }

  public dismissMissionResult() {
    this.missionResultSummary = null;
    this.emitHudSnapshot();
  }

  public setPhase(phase: GamePhase): boolean {
    const requires3DScene =
      phase === 'playing' || phase === 'dialogue' || phase === 'busted' || phase === 'victory';
    if (requires3DScene && !this.isSceneReady()) {
      this.emitHudSnapshot();
      return false;
    }
    this.phase = phase;
    if (phase === 'garage') {
      this.suggestGarageUpgrade = false;
      this.introCompletionSummary = null;
    }
    if (phase === 'playing') {
      this.sound.unlockAudio();
    } else {
      this.heldKeys.clear();
      this.sound.updateEngineHum(false, 0);
      this.sound.stopSpeech();
    }
    this.emitHudSnapshot();
    return true;
  }

  public setTimeOfDay(tod: TimeOfDay) {
    this.currentTimeOfDay = tod;
    this.emitHudSnapshot();
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.inspectingMonumentId = null;
    this.emitHudSnapshot();
  }

  public inspectMonument(id: MonumentId): boolean {
    if (!this.isSceneReady()) {
      this.emitHudSnapshot();
      return false;
    }
    this.inspectingMonumentId = id;
    this.inspectOrbitAngle = 0.6;
    this.phase = 'playing';
    this.emitHudSnapshot();
    return true;
  }

  public stopInspection() {
    this.inspectingMonumentId = null;
    this.emitHudSnapshot();
  }

  public teleportToMonument(id: MonumentId): boolean {
    if (!this.isSceneReady()) {
      this.emitHudSnapshot();
      return false;
    }
    const m = MONUMENT_BY_ID[id];
    if (!m) return false;
    this.inspectingMonumentId = null;
    const tx = m.position[0] + m.spawnOffset[0];
    const tz = m.position[2] + m.spawnOffset[2];
    const ty = groundHeightAt(tx, tz);

    if (this.activeVehicle) {
      this.activeVehicle.pos.set(tx, ty, tz);
      this.activeVehicle.speed = 0;
      this.activeVehicle.vel.set(0, 0, 0);
      this.activeVehicle.yaw = Math.atan2(m.position[0] - tx, m.position[2] - tz);
      this.drvState.camYaw = this.activeVehicle.yaw + Math.PI;
    } else {
      this.footState.playerPos.set(tx, ty, tz);
      this.footState.playerVel.set(0, 0, 0);
      this.footState.playerYaw = Math.atan2(m.position[0] - tx, m.position[2] - tz);
      this.drvState.camYaw = this.footState.playerYaw + Math.PI;
    }

    this.spawnBurst(tx, ty + 1.5, tz, 0xffd25a, 18);
    this.emitHudSnapshot();
    return true;
  }

  public markQuizSolved(id: MonumentId) {
    this.solvedQuizzes.add(id);
    this.persistProgress();
    this.addCash(400);
    this.spawnBurst(
      this.footState.playerPos.x,
      this.footState.playerPos.y + 2,
      this.footState.playerPos.z,
      0xffe49e,
      24
    );
    this.emitHudSnapshot();
  }

  public respawnAfterBusted() {
    this.bustedReason = null;
    this.secondWindUsedInRun = false;
    this.playerHealth = 100;
    this.drvState.wantedStars = 0;
    this.drvState.wantedEvadeTimer = 0;
    this.pinnedTimer = 0;
    this.activeMissionId = null;
    this.updateMissionCheckpointVisual();

    if (this.activeVehicle && this.player) {
      this.activeVehicle.aiMode = 'parked';
      this.activeVehicle.health = 100;
      this.activeVehicle = null;
      this.player.root.visible = true;
    }

    this.vehicles = this.vehicles.filter((v) => {
      if (v.id.startsWith('police-')) {
        disposeObject3D(v.root, false);
        return false;
      }
      return true;
    });
    resetTacticalPursuit(this.roadblocks, this.helicopter, this.sound);
    this.inHeliSpotlight = false;

    this.footState.playerPos.set(-88, 0, 86);
    this.footState.playerVel.set(0, 0, 0);
    this.addCash(-200);
    this.phase = 'playing';
    this.emitHudSnapshot();
  }

  public resetGame() {
    this.discovered.clear();
    this.collected.clear();
    this.solvedQuizzes.clear();
    this.completedMissions.clear();
    this.persistProgress();

    this.activeMissionId = null;
    this.insideBuilding = null;
    this.activeDialog = null;
    this.chatterState.text = null;
    this.republiqueChantLine = null;
    this.suggestGarageUpgrade = false;
    this.introCompletionSummary = null;
    this.missionResultSummary = null;
    this.fragileShockAlertTimer = 0;
    this.stealthEvading = false;
    this.lastVehicleKind = null;
    this.spokenNpcIds.clear();
    this.nearMissCooldowns.clear();
    this.drvState.comboMultiplier = 1;
    this.drvState.comboTimer = 0;
    this.drvState.surfaceType = 'asphalt';
    this.updateMissionCheckpointVisual();
    this.drvState.wantedStars = 0;
    this.drvState.wantedEvadeTimer = 0;
    this.drvState.driftSlipAngle = 0;
    this.drvState.isBraking = false;
    this.secondWindUsedInRun = false;
    this.playerHealth = 100;
    this.bustedReason = null;
    this.inspectingMonumentId = null;
    this.cameraMode = 'third-person';
    if (this.activeVehicle && this.player) {
      this.activeVehicle = null;
      this.player.root.visible = true;
    }
    resetTacticalPursuit(this.roadblocks, this.helicopter, this.sound);
    this.inHeliSpotlight = false;
    this.spawnInitialVehicles();
    this.footState.playerPos.set(-88, 0, 86);
    this.footState.playerVel.set(0, 0, 0);
    this.footState.playerYaw = Math.PI;
    this.drvState.camYaw = 0;

    this.applyPersistedWorldStateToMeshes();
    this.phase = 'playing';
    this.emitHudSnapshot();
  }

  // --- Frame Loop ---

  private spawnBurst(x: number, y: number, z: number, hexColor: number, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (!p.active && spawned < count) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.55 + Math.random() * 0.45;
        p.pos.set(x, y, z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 6.0;
        p.vel.set(Math.cos(angle) * speed, 3.5 + Math.random() * 5.0, Math.sin(angle) * speed);
        p.color.setHex(hexColor);
        spawned++;
      }
    }
  }

  private tick = () => {
    if (this.disposed || !this.webglReady || !this.renderer || !this.scene || !this.camera) {
      return;
    }

    const rawDt = this.clock.getDelta();
    const rawClamped = Math.min(rawDt, 0.05);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawClamped);
    }

    const dt = this.hitstopTimer > 0 ? rawClamped * 0.15 : rawClamped;
    const elapsed = this.clock.getElapsedTime();

    if (this.mats) {
      updateAtmosphere(
        {
          currentTimeOfDay: this.currentTimeOfDay,
          skyColorCurrent: this.skyColorCurrent,
          fogColorCurrent: this.fogColorCurrent,
          nightFactorCurrent: this.nightFactorCurrent,
          scene: this.scene,
          renderer: this.renderer,
          sunLight: this.sunLight,
          hemiLight: this.hemiLight,
          mats: this.mats,
          skyDome: this.skyDome,
          cameraPos: this.camera.position,
          eiffelSparkles: this.eiffelSparkles,
          eiffelBeaconLight: this.eiffelBeaconLight,
          eternalFlame: this.eternalFlame,
        },
        dt,
        elapsed
      );
      this.nightFactorCurrent = THREE.MathUtils.lerp(
        this.nightFactorCurrent,
        TIME_PRESETS[this.currentTimeOfDay].nightFactor,
        1 - Math.exp(-2.8 * dt)
      );
      this.sunDirOffset.lerp(
        TIME_PRESETS[this.currentTimeOfDay].sunPos,
        1 - Math.exp(-2.8 * dt)
      );
      const shadowFocus =
        this.phase === 'playing' && !this.inspectingMonumentId
          ? this.activeVehicle
            ? this.activeVehicle.pos
            : this.footState.playerPos
          : this.camCurrentLook;
      const snapX = Math.round(shadowFocus.x / 2) * 2;
      const snapZ = Math.round(shadowFocus.z / 2) * 2;
      this.sunLight.target.position.set(snapX, 0, snapZ);
      this.sunLight.position.set(
        snapX + this.sunDirOffset.x,
        this.sunDirOffset.y,
        snapZ + this.sunDirOffset.z
      );

      const desiredD =
        this.phase === 'playing' &&
        this.cameraMode === 'third-person' &&
        !this.inspectingMonumentId
          ? 68
          : 132;
      if (desiredD !== this.shadowFrustumHalf) {
        this.shadowFrustumHalf = desiredD;
        this.sunLight.shadow.camera.left = -desiredD;
        this.sunLight.shadow.camera.right = desiredD;
        this.sunLight.shadow.camera.top = desiredD;
        this.sunLight.shadow.camera.bottom = -desiredD;
        this.sunLight.shadow.camera.updateProjectionMatrix();
      }

      if (this.bloomPass) {
        this.bloomPass.strength = THREE.MathUtils.lerp(0.18, 0.46, this.nightFactorCurrent);
        this.bloomPass.threshold = THREE.MathUtils.lerp(0.94, 0.78, this.nightFactorCurrent);
      }
    }

    this.updateWorldAnimations(dt, elapsed);
    this.updateParticles(dt);

    if (this.phase === 'title') {
      this.missionGuide?.hide();
      updateTitleCamera(this.camera, this.camCurrentPos, this.camCurrentLook, dt, elapsed);
    } else if (this.phase === 'playing') {
      if (this.punchCooldown > 0) this.punchCooldown = Math.max(0, this.punchCooldown - rawClamped);
      if (this.galleryPayoutCooldown > 0) {
        this.galleryPayoutCooldown = Math.max(0, this.galleryPayoutCooldown - rawClamped);
      }
      if (this.chatterState.timer > 0) {
        this.chatterState.timer -= rawClamped;
        if (this.chatterState.timer <= 0) this.chatterState.text = null;
      }

      this.sound.tickRadio(performance.now());
      if (this.radioHeadlineTimer > 0) {
        this.radioHeadlineTimer -= rawClamped;
        if (this.radioHeadlineTimer <= 0 && this.radioStation === 'info') {
          this.radioHeadline = RADIO_SATIRE_LINES[this.radioHeadlineIdx % RADIO_SATIRE_LINES.length];
          this.radioHeadlineIdx++;
          this.radioHeadlineTimer = 7.0;
          this.sound.speakRadioLine(this.radioHeadline);
        } else if (this.radioHeadlineTimer <= 0 && this.radioStation === 'fanfare') {
          this.radioHeadline =
            FANFARE_PASSIONS_LINES[this.fanfareHeadlineIdx % FANFARE_PASSIONS_LINES.length];
          this.fanfareHeadlineIdx++;
          this.radioHeadlineTimer = 3.9;
        }
      }

      // Live street fanfare & chant captions when near Place de la République (118, -58)
      const listenerPos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
      const distRep = Math.hypot(listenerPos.x - 118, listenerPos.z + 58);
      if (!this.insideBuilding && distRep < 44) {
        const proximityGain = THREE.MathUtils.clamp(1 - (distRep - 12) / 32, 0.16, 1.0);
        this.sound.tickRepubliqueFanfare(performance.now(), proximityGain);
        this.republiqueChantLine =
          FANFARE_PASSIONS_LINES[Math.floor(elapsed / 3.9) % FANFARE_PASSIONS_LINES.length];
      } else {
        this.republiqueChantLine = null;
      }

      if (this.inspectingMonumentId) {
        this.missionGuide?.hide();
        this.inspectOrbitAngle = updateInspectionCamera(
          this.camera,
          this.camCurrentPos,
          this.camCurrentLook,
          this.inspectingMonumentId,
          this.inspectOrbitAngle,
          this.isDragging,
          dt
        );
      } else {
        if (this.fragileShockAlertTimer > 0) {
          this.fragileShockAlertTimer = Math.max(0, this.fragileShockAlertTimer - rawClamped);
        }
        const preVehicleHealth = this.activeVehicle ? this.activeVehicle.health : 100;

        if (this.introCompletionSummary || this.missionResultSummary) {
          if (this.activeVehicle) {
            this.activeVehicle.speed = THREE.MathUtils.damp(this.activeVehicle.speed, 0, 8, dt);
          }
          this.sound.updateEngineHum(false, 0);
        } else if (this.activeVehicle) {
          updateDrivenVehicleState(
            this.drvState,
            {
              vehicle: this.activeVehicle,
              vehicles: this.vehicles,
              nearMissCooldowns: this.nearMissCooldowns,
              heldKeys: this.heldKeys,
              touchKeys: this.touchKeys,
              garageSave: this.garageSave,
              storefrontColliders: this.worldObstacleColliders,
              radarFlashes: this.radarFlashes,
              radarFlashTimers: this.radarFlashTimers,
              radarCooldowns: this.radarCooldowns,
              isDragging: this.isDragging,
              elapsedTime: elapsed,
              sound: this.sound,
              onAddCash: (delta) => this.addCash(delta),
              onAddWantedStar: (delta) => this.addWantedStar(delta),
              onToast: (msg) => this.callbacks.onToast(msg),
              onSpawnBurst: (x, y, z, col, count) => this.spawnBurst(x, y, z, col, count),
              onCamShake: (s) => {
                this.camShake = s;
              },
              onSyncPlayerPos: (p, yaw) => {
                this.footState.playerPos.copy(p);
                this.footState.playerYaw = yaw;
              },
              onWrecked: () => {
                this.bustedReason = 'wrecked';
                this.sound.playCrash(1.4);
                this.sound.updateEngineHum(false, 0);
                this.sound.stopSpeech();
                this.phase = 'busted';
                this.emitHudSnapshot();
              },
            },
            dt
          );
        } else if (this.player) {
          updateOnFootPlayer(
            this.footState,
            this.player,
            this.heldKeys,
            this.touchKeys,
            this.drvState.camYaw,
            this.insideBuilding,
            this.worldObstacleColliders,
            this.sound,
            dt
          );
          this.sound.updateEngineHum(false, 0);
        }

        if (!this.insideBuilding) {
          const aiRes = updateTrafficAndPursuitVehicles(
            {
              vehicles: this.vehicles,
              activeVehicle: this.activeVehicle,
              playerPos: this.footState.playerPos,
              playerHealth: this.playerHealth,
              pinnedTimer: this.pinnedTimer,
              wantedStars: this.drvState.wantedStars,
              storefrontColliders: this.worldObstacleColliders,
              sound: this.sound,
              onAddWantedStar: (delta) => this.addWantedStar(delta),
              onToast: (msg) => this.callbacks.onToast(msg),
              onSpawnBurst: (x, y, z, col, count) => this.spawnBurst(x, y, z, col, count),
              onSetShakeAndHitstop: (shake, hitstop) => {
                this.camShake = shake;
                if (hitstop > 0) this.hitstopTimer = hitstop;
              },
              onBustedArrested: () => {
                this.bustedReason = 'arrested';
                this.sound.updateEngineHum(false, 0);
                this.sound.stopSpeech();
                this.phase = 'busted';
                this.emitHudSnapshot();
              },
            },
            dt,
            elapsed
          );
          this.playerHealth = aiRes.playerHealth;
          this.pinnedTimer = aiRes.pinnedTimer;

          const threatPos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
          const fastThreat =
            this.activeVehicle && this.activeVehicle.kind !== 'vtc'
              ? Math.abs(this.activeVehicle.speed) > 8
              : false;
          updateParisPedestrians(this.npcs, threatPos, fastThreat, this.chatterState, dt);
        }

        this.inHeliSpotlight = updateRoadblocksAndHelicopter(
          {
            wantedStars: this.drvState.wantedStars,
            insideBuilding: Boolean(this.insideBuilding),
            activeVehicle: this.activeVehicle,
            playerPos: this.footState.playerPos,
            roadblocks: this.roadblocks,
            helicopter: this.helicopter,
            sound: this.sound,
            onAddCash: (delta) => this.addCash(delta),
            onToast: (msg) => this.callbacks.onToast(msg),
            onSpawnBurst: (x, y, z, col, count) => this.spawnBurst(x, y, z, col, count),
            onSetShakeAndHitstop: (shake, hitstop) => {
              this.camShake = shake;
              if (hitstop > 0) this.hitstopTimer = hitstop;
            },
          },
          dt,
          elapsed
        );

        // Fragile parcel heavy shock detection
        if (this.activeMissionId && this.activeVehicle) {
          const activeDef = MISSIONS.find((m) => m.id === this.activeMissionId);
          if (activeDef?.minVehicleHealthPct) {
            const hpDrop = preVehicleHealth - this.activeVehicle.health;
            if (hpDrop >= 4) {
              this.fragileShockAlertTimer = 1.8;
              this.sound.playFragileImpactWarning();
              if (
                preVehicleHealth >= activeDef.minVehicleHealthPct &&
                this.activeVehicle.health < activeDef.minVehicleHealthPct
              ) {
                this.callbacks.onToast('Colis endommagé ! Bonus intact (+400 €) perdu.');
              } else {
                this.callbacks.onToast('Choc violent ! Attention au colis fragile !');
              }
            }
          }
        }

        const missionState: MissionRuntimeState = {
          activeMissionId: this.activeMissionId,
          activeMissionStepIndex: this.activeMissionStepIndex,
          activeMissionTimer: this.activeMissionTimer,
          challengeJumps: this.drvState.challengeJumps,
          challengeRadars: this.drvState.challengeRadars,
          challengeDriftScore: this.drvState.challengeDriftScore,
          challengeEvadeClock: this.challengeEvadeClock,
          wantedStars: this.drvState.wantedStars,
          wantedEvadeTimer: this.drvState.wantedEvadeTimer,
          policeSpawnTimer: this.policeSpawnTimer,
          inHeliSpotlight: this.inHeliSpotlight,
          stealthEvading: this.stealthEvading,
        };
        updateWantedAndMissionsState(
          missionState,
          {
            vehicles: this.vehicles,
            activeVehicle: this.activeVehicle,
            playerPos: this.footState.playerPos,
            storefrontColliders: this.worldObstacleColliders,
            completedMissions: this.completedMissions,
            garageSave: this.garageSave,
            sound: this.sound,
            onSpawnPoliceBackup: () => {
              if (!this.scene) return;
              const refPos = this.activeVehicle
                ? this.activeVehicle.pos
                : this.footState.playerPos;
              spawnPoliceBackupUnit(
                this.scene,
                this.vehicles,
                refPos,
                this.drvState.wantedStars,
                Boolean(this.activeVehicle?.isBoat)
              );
            },
            onAddCash: (delta) => this.addCash(delta),
            onPersistProgress: () => this.persistProgress(),
            onUpdateCheckpointVisual: () => this.updateMissionCheckpointVisual(),
            onSpawnBurst: (x, y, z, col, count) => this.spawnBurst(x, y, z, col, count),
            onToast: (msg) => this.callbacks.onToast(msg),
            onIntroCompleted: (rewardCash) => {
              this.suggestGarageUpgrade = true;
              const eiffelMed = MEDALLIONS.find(
                (m) => m.monumentId === 'eiffel' && !this.collected.has(m.id)
              );
              this.introCompletionSummary = {
                missionTitle: 'Premier Colis à Paname',
                rewardCash,
                newBalance: this.cash,
                nearbyEiffelMedallionId: eiffelMed?.id ?? null,
                nearbyEiffelMedallionHint: eiffelMed?.hint ?? null,
              };
              this.heldKeys.clear();
              this.sound.updateEngineHum(false, 0);
              this.emitHudSnapshot();
            },
            onMissionResult: (summary) => {
              this.missionResultSummary = summary;
              this.heldKeys.clear();
              this.sound.updateEngineHum(false, 0);
              this.emitHudSnapshot();
            },
          },
          dt
        );
        this.activeMissionId = missionState.activeMissionId;
        this.activeMissionStepIndex = missionState.activeMissionStepIndex;
        this.activeMissionTimer = missionState.activeMissionTimer;
        this.challengeEvadeClock = missionState.challengeEvadeClock;
        this.drvState.wantedStars = missionState.wantedStars;
        this.drvState.wantedEvadeTimer = missionState.wantedEvadeTimer;
        this.policeSpawnTimer = missionState.policeSpawnTimer;
        this.stealthEvading = Boolean(missionState.stealthEvading);

        const focus = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;
        const speedNorm = this.activeVehicle
          ? Math.min(1, Math.abs(this.activeVehicle.speed) / this.activeVehicle.maxSpeed)
          : 0;
        this.camShake = updateGameplayCamera({
          camera: this.camera,
          camCurrentPos: this.camCurrentPos,
          camCurrentLook: this.camCurrentLook,
          focus,
          inVehicle: Boolean(this.activeVehicle),
          speedNorm,
          nitroActive: this.drvState.nitroActive,
          headingRad: this.activeVehicle ? this.activeVehicle.yaw : this.footState.playerYaw,
          travelYawRad: this.activeVehicle
            ? this.activeVehicle.yaw - this.drvState.driftSlipAngle
            : this.footState.playerYaw,
          cameraMode: this.cameraMode,
          insideBuilding: this.insideBuilding,
          camYaw: this.drvState.camYaw,
          camPitch: this.camPitch,
          camDistance: this.camDistance,
          camShake: this.camShake,
          dt,
        });

        if (this.missionGuide) {
          if (this.insideBuilding) {
            this.missionGuide.hide();
          } else {
            const target = resolveMissionGuideTarget(
              this.activeMissionId,
              this.activeMissionStepIndex,
              this.drvState.challengeRadars,
              this.drvState.challengeJumps,
              focus.x,
              focus.z,
              this.radarCooldowns
            );
            this.missionGuide.update(focus, target, Boolean(this.activeVehicle?.isBoat), dt);
          }
        }
      }
      this.checkProximityAndCollectibles();
    } else {
      this.missionGuide?.hide();
    }

    if (this.skyDome && this.camera) {
      this.skyDome.mesh.position.copy(this.camera.position);
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitAccum += rawClamped;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateWorldAnimations(dt: number, elapsed: number) {
    if (this.mats && this.textures) {
      this.mats.waterUniforms.uTime.value = elapsed;
      this.textures.waterNormalMap.offset.x = (elapsed * 0.015) % 1;
      this.textures.waterNormalMap.offset.y = (elapsed * 0.008) % 1;
    }
    if (this.city) {
      for (const b of this.city.bateaux) {
        b.mesh.position.x += b.dir * b.speed * dt;
        if (b.dir === 1 && b.mesh.position.x > 135) b.mesh.position.x = -135;
        if (b.dir === -1 && b.mesh.position.x < -135) b.mesh.position.x = 135;
        const center = seineCenterZ(b.mesh.position.x);
        b.mesh.position.z = center + (b.dir === 1 ? -3.8 : 3.8);
        b.mesh.position.y = -1.42 + Math.sin(elapsed * 2 + b.baseX) * 0.05;
      }

      this.city.medallionMeshes.forEach((mesh, id) => {
        if (!mesh.visible) return;
        mesh.rotation.y = elapsed * 2.1;
        const baseMed = MEDALLIONS.find((m) => m.id === id);
        if (baseMed) {
          mesh.position.y = baseMed.position[1] + Math.sin(elapsed * 2.8 + baseMed.position[0]) * 0.22;
        }
      });
    }

    this.republiqueAnimate?.(elapsed);

    this.missionStartMarkers.forEach((marker, id) => {
      marker.visible = !this.activeMissionId && !this.completedMissions.has(id);
      marker.rotation.y = elapsed * 1.4;
    });
    if (this.activeCheckpointMesh?.visible) {
      this.activeCheckpointMesh.rotation.y = elapsed * 2.0;
    }
  }

  private updateParticles(dt: number) {
    if (!this.particleMesh) return;
    let anyActive = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const scale = 1 - p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private checkProximityAndCollectibles() {
    if (this.insideBuilding) {
      const b = this.insideBuilding;
      const cx = b.interiorCenter[0];
      const cz = b.interiorCenter[2];
      const exitDist = Math.hypot(
        this.footState.playerPos.x - cx,
        this.footState.playerPos.z - (cz + 5.6)
      );
      const serviceDist = Math.hypot(
        this.footState.playerPos.x - cx,
        this.footState.playerPos.z - (cz - 2.2)
      );
      if (exitDist < 2.3) {
        this.nearbyBuilding = b;
        this.nearbyBuildingAction = 'exit';
      } else if (serviceDist < 2.6) {
        this.nearbyBuilding = b;
        this.nearbyBuildingAction = 'service';
      } else {
        this.nearbyBuilding = null;
        this.nearbyBuildingAction = null;
      }
      this.nearbyNpc = null;
      this.nearbyVehicle = null;
      this.nearbyMetro = null;
      this.nearbyMonumentId = null;
      return;
    }

    const pos = this.activeVehicle ? this.activeVehicle.pos : this.footState.playerPos;

    let closestId: MonumentId | null = null;
    let closestDist = Infinity;
    for (const m of MONUMENTS) {
      const dist = Math.hypot(pos.x - m.position[0], pos.z - m.position[2]);
      if (dist <= m.discoveryRadius) {
        if (!this.discovered.has(m.id)) {
          this.discovered.add(m.id);
          this.persistProgress();
          this.addCash(250);
          this.sound.playMonumentDiscovered();
          this.camShake = 0.22;
          this.spawnBurst(pos.x, pos.y + 2.2, pos.z, 0xe7b85a, 24);
          const ring = this.city?.discoveryRings.get(m.id);
          if (ring) {
            const mat = ring.material as THREE.MeshBasicMaterial;
            mat.color.setHex(0x63d49b);
            mat.opacity = 0.55;
          }
          this.callbacks.onMonumentDiscovered(m.id);
        }
        if (dist < closestDist) {
          closestDist = dist;
          closestId = m.id;
        }
      }
    }
    this.nearbyMonumentId = closestId;

    let nearCar: BuiltVehicle | null = null;
    if (!this.activeVehicle) {
      let bestDist = 7.5;
      for (const v of this.vehicles) {
        const d = Math.hypot(pos.x - v.pos.x, pos.z - v.pos.z);
        const maxRange = v.isBoat ? 9.5 : v.aiMode === 'cruise' ? 6.5 : 5.4;
        if (d < maxRange && d < bestDist) {
          bestDist = d;
          nearCar = v;
        }
      }
    }
    this.nearbyVehicle = nearCar;

    const doorBuilding = !this.activeVehicle?.isBoat ? getBuildingAtDoor(pos.x, pos.z) : null;
    this.nearbyBuilding = doorBuilding;
    this.nearbyBuildingAction = doorBuilding ? 'enter' : null;

    let nearNpc: PedestrianNpc | null = null;
    if (!this.activeVehicle) {
      let bestNpcDist = 3.4;
      for (const npc of this.npcs) {
        if (npc.fleeTimer > 0) continue;
        const d = Math.hypot(pos.x - npc.x, pos.z - npc.z);
        if (d < bestNpcDist) {
          bestNpcDist = d;
          nearNpc = npc;
        }
      }
    }
    this.nearbyNpc = nearNpc;

    let nearMetro: MetroStationDefinition | null = null;
    if (!this.activeVehicle) {
      for (const st of METRO_STATIONS) {
        const d = Math.hypot(pos.x - st.position[0], pos.z - st.position[2]);
        if (d < 5.5) {
          nearMetro = st;
          break;
        }
      }
    }
    this.nearbyMetro = nearMetro;

    let nearMission: string | null = null;
    if (!this.activeMissionId) {
      for (const mission of MISSIONS) {
        if (this.completedMissions.has(mission.id)) continue;
        const d = Math.hypot(pos.x - mission.startPos[0], pos.z - mission.startPos[2]);
        if (d < 6.5) {
          nearMission = mission.id;
          break;
        }
      }
    }
    this.nearbyMissionId = nearMission;

    for (const med of MEDALLIONS) {
      if (this.collected.has(med.id)) continue;
      const dx = pos.x - med.position[0];
      const dy = pos.y + 1.0 - med.position[1];
      const dz = pos.z - med.position[2];
      if (dx * dx + dy * dy + dz * dz < 12.0) {
        this.collected.add(med.id);
        this.persistProgress();
        this.addCash(300);
        const mesh = this.city?.medallionMeshes.get(med.id);
        if (mesh) mesh.visible = false;
        this.sound.playMedallion();
        this.spawnBurst(med.position[0], med.position[1] + 0.5, med.position[2], 0xffd25a, 20);
        this.callbacks.onMedallionCollected(med.id, this.collected.size);
      }
    }
  }

  private emitHudSnapshot(webglError?: string | null) {
    const pos = this.insideBuilding
      ? new THREE.Vector3(
          this.insideBuilding.doorPosition[0],
          0,
          this.insideBuilding.doorPosition[2]
        )
      : this.activeVehicle
      ? this.activeVehicle.pos
      : this.footState.playerPos;

    const blips = this.webglReady
      ? buildMinimapBlips({
          vehicles: this.vehicles,
          activeVehicle: this.activeVehicle,
          roadblocks: this.roadblocks,
          helicopter: this.helicopter,
          wantedStars: this.drvState.wantedStars,
          activeMissionId: this.activeMissionId,
          activeMissionStepIndex: this.activeMissionStepIndex,
          completedMissions: this.completedMissions,
          playerX: pos.x,
          playerZ: pos.z,
          collectedMedallions: this.collected,
        })
      : [];

    const activeMission = this.activeMissionId
      ? MISSIONS.find((m) => m.id === this.activeMissionId)
      : null;

    const activeMissionLabel = computeActiveMissionLabel(
      activeMission,
      this.activeMissionStepIndex,
      this.drvState.wantedStars,
      this.drvState.challengeRadars,
      this.drvState.challengeJumps,
      this.drvState.challengeDriftScore
    );
    const activeMissionControlHint = activeMission
      ? activeMission.steps[this.activeMissionStepIndex]?.controlHint ?? null
      : null;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      sceneStatus: this.sceneStatus,
      currentDistrict: this.insideBuilding
        ? this.insideBuilding.name
        : resolveDistrictName(pos.x, pos.z),
      nearbyMonumentId: this.nearbyMonumentId,
      nearbyVehicleName: this.nearbyVehicle ? this.nearbyVehicle.name : null,
      nearbyMissionId: this.nearbyMissionId,
      nearbyMetroName: this.nearbyMetro
        ? `${this.nearbyMetro.name} → ${this.nearbyMetro.nextName}`
        : null,
      nearbyNpcLabel: this.nearbyNpc ? `${this.nearbyNpc.name} (${this.nearbyNpc.role})` : null,
      nearbyBuildingLabel: this.nearbyBuilding
        ? this.nearbyBuildingAction === 'service'
          ? this.nearbyBuilding.serviceLabel
          : this.nearbyBuilding.name
        : null,
      nearbyBuildingAction: this.nearbyBuildingAction,
      insideBuildingName: this.insideBuilding ? this.insideBuilding.name : null,
      discoveredMonuments: Array.from(this.discovered),
      collectedMedallions: Array.from(this.collected),
      solvedQuizzes: Array.from(this.solvedQuizzes),
      completedMissions: Array.from(this.completedMissions),
      activeMissionId: this.activeMissionId,
      activeMissionStepIndex: this.activeMissionStepIndex,
      activeMissionLabel,
      activeMissionControlHint,
      activeMissionTimer: Math.max(0, Math.ceil(this.activeMissionTimer)),
      activeChallengeProgress: activeMission
        ? {
            jumps: this.drvState.challengeJumps,
            radars: this.drvState.challengeRadars,
            driftScore: Math.round(this.drvState.challengeDriftScore),
            evadeTimerSec: Math.round(this.challengeEvadeClock),
          }
        : null,
      suggestGarageUpgrade: this.suggestGarageUpgrade,
      introCompletionSummary: this.introCompletionSummary,
      timeOfDay: this.currentTimeOfDay,
      cameraMode: this.cameraMode,
      inspectingMonumentId: this.inspectingMonumentId,
      playerHeadingRad: this.activeVehicle ? this.activeVehicle.yaw : this.footState.playerYaw,
      playerX: pos.x,
      playerZ: pos.z,
      isSprinting: this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight'),
      isBraking: this.drvState.isBraking,
      inVehicle: Boolean(this.activeVehicle),
      inBoat: Boolean(this.activeVehicle?.isBoat),
      inBike: Boolean(this.activeVehicle?.isBike),
      vehicleName: this.activeVehicle ? this.activeVehicle.name : null,
      vehicleHealth: this.activeVehicle ? Math.round(this.activeVehicle.health) : 100,
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 4.2) : 0,
      nitroCharge: this.drvState.nitroCharge,
      nitroActive: this.drvState.nitroActive,
      driftComboScore: Math.round(this.drvState.driftComboScore),
      comboMultiplier: this.drvState.comboMultiplier ?? 1,
      comboTimer: this.drvState.comboTimer ?? 0,
      surfaceType: this.drvState.surfaceType ?? 'asphalt',
      missionResultSummary: this.missionResultSummary,
      playerHealth: Math.round(this.playerHealth),
      cash: this.cash,
      wantedStars: this.drvState.wantedStars,
      wantedEvadeProgress:
        this.drvState.wantedStars > 0
          ? Math.min(1, this.drvState.wantedEvadeTimer / (this.activeVehicle?.kind === 'taxi' ? 7.5 : 10))
          : 0,
      stealthEvading: this.stealthEvading,
      fragileShockAlert: this.fragileShockAlertTimer > 0,
      roadblockCount: this.roadblocks.filter((r) => r.active && !r.breached).length,
      helicopterActive: Boolean(this.helicopter?.active),
      inHeliSpotlight: this.inHeliSpotlight,
      bustedReason: this.bustedReason,
      canSecondWind: !this.secondWindUsedInRun,
      radioStation: this.radioStation,
      radioHeadline: this.radioHeadline,
      republiqueChantLine: this.republiqueChantLine,
      streetChatter: this.chatterState.text,
      activeDialog: this.activeDialog,
      garage: {
        ...this.garageSave,
        cash: this.cash,
        unlockedVehicles: [...this.garageSave.unlockedVehicles],
        upgrades: { ...this.garageSave.upgrades },
        records: {
          ...this.garageSave.records,
          challengesById: { ...this.garageSave.records.challengesById },
        },
        progress: {
          discoveredMonuments: Array.from(this.discovered),
          collectedMedallions: Array.from(this.collected),
          solvedQuizzes: Array.from(this.solvedQuizzes),
          completedMissions: Array.from(this.completedMissions),
        },
      },
      blips,
      webglError: webglError !== undefined ? webglError : this.webglErrorMessage,
    });
  }

  public dispose() {
    this.disposed = true;
    if (this.frameId) {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.frameId);
      }
      if (typeof window !== 'undefined') {
        window.clearTimeout(this.frameId);
      }
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('blur', this.onBlur);
      window.removeEventListener('pointermove', this.onPointerMove);
      window.removeEventListener('pointerup', this.onPointerUp);
    }

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.removeEventListener('pointerdown', this.onPointerDown);
      dom.removeEventListener('wheel', this.onWheel);
      dom.removeEventListener('webglcontextlost', this.onContextLost);
      dom.removeEventListener('webglcontextrestored', this.onContextRestored);
      if (dom.parentElement === this.container) {
        this.container.removeChild(dom);
      }
    }

    if (this.scene) {
      disposeObject3D(this.scene, true);
      this.scene.environment?.dispose();
    }
    this.composer?.dispose();
    this.composerTarget?.dispose();
    this.mats?.dispose();
    this.textures?.dispose();
    this.renderer?.dispose();
  }
}

export { resolveWorldCollisions };
