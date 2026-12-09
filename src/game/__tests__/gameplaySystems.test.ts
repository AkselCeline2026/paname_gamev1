import * as THREE from 'three';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FirstDeliveryModal } from '../../components/FirstDeliveryModal';
import { GameHud } from '../../components/GameHud';
import { GarageModal } from '../../components/GarageModal';
import { MissionResultModal } from '../../components/MissionResultModal';
import { MonumentCodexModal } from '../../components/MonumentCodexModal';
import { TitleScreen } from '../../components/TitleScreen';
import { SoundEngine } from '../audio/soundEngine';
import {
  computeMissionDurationRange,
  FANFARE_PASSIONS_LINES,
  GARAGE_SPOTS,
  MEDALLIONS,
  MISSIONS,
  MONUMENTS,
  ROADWORK_ZONES,
  SPEED_RADARS,
} from '../data/monuments';
import {
  createDefaultGarageSave,
  GARAGE_CATALOG,
  getAffordableGarageRecommendation,
  getUpgradeCost,
} from '../data/persistence';
import { resolveWorldCollisions } from '../three/collisionSystem';
import { buildMinimapBlips } from '../three/minimapBuilder';
import {
  computeActiveMissionLabel,
  computeChallengeCompletionScore,
  MissionRuntimeState,
  updateWantedAndMissionsState,
} from '../three/missionChallengeSystem';
import {
  computeGuidedWaypoints,
  resolveMissionGuideTarget,
} from '../three/missionGuide';
import { ParisEngine } from '../three/ParisEngine';
import {
  DrivingRuntimeState,
  TouchInputState,
  updateDrivenVehicleState,
} from '../three/playerVehicleController';
import { createParisSkyDome, TIME_PRESETS } from '../three/cameraRig';
import type { ParisMaterials } from '../three/materials';
import { createParisMaterials } from '../three/materials';
import { buildPlaceDeLaRepublique } from '../three/monumentsBuilder';
import { updateRoadblocksAndHelicopter, updateTrafficAndPursuitVehicles } from '../three/policeAiSystem';
import {
  isInSeineWater,
  resolveDistrictName,
  seineCenterZ,
  surfaceTypeAt,
  WORLD_COLLIDERS,
} from '../three/terrain';
import { createParisTextures } from '../three/textures';
import { createPoliceRoadblock, createVehicleMesh, VEHICLE_SPECS } from '../three/vehiclesBuilder';
import { HudSnapshot, MissionResultSummary } from '../types';

const NO_TOUCH: TouchInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  brake: false,
  nitro: false,
};

function createDrvState(): DrivingRuntimeState {
  return {
    nitroCharge: 1,
    nitroActive: false,
    nitroWasActive: false,
    driftComboScore: 0,
    driftActive: false,
    driftSlipAngle: 0,
    isBraking: false,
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
}

function createStubCallbacks() {
  return {
    onHudUpdate: vi.fn(),
    onMonumentDiscovered: vi.fn(),
    onMedallionCollected: vi.fn(),
    onToast: vi.fn(),
    onInteractMonument: vi.fn(),
    onToggleCodex: vi.fn(),
    onToggleGarage: vi.fn(),
    onTogglePause: vi.fn(),
    onToggleHud: vi.fn(),
    onToggleMute: vi.fn(),
  };
}

describe('collisionSystem', () => {
  it('blocks players from entering the Seine channel and returns push-out normals on building boxes', () => {
    const riverZ = seineCenterZ(0);
    const blocked = resolveWorldCollisions(0, riverZ, 0, 0.65, 0, riverZ + 22);
    expect(blocked.z).toBe(riverZ + 22);
    expect(blocked.hit).toBe(true);

    const resolvedBox = resolveWorldCollisions(
      0,
      0,
      0,
      0.5,
      -5,
      0,
      [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2 }]
    );
    expect(resolvedBox.x).toBe(-2.5);
    expect(resolvedBox.hit).toBe(true);
    expect(resolvedBox.normalX).toBe(-1);
    expect(resolvedBox.normalZ).toBe(0);
  });
});

describe('driving physics & vehicle differentiation', () => {
  it('differentiates scooter, vintage2cv, and sport handling profiles', () => {
    expect(VEHICLE_SPECS.scooter.handling.rollFactor).toBeGreaterThan(
      VEHICLE_SPECS.sport.handling.rollFactor
    );
    expect(VEHICLE_SPECS.vintage2cv.handling.rollFactor).toBeGreaterThan(
      VEHICLE_SPECS.sport.handling.rollFactor
    );
    expect(VEHICLE_SPECS.sport.handling.maxSlipRad).toBeGreaterThan(
      VEHICLE_SPECS.scooter.handling.maxSlipRad
    );
    expect(VEHICLE_SPECS.sport.handling.brakeDecel).toBeGreaterThan(
      VEHICLE_SPECS.vintage2cv.handling.brakeDecel
    );
  });

  it('brakes smoothly before reversing and slides along walls on shallow scrapes', () => {
    const sound = new SoundEngine();
    const garageSave = createDefaultGarageSave();
    const car = createVehicleMesh('test-sport', 'sport', 0, 0, -58, 0, 'parked');
    car.speed = 20;
    const drv = createDrvState();

    // Pressing backward while moving forward triggers braking rather than immediate negative speed
    updateDrivenVehicleState(
      drv,
      {
        vehicle: car,
        heldKeys: new Set(['KeyS']),
        touchKeys: NO_TOUCH,
        garageSave,
        storefrontColliders: [],
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 1,
        sound,
        onAddCash: vi.fn(),
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.1
    );
    expect(drv.isBraking).toBe(true);
    expect(car.speed).toBeGreaterThan(0);
    expect(car.speed).toBeLessThan(20);

    // Shallow graze along a wall parallel to travel direction (Z-axis) slides instead of bouncing backwards
    const wallCollider = [{ minX: 1.0, maxX: 6.0, minZ: -80, maxZ: -40 }];
    car.pos.set(-0.4, 0, -58);
    car.yaw = 0.2;
    car.speed = 18;
    updateDrivenVehicleState(
      drv,
      {
        vehicle: car,
        heldKeys: new Set(['KeyW']),
        touchKeys: NO_TOUCH,
        garageSave,
        storefrontColliders: wallCollider,
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 1.1,
        sound,
        onAddCash: vi.fn(),
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.05
    );
    expect(car.speed).toBeGreaterThan(10);
  });
});

describe('missionChallengeSystem & durations', () => {
  it('computes the mission duration range directly from MISSIONS', () => {
    const range = computeMissionDurationRange(MISSIONS);
    expect(range).toEqual({ minSec: 65, maxSec: 120, label: '65 à 120 s' });

    const zone93 = MISSIONS.filter((m) => m.zoneId === '93');
    expect(zone93.length).toBeGreaterThan(0);
    expect(computeMissionDurationRange(zone93).minSec).toBe(70);
  });

  it('completes guided intro vehicle-mount step only on motorized vehicle and triggers onIntroCompleted', () => {
    const garageSave = createDefaultGarageSave();
    const completedMissions = new Set<string>();
    const sound = new SoundEngine();
    const onIntroCompleted = vi.fn();
    const scooter = createVehicleMesh('intro-scoot', 'scooter', -88, 0, 79, Math.PI, 'parked');

    const state: MissionRuntimeState = {
      activeMissionId: 'mission-intro-coursier',
      activeMissionStepIndex: 0,
      activeMissionTimer: 120,
      challengeJumps: 0,
      challengeRadars: 0,
      challengeDriftScore: 0,
      challengeEvadeClock: 0,
      wantedStars: 0,
      wantedEvadeTimer: 0,
      policeSpawnTimer: 0,
      inHeliSpotlight: false,
    };

    // On foot right at scooter spot: Step 0 must NOT complete yet
    updateWantedAndMissionsState(
      state,
      {
        vehicles: [scooter],
        activeVehicle: null,
        playerPos: new THREE.Vector3(-88, 0, 79),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
        onIntroCompleted,
      },
      0.016
    );
    expect(state.activeMissionStepIndex).toBe(0);

    // Mounted on scooter: Step 0 advances to Step 1
    updateWantedAndMissionsState(
      state,
      {
        vehicles: [scooter],
        activeVehicle: scooter,
        playerPos: new THREE.Vector3(-88, 0, 79),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
        onIntroCompleted,
      },
      0.016
    );
    expect(state.activeMissionStepIndex).toBe(1);

    // Arrive at Bistrot Le Zinc -> Step 2, then Tour Eiffel -> completes & fires onIntroCompleted
    scooter.pos.set(-66, 0, 62);
    updateWantedAndMissionsState(
      state,
      {
        vehicles: [scooter],
        activeVehicle: scooter,
        playerPos: new THREE.Vector3(-66, 0, 62),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
        onIntroCompleted,
      },
      0.016
    );
    expect(state.activeMissionStepIndex).toBe(2);

    scooter.pos.set(-88, 0, 56);
    updateWantedAndMissionsState(
      state,
      {
        vehicles: [scooter],
        activeVehicle: scooter,
        playerPos: new THREE.Vector3(-88, 0, 56),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
        onIntroCompleted,
      },
      0.016
    );
    expect(completedMissions.has('mission-intro-coursier')).toBe(true);
    expect(onIntroCompleted).toHaveBeenCalledWith(700);
  });

  it('computes intact vehicle bonus and completion score accurately', () => {
    const livraison = MISSIONS.find((m) => m.id === 'mission-rive-gauche')!;
    const withBonus = computeChallengeCompletionScore(livraison, 25, 92, 120, 2);
    const withoutBonus = computeChallengeCompletionScore(livraison, 25, 25, 120, 2);

    expect(withBonus.intactBonus).toBe(400);
    expect(withoutBonus.intactBonus).toBe(0);
    expect(withBonus.totalReward - withoutBonus.totalReward).toBe(400);
  });

  it('completes stunt-radar express challenge when radar, jump, and drift goals are met', () => {
    const garageSave = createDefaultGarageSave();
    const completedMissions = new Set<string>();
    const sound = new SoundEngine();
    let earned = 0;
    let persisted = false;
    const toasts: string[] = [];

    const state: MissionRuntimeState = {
      activeMissionId: 'mission-radar-cascades',
      activeMissionStepIndex: 0,
      activeMissionTimer: 42,
      challengeJumps: 2,
      challengeRadars: 2,
      challengeDriftScore: 500,
      challengeEvadeClock: 18,
      wantedStars: 1,
      wantedEvadeTimer: 0,
      policeSpawnTimer: 0,
      inHeliSpotlight: false,
    };

    const label = computeActiveMissionLabel(
      MISSIONS.find((m) => m.id === 'mission-radar-cascades'),
      0,
      1,
      2,
      2,
      500
    );
    expect(label).toContain('Radars 2/2');

    updateWantedAndMissionsState(
      state,
      {
        vehicles: [],
        activeVehicle: null,
        playerPos: new THREE.Vector3(),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: (d) => {
          earned += d;
        },
        onPersistProgress: () => {
          persisted = true;
        },
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: (m) => toasts.push(m),
      },
      0.016
    );

    expect(completedMissions.has('mission-radar-cascades')).toBe(true);
    expect(state.activeMissionId).toBeNull();
    expect(earned).toBeGreaterThan(0);
    expect(persisted).toBe(true);
    expect(garageSave.records.challengesById['mission-radar-cascades']?.completions).toBe(1);
    expect(toasts.some((t) => t.includes('Défi réussi'))).toBe(true);
  });
});

describe('Garage progression & Tour Eiffel medallion integrity', () => {
  it('keeps 3 medallions per monument (21 total) and guides discretely toward Tour Eiffel medallion via minimap blips', () => {
    expect(MEDALLIONS).toHaveLength(MONUMENTS.length * 3);
    expect(MEDALLIONS).toHaveLength(21);
    const eiffelMed = MEDALLIONS.find((m) => m.id === 'med-eiffel-1');
    expect(eiffelMed?.position).toEqual([-88, 1.4, 56]);

    const blips = buildMinimapBlips({
      vehicles: [],
      activeVehicle: null,
      roadblocks: [],
      helicopter: null,
      wantedStars: 0,
      activeMissionId: null,
      activeMissionStepIndex: 0,
      completedMissions: new Set(['mission-intro-coursier']),
      playerX: -88,
      playerZ: 60,
      collectedMedallions: new Set(),
    });
    expect(blips.some((b) => b.kind === 'medallion' && b.x === -88 && b.z === 56)).toBe(true);
  });

  it('recommends a real purchasable garage vehicle or upgrade using garage pricing rules', () => {
    const garageAfterIntro = createDefaultGarageSave();
    garageAfterIntro.cash = 1350; // 650 € initial + 700 € Premier Colis
    const recVehicle = getAffordableGarageRecommendation(garageAfterIntro);
    expect(recVehicle?.kind).toBe('vehicle');
    expect(recVehicle?.title).toBe('Fourgonnette Paname Express');
    expect(recVehicle?.price).toBe(
      GARAGE_CATALOG.find((c) => c.id === 'van')?.price
    );

    const garageUpgradeOnly = createDefaultGarageSave();
    garageUpgradeOnly.cash = 700; // below 1200 € van, enough for 600 € Lv1 upgrade
    const recUpgrade = getAffordableGarageRecommendation(garageUpgradeOnly);
    expect(recUpgrade?.kind).toBe('upgrade');
    expect(recUpgrade?.price).toBe(getUpgradeCost(0));
  });
});

describe('ParisEngine WebGL readiness & non-3D fallback', () => {
  it('stays on current screen, blocks 3D launches, and keeps non-3D codex/garage accessible without WebGL', () => {
    const snapshots: HudSnapshot[] = [];
    const fakeContainer = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
    const sound = new SoundEngine();

    const callbacks = {
      ...createStubCallbacks(),
      onHudUpdate: (snap: HudSnapshot) => snapshots.push(snap),
    };
    const engine = new ParisEngine(fakeContainer, sound, callbacks);

    expect(snapshots[0].sceneStatus).toBe('unavailable');
    expect(snapshots[0].webglError).toBeTruthy();
    expect(engine.isSceneReady()).toBe(false);

    // 3D actions return false and keep phase at 'title'
    expect(engine.startCourierCampaign()).toBe(false);
    expect(engine.startExploring()).toBe(false);
    expect(engine.startMission('mission-intro-coursier', true)).toBe(false);
    expect(engine.teleportToMonument('eiffel')).toBe(false);
    expect(engine.inspectMonument('eiffel')).toBe(false);
    expect(engine.setPhase('playing')).toBe(false);
    expect(snapshots[snapshots.length - 1].phase).toBe('title');

    // Non-3D screens & garage management remain functional
    expect(engine.setPhase('codex')).toBe(true);
    expect(snapshots[snapshots.length - 1].phase).toBe('codex');

    expect(engine.setPhase('garage')).toBe(true);
    expect(snapshots[snapshots.length - 1].phase).toBe('garage');

    engine.grantRewardedCash(600);
    engine.unlockGarageVehicle('van');
    engine.selectGarageVehicle('van');
    const lastSnap = snapshots[snapshots.length - 1];
    expect(lastSnap.garage.unlockedVehicles).toContain('van');
    expect(lastSnap.garage.selectedVehicle).toBe('van');
    expect(engine.deliverGarageVehicle()).toBe(false);

    expect(() => engine.dispose()).not.toThrow();
  });

  it('allows launches when the 3D scene is ready', () => {
    const snapshots: HudSnapshot[] = [];
    const fakeContainer = { clientWidth: 800, clientHeight: 600 } as unknown as HTMLElement;
    const sound = new SoundEngine();
    const engine = new ParisEngine(fakeContainer, sound, {
      ...createStubCallbacks(),
      onHudUpdate: (snap) => snapshots.push(snap),
    });

    // Simulate a ready WebGL context on the engine instance to verify the ready gate directly
    const internal = engine as unknown as {
      webglReady: boolean;
      sceneStatus: 'loading' | 'ready' | 'unavailable';
      scene: THREE.Scene | null;
      camera: THREE.PerspectiveCamera | null;
      renderer: THREE.WebGLRenderer | null;
      player: { root: THREE.Group } | null;
      webglErrorMessage: string | null;
    };
    internal.webglReady = true;
    internal.sceneStatus = 'ready';
    internal.webglErrorMessage = null;
    internal.scene = new THREE.Scene();
    internal.camera = new THREE.PerspectiveCamera();
    internal.renderer = { dispose: vi.fn() } as unknown as THREE.WebGLRenderer;
    internal.player = { root: new THREE.Group() };

    expect(engine.isSceneReady()).toBe(true);
    expect(engine.startExploring()).toBe(true);
    expect(snapshots[snapshots.length - 1].phase).toBe('playing');
    expect(engine.teleportToMonument('louvre')).toBe(true);
    expect(engine.inspectMonument('eiffel')).toBe(true);
    expect(snapshots[snapshots.length - 1].inspectingMonumentId).toBe('eiffel');
    engine.dispose();
  });
});

describe('UI components & mobile touch HUD', () => {
  it('renders TitleScreen initiation badge and inline WebGL blocked message', () => {
    const html = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        introCompleted: false,
        sceneStatus: 'unavailable',
        sceneError: 'WebGL indisponible',
        blockedActionMessage: 'Rendu 3D indisponible pour Premier Colis.',
        onStartCourierCampaign: vi.fn(),
        onStartFreeMode: vi.fn(),
        onStartChallengesMode: vi.fn(),
        onOpenGarage: vi.fn(),
      })
    );
    expect(html).toContain('Mission d’initiation');
    expect(html).toContain('Premier Colis à Paname');
    expect(html).toContain('Rendu 3D indisponible');
    expect(html).toContain('Rendu 3D indisponible pour Premier Colis.');
    expect(html).toContain('Contrats, Records &amp; Monuments');
    expect(html).toContain('Garage');
  });

  it('renders MonumentCodexModal with computed duration range, sector 93 contracts, and GarageModal rules', () => {
    const codexHtml = renderToStaticMarkup(
      React.createElement(MonumentCodexModal, {
        initialMonumentId: null,
        sceneStatus: 'unavailable',
        sceneError: 'WebGL indisponible',
        discoveredMonuments: ['eiffel'],
        collectedMedallions: [],
        solvedQuizzes: [],
        completedMissions: [],
        activeMissionId: null,
        records: createDefaultGarageSave().records,
        onClose: vi.fn(),
        onTeleport: () => false,
        onInspect: () => false,
        onSolveQuiz: vi.fn(),
        onQuizAttemptSound: vi.fn(),
        onStartMission: () => false,
      })
    );
    expect(codexHtml).toContain('65 à 120 s');
    expect(codexHtml).toContain('Mission d’initiation');
    expect(codexHtml).toContain('Secteur 93');
    expect(codexHtml).toContain('Portes Nord &amp; Canal');
    expect(codexHtml).toContain('Livraison Express Portes Nord (93)');

    const garageHtml = renderToStaticMarkup(
      React.createElement(GarageModal, {
        garage: createDefaultGarageSave(),
        sceneStatus: 'unavailable',
        sceneError: 'WebGL indisponible',
        onClose: vi.fn(),
        onUnlockVehicle: vi.fn(),
        onSelectVehicle: vi.fn(),
        onSelectPaint: vi.fn(),
        onBuyUpgrade: vi.fn(),
        onDeliverVehicle: () => false,
        onWatchSponsorAd: vi.fn(),
      })
    );
    expect(garageHtml).toContain('Fourgonnette Paname Express');
    expect(garageHtml).toContain('1 200 €');
    expect(garageHtml).toContain('Livrer et conduire');
    expect(garageHtml).toContain('Passe entre les plots de chantiers');
  });

  it('renders FirstDeliveryModal and GameHud with mobile radar and touch button discoverability', () => {
    const garage = createDefaultGarageSave();
    garage.cash = 1350;
    const modalHtml = renderToStaticMarkup(
      React.createElement(FirstDeliveryModal, {
        summary: {
          missionTitle: 'Premier Colis à Paname',
          rewardCash: 700,
          newBalance: 1350,
          nearbyEiffelMedallionId: 'med-eiffel-1',
          nearbyEiffelMedallionHint: 'Sous la grande arche de la Tour Eiffel',
        },
        garage,
        onOpenGarage: vi.fn(),
        onContinue: vi.fn(),
      })
    );
    expect(modalHtml).toContain('+700 €');
    expect(modalHtml).toContain('1 350 €');
    expect(modalHtml).toContain('Fourgonnette Paname Express');
    expect(modalHtml).toContain('Aller au Garage');
    expect(modalHtml).toContain('Sous la grande arche de la Tour Eiffel');

    const hudHtml = renderToStaticMarkup(
      React.createElement(GameHud, {
        hud: {
          phase: 'playing',
          sceneStatus: 'ready',
          currentDistrict: 'Champ-de-Mars · VIIe',
          nearbyMonumentId: 'eiffel',
          nearbyVehicleName: 'Scooter Paname 300',
          nearbyMissionId: null,
          nearbyMetroName: null,
          nearbyNpcLabel: null,
          nearbyBuildingLabel: null,
          nearbyBuildingAction: null,
          insideBuildingName: null,
          discoveredMonuments: ['eiffel'],
          collectedMedallions: [],
          solvedQuizzes: [],
          completedMissions: [],
          activeMissionId: 'mission-intro-coursier',
          activeMissionStepIndex: 0,
          activeMissionLabel: 'Enfourchez le Scooter Paname garé devant vous',
          activeMissionControlHint: 'Touchez « Monter » (ou appuyez sur F)',
          activeMissionTimer: 118,
          activeChallengeProgress: null,
          suggestGarageUpgrade: false,
          introCompletionSummary: null,
          timeOfDay: 'golden',
          cameraMode: 'third-person',
          inspectingMonumentId: null,
          playerHeadingRad: Math.PI,
          playerX: -88,
          playerZ: 82,
          isSprinting: false,
          isBraking: false,
          inVehicle: false,
          inBoat: false,
          inBike: false,
          vehicleName: null,
          vehicleHealth: 100,
          speedKmh: 0,
          nitroCharge: 1,
          nitroActive: false,
          driftComboScore: 0,
          comboMultiplier: 2,
          comboTimer: 4.5,
          surfaceType: 'cobble',
          missionResultSummary: null,
          playerHealth: 100,
          cash: 650,
          wantedStars: 0,
          wantedEvadeProgress: 0,
          roadblockCount: 0,
          helicopterActive: false,
          inHeliSpotlight: false,
          bustedReason: null,
          canSecondWind: true,
          radioStation: 'frenchtouch',
          radioHeadline: null,
          streetChatter: null,
          activeDialog: null,
          garage,
          blips: [{ x: -88, z: 56, kind: 'medallion' }],
          webglError: null,
        },
        muted: false,
        dockCollapsed: true,
        toastText: null,
        onToggleDock: vi.fn(),
        onToggleMute: vi.fn(),
        onOpenCodex: vi.fn(),
        onOpenGarage: vi.fn(),
        onDismissGarageSuggestion: vi.fn(),
        onOpenPause: vi.fn(),
        onChangeTime: vi.fn(),
        onChangeCamera: vi.fn(),
        onTeleport: vi.fn(),
        onStopInspection: vi.fn(),
        onToggleVehicle: vi.fn(),
        onStartMission: vi.fn(),
        onCycleRadio: vi.fn(),
        onUseMetro: vi.fn(),
        onTalkNpc: vi.fn(),
        onBuildingInteract: vi.fn(),
        onPunch: vi.fn(),
        onTouchControl: vi.fn(),
      })
    );
    expect(hudHtml).toContain('Tactile');
    expect(hudHtml).toContain('aria-label="Radar de Paris"');
    expect(hudHtml).not.toContain('hidden sm:flex flex-col items-center p-1');
    expect(hudHtml).toContain('Monter ·');
    expect(hudHtml).toContain('Scooter Paname 300');
  });
});

describe('Seine river & mission ground guidance', () => {
  it('keeps the Seine open under bridges except on bridge decks and Île de la Cité', () => {
    expect(isInSeineWater(-40, 6)).toBe(false);
    expect(isInSeineWater(-62, 6)).toBe(true);
    expect(isInSeineWater(86, 12)).toBe(false);
  });

  it('routes ground guidance across the nearest bridge when crossing the Seine on land, and directly when in a boat', () => {
    const landCross = computeGuidedWaypoints(-66, 62, -4, -61, false);
    expect(landCross.length).toBe(4);
    expect(landCross[1].x).toBe(-40);

    const sameSide = computeGuidedWaypoints(-88, 82, -66, 62, false);
    expect(sameSide).toHaveLength(2);

    const toIsland = computeGuidedWaypoints(36, -24, 68, 12, false);
    expect(toIsland.length).toBe(4);
    expect(toIsland[1].x).toBe(62);

    const boatRoute = computeGuidedWaypoints(-80, 16, 62, 2, true);
    expect(boatRoute).toHaveLength(2);
  });

  it('resolves active step targets, stunt-radar targets, and null for free-roam evasion', () => {
    const introTarget = resolveMissionGuideTarget('mission-intro-coursier', 1, 0, 0, -88, 79);
    expect(introTarget).toEqual({ x: -66, y: 0, z: 62 });

    const radarTarget = resolveMissionGuideTarget('mission-radar-cascades', 0, 0, 0, -60, -42);
    expect(radarTarget).toEqual({ x: -56, y: 0, z: -40 });

    const rampTarget = resolveMissionGuideTarget('mission-radar-cascades', 0, 2, 0, -42, -22);
    expect(rampTarget).toEqual({ x: -46, y: 0, z: -24 });

    const evasionTarget = resolveMissionGuideTarget('mission-evasion-etoile', 0, 0, 0, -82, -56);
    expect(evasionTarget).toBeNull();

    const cooldowns = new Map<string, number>([['radar-champs', 8.0]]);
    const readyRadarTarget = resolveMissionGuideTarget(
      'mission-radar-cascades',
      0,
      0,
      0,
      -55,
      -42,
      cooldowns
    );
    expect(readyRadarTarget).not.toEqual({ x: -56, y: 0, z: -40 });
  });
});

describe('Gameplay enhancements: surfaces, near-miss combo, bridge police AI & mission results', () => {
  it('classifies Paris terrain surfaces across water, parks, cobbles, and asphalt', () => {
    expect(surfaceTypeAt(0, seineCenterZ(0))).toBe('water');
    expect(surfaceTypeAt(-88, 68)).toBe('park');
    expect(surfaceTypeAt(-40, 6)).toBe('cobble'); // Pont Alexandre III
    expect(surfaceTypeAt(80, 12)).toBe('cobble'); // Île de la Cité
    expect(surfaceTypeAt(-10, -58)).toBe('asphalt'); // Rue de Rivoli
  });

  it('triggers near-miss combo scaling and nitro bonus when grazing traffic at speed', () => {
    const sound = new SoundEngine();
    const garageSave = createDefaultGarageSave();
    const playerCar = createVehicleMesh('player-sport', 'sport', 0, 0, -56, Math.PI / 2, 'parked');
    playerCar.speed = 24;
    const trafficCar = createVehicleMesh('npc-taxi', 'taxi', 1.2, 0, -59.8, Math.PI / 2, 'cruise', -59.8, 1);

    const drv = createDrvState();
    drv.nitroCharge = 0.5;
    drv.comboMultiplier = 1;
    drv.comboTimer = 0;

    updateDrivenVehicleState(
      drv,
      {
        vehicle: playerCar,
        vehicles: [playerCar, trafficCar],
        nearMissCooldowns: new Map(),
        heldKeys: new Set(['KeyW']),
        touchKeys: NO_TOUCH,
        garageSave,
        storefrontColliders: [],
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 2,
        sound,
        onAddCash: vi.fn(),
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.05
    );

    expect(drv.comboMultiplier).toBe(2);
    expect(drv.nitroCharge).toBeGreaterThan(0.5);
    expect(drv.challengeDriftScore).toBeGreaterThanOrEqual(100);
  });

  it('routes police across Seine bridges and supports multi-axis cruising traffic', () => {
    const sound = new SoundEngine();
    const cop = createVehicleMesh('police-1', 'police', -60, 0, -40, 0, 'chase');
    const nsTaxi = createVehicleMesh('ns-taxi', 'taxi', -40, 0, 20, 0, 'cruise', -40, 1, undefined, 'z');
    nsTaxi.speed = 12;

    const playerPos = new THREE.Vector3(-60, 0, 60);
    updateTrafficAndPursuitVehicles(
      {
        vehicles: [cop, nsTaxi],
        activeVehicle: null,
        playerPos,
        playerHealth: 100,
        pinnedTimer: 0,
        wantedStars: 2,
        storefrontColliders: [],
        sound,
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onSetShakeAndHitstop: vi.fn(),
        onBustedArrested: vi.fn(),
      },
      0.1,
      1
    );

    // Police unit on North bank should steer toward Pont Alexandre III (-40) instead of straight south into Seine
    expect(cop.pos.x).toBeGreaterThan(-60);
    // North-south cruising vehicle moves along Z
    expect(nsTaxi.pos.z).toBeGreaterThan(20);
  });

  it('fires onMissionResult on challenge completion and timeout, and renders MissionResultModal', () => {
    const garageSave = createDefaultGarageSave();
    const completedMissions = new Set<string>();
    const sound = new SoundEngine();
    const results: MissionResultSummary[] = [];

    const state: MissionRuntimeState = {
      activeMissionId: 'mission-champs-sprint',
      activeMissionStepIndex: 0,
      activeMissionTimer: 0.01,
      challengeJumps: 0,
      challengeRadars: 0,
      challengeDriftScore: 0,
      challengeEvadeClock: 0,
      wantedStars: 0,
      wantedEvadeTimer: 0,
      policeSpawnTimer: 0,
      inHeliSpotlight: false,
    };

    updateWantedAndMissionsState(
      state,
      {
        vehicles: [],
        activeVehicle: null,
        playerPos: new THREE.Vector3(0, 0, 0),
        completedMissions,
        garageSave,
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
        onMissionResult: (summary) => results.push(summary),
      },
      0.05
    );

    expect(results).toHaveLength(1);
    expect(results[0].success).toBe(false);

    const html = renderToStaticMarkup(
      React.createElement(MissionResultModal, {
        summary: {
          missionId: 'mission-champs-sprint',
          title: 'Grand Prix des Champs-Élysées',
          success: true,
          rewardCash: 1800,
          intactBonus: 0,
          score: 2300,
          timeRemainingSec: 25,
          isNewBest: true,
        },
        onReplay: vi.fn(),
        onClose: vi.fn(),
      })
    );
    expect(html).toContain('Grand Prix des Champs-Élysées');
    expect(html).toContain('Nouveau record personnel');
    expect(html).toContain('Rejouer ce défi');
  });

  it('triggers car horn when player blocks lane, emits police radar radii, accelerates stealth evasion, and renders fragile parcel gauge', () => {
    const sound = new SoundEngine();
    const hornSpy = vi.spyOn(sound, 'playCarHorn');
    const cruiseCar = createVehicleMesh('lane-taxi', 'taxi', -20, 0, -56, Math.PI / 2, 'cruise', -56, 1);
    cruiseCar.speed = 12;

    updateTrafficAndPursuitVehicles(
      {
        vehicles: [cruiseCar],
        activeVehicle: null,
        playerPos: new THREE.Vector3(-15, 0, -56),
        playerHealth: 100,
        pinnedTimer: 0,
        wantedStars: 0,
        storefrontColliders: [],
        sound,
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onSetShakeAndHitstop: vi.fn(),
        onBustedArrested: vi.fn(),
      },
      0.05,
      1
    );
    expect(hornSpy).toHaveBeenCalled();

    const chasingCop = createVehicleMesh('cop-chase', 'police', -50, 0, -56, 0, 'chase');
    const blips = buildMinimapBlips({
      vehicles: [chasingCop],
      activeVehicle: null,
      roadblocks: [],
      helicopter: null,
      wantedStars: 2,
      activeMissionId: null,
      activeMissionStepIndex: 0,
      completedMissions: new Set(),
      playerX: -20,
      playerZ: -56,
      collectedMedallions: new Set(),
    });
    const copBlip = blips.find((b) => b.kind === 'police');
    expect(copBlip?.radiusWorld).toBe(46);

    // Stealth alley evasion: building collider blocks line-of-sight between cop (-50) and player (-20)
    const wall = { minX: -36, maxX: -30, minZ: -64, maxZ: -48 };
    const stealthState: MissionRuntimeState = {
      activeMissionId: null,
      activeMissionStepIndex: 0,
      activeMissionTimer: 0,
      challengeJumps: 0,
      challengeRadars: 0,
      challengeDriftScore: 0,
      challengeEvadeClock: 0,
      wantedStars: 2,
      wantedEvadeTimer: 0,
      policeSpawnTimer: 0,
      inHeliSpotlight: false,
      stealthEvading: false,
    };
    updateWantedAndMissionsState(
      stealthState,
      {
        vehicles: [chasingCop],
        activeVehicle: null,
        playerPos: new THREE.Vector3(-20, 0, -56),
        storefrontColliders: [wall],
        completedMissions: new Set(),
        garageSave: createDefaultGarageSave(),
        sound,
        onSpawnPoliceBackup: vi.fn(),
        onAddCash: vi.fn(),
        onPersistProgress: vi.fn(),
        onUpdateCheckpointVisual: vi.fn(),
        onSpawnBurst: vi.fn(),
        onToast: vi.fn(),
      },
      1.0
    );
    expect(stealthState.stealthEvading).toBe(true);
    expect(stealthState.wantedEvadeTimer).toBeGreaterThan(2.0);

    const garage = createDefaultGarageSave();
    const fragileHudHtml = renderToStaticMarkup(
      React.createElement(GameHud, {
        hud: {
          phase: 'playing',
          sceneStatus: 'ready',
          currentDistrict: 'Île de la Cité · IVe',
          nearbyMonumentId: null,
          nearbyVehicleName: null,
          nearbyMissionId: null,
          nearbyMetroName: null,
          nearbyNpcLabel: null,
          nearbyBuildingLabel: null,
          nearbyBuildingAction: null,
          insideBuildingName: null,
          discoveredMonuments: [],
          collectedMedallions: [],
          solvedQuizzes: [],
          completedMissions: [],
          activeMissionId: 'mission-rive-gauche',
          activeMissionStepIndex: 1,
          activeMissionLabel: 'Livrez la mallette sous la Tour Eiffel',
          activeMissionControlHint: null,
          activeMissionTimer: 62,
          activeChallengeProgress: null,
          suggestGarageUpgrade: false,
          introCompletionSummary: null,
          timeOfDay: 'golden',
          cameraMode: 'third-person',
          inspectingMonumentId: null,
          playerHeadingRad: 0,
          playerX: -20,
          playerZ: -56,
          isSprinting: false,
          isBraking: false,
          inVehicle: true,
          inBoat: false,
          inBike: false,
          vehicleName: 'Scooter Paname 300',
          vehicleHealth: 78,
          speedKmh: 65,
          nitroCharge: 0.8,
          nitroActive: false,
          driftComboScore: 0,
          comboMultiplier: 3,
          comboTimer: 4,
          surfaceType: 'cobble',
          missionResultSummary: null,
          playerHealth: 100,
          cash: 1200,
          wantedStars: 2,
          wantedEvadeProgress: 0.4,
          stealthEvading: true,
          fragileShockAlert: true,
          roadblockCount: 0,
          helicopterActive: false,
          inHeliSpotlight: false,
          bustedReason: null,
          canSecondWind: true,
          radioStation: 'frenchtouch',
          radioHeadline: null,
          streetChatter: null,
          activeDialog: null,
          garage,
          blips,
          webglError: null,
        },
        muted: false,
        dockCollapsed: true,
        toastText: null,
        onToggleDock: vi.fn(),
        onToggleMute: vi.fn(),
        onOpenCodex: vi.fn(),
        onOpenGarage: vi.fn(),
        onDismissGarageSuggestion: vi.fn(),
        onOpenPause: vi.fn(),
        onChangeTime: vi.fn(),
        onChangeCamera: vi.fn(),
        onTeleport: vi.fn(),
        onStopInspection: vi.fn(),
        onToggleVehicle: vi.fn(),
        onStartMission: vi.fn(),
        onCycleRadio: vi.fn(),
        onUseMetro: vi.fn(),
        onTalkNpc: vi.fn(),
        onBuildingInteract: vi.fn(),
        onPunch: vi.fn(),
        onTouchControl: vi.fn(),
      })
    );
    expect(fragileHudHtml).toContain('Choc ! État du colis');
    expect(fragileHudHtml).toContain('Furtif · Ruelle');
    expect(fragileHudHtml).toContain('stroke-dasharray="3 2"');
  });

  it('enforces vehicle tactical roles (Scooter weaves roadblocks/works, Van breaches at 15 m/s, Taxi tolerates radars) and 45s Atelier Clandestin cooldown', () => {
    const sound = new SoundEngine();

    // 1. Scooter passes through active police roadblock & roadwork cones without collision damage
    const rbForScooter = createPoliceRoadblock('rb-1', 'Barrage Pont', 0, 0, 0, 0);
    rbForScooter.active = true;
    const scooter = createVehicleMesh('scoot', 'scooter', 0, 0, 1.5, 0, 'parked');
    scooter.speed = 20;
    updateRoadblocksAndHelicopter(
      {
        wantedStars: 3,
        insideBuilding: false,
        activeVehicle: scooter,
        playerPos: new THREE.Vector3(0, 0, 1.5),
        roadblocks: [rbForScooter],
        helicopter: null,
        sound,
        onAddCash: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onSetShakeAndHitstop: vi.fn(),
      },
      0.05,
      1
    );
    expect(rbForScooter.breached).toBe(false);
    expect(scooter.health).toBe(100);
    expect(scooter.speed).toBe(20);

    // 2. Van breaches roadblock at speed 15 whereas Sport bounces back at speed 15
    const rbForVan = createPoliceRoadblock('rb-2', 'Barrage Van', 0, 0, 0, 0);
    rbForVan.active = true;
    const van = createVehicleMesh('van-1', 'van', 0, 0, 1.5, 0, 'parked');
    van.speed = 15;
    updateRoadblocksAndHelicopter(
      {
        wantedStars: 3,
        insideBuilding: false,
        activeVehicle: van,
        playerPos: new THREE.Vector3(0, 0, 1.5),
        roadblocks: [rbForVan],
        helicopter: null,
        sound,
        onAddCash: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onSetShakeAndHitstop: vi.fn(),
      },
      0.05,
      1
    );
    expect(rbForVan.breached).toBe(true);

    const rbForSport = createPoliceRoadblock('rb-3', 'Barrage Sport', 0, 0, 0, 0);
    rbForSport.active = true;
    const sport = createVehicleMesh('sport-1', 'sport', 0, 0, 1.5, 0, 'parked');
    sport.speed = 15;
    updateRoadblocksAndHelicopter(
      {
        wantedStars: 3,
        insideBuilding: false,
        activeVehicle: sport,
        playerPos: new THREE.Vector3(0, 0, 1.5),
        roadblocks: [rbForSport],
        helicopter: null,
        sound,
        onAddCash: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onSetShakeAndHitstop: vi.fn(),
      },
      0.05,
      1
    );
    expect(rbForSport.breached).toBe(false);
    expect(sport.speed).toBeLessThan(0);

    // 3. Scooter passes through ROADWORK_ZONES untouched while 4-wheel car gets slowed
    const rw = ROADWORK_ZONES[0];
    const carAtWork = createVehicleMesh('car-rw', 'sedan', rw.position[0], 0, rw.position[2] - 1.2, 0, 'parked');
    carAtWork.speed = 15;
    const drvWork = createDrvState();
    updateDrivenVehicleState(
      drvWork,
      {
        vehicle: carAtWork,
        heldKeys: new Set(['KeyW']),
        touchKeys: NO_TOUCH,
        garageSave: createDefaultGarageSave(),
        storefrontColliders: [],
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 1,
        sound,
        onAddCash: vi.fn(),
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.05
    );
    expect(carAtWork.health).toBeLessThan(100);

    // 4. Taxi G7 does not trigger wanted star on moderate radar flash; Atelier Clandestin sets 45s cooldown
    const radar = SPEED_RADARS[0];
    const taxiWantedSpy = vi.fn();
    const taxi = createVehicleMesh('taxi-rad', 'taxi', radar.position[0], 0, radar.position[2], 0, 'parked');
    taxi.speed = (radar.limitKmh + 28) / 4.2;
    const drvTaxi = createDrvState();
    updateDrivenVehicleState(
      drvTaxi,
      {
        vehicle: taxi,
        heldKeys: new Set(['KeyW']),
        touchKeys: NO_TOUCH,
        garageSave: createDefaultGarageSave(),
        storefrontColliders: [],
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 1,
        sound,
        onAddCash: vi.fn(),
        onAddWantedStar: taxiWantedSpy,
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.05
    );
    expect(drvTaxi.challengeRadars).toBe(1);
    expect(taxiWantedSpy).not.toHaveBeenCalled();

    const gar = GARAGE_SPOTS[0];
    const carAtelier = createVehicleMesh('car-at', 'sedan', gar.position[0], 0, gar.position[2], 0, 'parked');
    carAtelier.health = 60;
    const drvAtelier = createDrvState();
    drvAtelier.wantedStars = 2;
    const cashDeltas: number[] = [];
    const saveAtelier = createDefaultGarageSave();
    saveAtelier.cash = 500;
    updateDrivenVehicleState(
      drvAtelier,
      {
        vehicle: carAtelier,
        heldKeys: new Set(),
        touchKeys: NO_TOUCH,
        garageSave: saveAtelier,
        storefrontColliders: [],
        radarFlashes: new Map(),
        radarFlashTimers: new Map(),
        radarCooldowns: new Map(),
        isDragging: false,
        elapsedTime: 1,
        sound,
        onAddCash: (d) => cashDeltas.push(d),
        onAddWantedStar: vi.fn(),
        onToast: vi.fn(),
        onSpawnBurst: vi.fn(),
        onCamShake: vi.fn(),
        onSyncPlayerPos: vi.fn(),
        onWrecked: vi.fn(),
      },
      0.05
    );
    expect(cashDeltas).toContain(-120);
    expect(drvAtelier.wantedStars).toBe(0);
    expect(drvAtelier.garageCooldown).toBe(45);
  });
});

describe('Place de la République, sit-in, drapeaux & « J’ai deux passions »', () => {
  it('registers République monument, 3 medallions, mission, cobble surface, district, and pedestal collider', () => {
    const rep = MONUMENTS.find((m) => m.id === 'republique');
    expect(rep).toBeDefined();
    expect(rep?.position).toEqual([118, 0, -58]);
    expect(MONUMENTS).toHaveLength(7);

    const repMeds = MEDALLIONS.filter((m) => m.monumentId === 'republique');
    expect(repMeds).toHaveLength(3);
    expect(MEDALLIONS).toHaveLength(21);

    const repMission = MISSIONS.find((m) => m.id === 'mission-fanfare-republique');
    expect(repMission).toBeDefined();
    expect(repMission?.timeLimitSec).toBe(90);
    expect(computeMissionDurationRange(MISSIONS).label).toBe('65 à 120 s');

    expect(resolveDistrictName(118, -58)).toBe('Place de la République · IIIe / XIe');
    expect(surfaceTypeAt(118, -58)).toBe('cobble');
    expect(WORLD_COLLIDERS.cylinders.some((c) => c.x === 118 && c.z === -58)).toBe(true);
    expect(FANFARE_PASSIONS_LINES.some((l) => l.includes('J’ai deux passions'))).toBe(true);
  });

  it('builds the Place de la République 3D scene with Marianne, sit-in protesters, banners, and waving flags', () => {
    const dummyMat = new THREE.MeshStandardMaterial();
    const fakeMats = {
      cobble: dummyMat,
      sidewalkStone: dummyMat,
      limestone: dummyMat,
      whiteTravertine: dummyMat,
      pinkGranite: dummyMat,
      brushedGold: dummyMat,
      steelFrame: dummyMat,
    } as unknown as ParisMaterials;

    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'center',
      textBaseline: 'middle',
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    };
    const fakeCanvas = {
      width: 256,
      height: 128,
      getContext: () => fakeCtx,
    };
    const prevDocument = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      createElement: () => fakeCanvas,
    };

    try {
      const built = buildPlaceDeLaRepublique(fakeMats, 4);
      expect(built.group.name).toBe('monument-republique');
      expect(built.group.children.length).toBeGreaterThanOrEqual(25);
      expect(() => built.animate(1.75)).not.toThrow();
    } finally {
      if (prevDocument === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDocument;
      }
    }
  });

  it('triggers procedural « J’ai deux passions » fanfare on proximity/radio and renders HUD + Codex counters', () => {
    const sound = new SoundEngine();
    const fakeGain = {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const fakeFilter = {
      type: 'lowpass',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const fakeOsc = {
      type: 'sawtooth',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const fakeAudioCtx = {
      state: 'running',
      currentTime: 10,
      destination: {},
      createOscillator: vi.fn(() => fakeOsc),
      createGain: vi.fn(() => fakeGain),
      createBiquadFilter: vi.fn(() => fakeFilter),
      createBuffer: vi.fn(() => ({ getChannelData: () => new Float32Array(256) })),
      createBufferSource: vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() })),
      close: vi.fn(async () => {}),
    };
    (sound as unknown as { ctx: unknown }).ctx = fakeAudioCtx;

    sound.tickRepubliqueFanfare(1000, 0.9);
    expect(fakeAudioCtx.createOscillator).toHaveBeenCalled();

    fakeAudioCtx.createOscillator.mockClear();
    sound.setRadioStation('fanfare');
    sound.tickRadio(2000);
    expect(fakeAudioCtx.createOscillator).toHaveBeenCalled();

    const garage = createDefaultGarageSave();
    const hudHtml = renderToStaticMarkup(
      React.createElement(GameHud, {
        hud: {
          phase: 'playing',
          sceneStatus: 'ready',
          currentDistrict: 'Place de la République · IIIe / XIe',
          nearbyMonumentId: 'republique',
          nearbyVehicleName: null,
          nearbyMissionId: 'mission-fanfare-republique',
          nearbyMetroName: 'Métro République → Place de l’Étoile',
          nearbyNpcLabel: 'Sonia (Déléguée du Sit-in)',
          nearbyBuildingLabel: null,
          nearbyBuildingAction: null,
          insideBuildingName: null,
          discoveredMonuments: ['republique'],
          collectedMedallions: [],
          solvedQuizzes: [],
          completedMissions: [],
          activeMissionId: null,
          activeMissionStepIndex: 0,
          activeMissionLabel: null,
          activeMissionControlHint: null,
          activeMissionTimer: 0,
          activeChallengeProgress: null,
          suggestGarageUpgrade: false,
          introCompletionSummary: null,
          timeOfDay: 'golden',
          cameraMode: 'third-person',
          inspectingMonumentId: null,
          playerHeadingRad: 0,
          playerX: 118,
          playerZ: -58,
          isSprinting: false,
          isBraking: false,
          inVehicle: false,
          inBoat: false,
          inBike: false,
          vehicleName: null,
          vehicleHealth: 100,
          speedKmh: 0,
          nitroCharge: 1,
          nitroActive: false,
          driftComboScore: 0,
          comboMultiplier: 1,
          comboTimer: 0,
          surfaceType: 'cobble',
          missionResultSummary: null,
          playerHealth: 100,
          cash: 650,
          wantedStars: 0,
          wantedEvadeProgress: 0,
          roadblockCount: 0,
          helicopterActive: false,
          inHeliSpotlight: false,
          bustedReason: null,
          canSecondWind: true,
          radioStation: 'fanfare',
          radioHeadline: '♪ J’ai deux passions, la fanfare, la révolution ! ♪',
          republiqueChantLine: '♪ J’ai deux passions, la fanfare, la révolution ! ♪',
          streetChatter: null,
          activeDialog: null,
          garage,
          blips: [],
          webglError: null,
        },
        muted: false,
        dockCollapsed: true,
        toastText: null,
        onToggleDock: vi.fn(),
        onToggleMute: vi.fn(),
        onOpenCodex: vi.fn(),
        onOpenGarage: vi.fn(),
        onDismissGarageSuggestion: vi.fn(),
        onOpenPause: vi.fn(),
        onChangeTime: vi.fn(),
        onChangeCamera: vi.fn(),
        onTeleport: vi.fn(),
        onStopInspection: vi.fn(),
        onToggleVehicle: vi.fn(),
        onStartMission: vi.fn(),
        onCycleRadio: vi.fn(),
        onUseMetro: vi.fn(),
        onTalkNpc: vi.fn(),
        onBuildingInteract: vi.fn(),
        onPunch: vi.fn(),
        onTouchControl: vi.fn(),
      })
    );
    expect(hudHtml).toContain('104.5 Fanfare République');
    expect(hudHtml).toContain('J’ai deux passions, la fanfare, la révolution');
    expect(hudHtml).toContain('1/7');
    expect(hudHtml).toContain('0/21');

    const codexHtml = renderToStaticMarkup(
      React.createElement(MonumentCodexModal, {
        initialMonumentId: 'republique',
        sceneStatus: 'ready',
        sceneError: null,
        discoveredMonuments: ['republique'],
        collectedMedallions: [],
        solvedQuizzes: [],
        completedMissions: [],
        activeMissionId: null,
        records: garage.records,
        onClose: vi.fn(),
        onTeleport: () => true,
        onInspect: () => true,
        onSolveQuiz: vi.fn(),
        onQuizAttemptSound: vi.fn(),
        onStartMission: () => true,
      })
    );
    expect(codexHtml).toContain('Monuments (7)');
    expect(codexHtml).toContain('Place de la République');
    expect(codexHtml).toContain('Fanfare &amp; Ravitaillement à République');
  });

  it('creates procedural PBR bump/roughness textures, materials, and atmospheric sky dome presets', () => {
    const sky = createParisSkyDome();
    expect(sky.mesh.name).toBe('paris-sky-dome');
    expect(sky.uniforms.uZenithColor.value).toBeInstanceOf(THREE.Color);
    expect(TIME_PRESETS.golden.zenithColor).toBeInstanceOf(THREE.Color);
    expect(TIME_PRESETS.night.nightFactor).toBe(1);
    sky.mesh.geometry.dispose();
    sky.material.dispose();

    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: vi.fn(),
    };
    const fakeCanvas = { width: 256, height: 256, getContext: () => fakeCtx };
    const prevDocument = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = { createElement: () => fakeCanvas };
    try {
      const textures = createParisTextures(4);
      expect(textures.cobbleBumpMap).toBeDefined();
      expect(textures.cobbleRoughnessMap).toBeDefined();
      expect(textures.asphaltMap).toBeDefined();
      expect(textures.asphaltRoughnessMap).toBeDefined();
      expect(textures.haussmannBumpMap).toBeDefined();
      expect(textures.haussmannRoughnessMap).toBeDefined();
      expect(textures.zincRoofMap).toBeDefined();
      expect(textures.zincBumpMap).toBeDefined();

      const mats = createParisMaterials(textures, false);
      expect(mats.cobble.bumpMap).toBe(textures.cobbleBumpMap);
      expect(mats.cobble.roughnessMap).toBe(textures.cobbleRoughnessMap);
      expect(mats.asphalt.map).toBe(textures.asphaltMap);
      expect(mats.haussmannFacade.roughnessMap).toBe(textures.haussmannRoughnessMap);
      expect(mats.zincRoof.map).toBe(textures.zincRoofMap);
      expect(mats.roadMarking).toBeDefined();

      mats.setNightFactor(1);
      expect(mats.lampGlow.emissiveIntensity).toBeCloseTo(3.2, 2);
      mats.dispose();
      textures.dispose();
    } finally {
      if (prevDocument === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDocument;
      }
    }
  });
});



