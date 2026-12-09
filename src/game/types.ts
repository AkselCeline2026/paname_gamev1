export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'codex'
  | 'dialogue'
  | 'garage'
  | 'busted'
  | 'victory';

export type SceneStatus = 'loading' | 'ready' | 'unavailable';

export interface IntroCompletionSummary {
  missionTitle: string;
  rewardCash: number;
  newBalance: number;
  nearbyEiffelMedallionId: string | null;
  nearbyEiffelMedallionHint: string | null;
}

export type TimeOfDay = 'morning' | 'golden' | 'twilight' | 'night';

export type CameraMode = 'third-person' | 'aerial';

export type SurfaceType = 'asphalt' | 'cobble' | 'park' | 'water';

export interface MissionResultSummary {
  missionId: string;
  title: string;
  success: boolean;
  rewardCash: number;
  intactBonus: number;
  score: number;
  timeRemainingSec: number;
  isNewBest: boolean;
}

export type MonumentId =
  | 'eiffel'
  | 'arc'
  | 'louvre'
  | 'notredame'
  | 'sacrecoeur'
  | 'concorde'
  | 'republique';

export type VehicleKind =
  | 'sport'
  | 'taxi'
  | 'vintage2cv'
  | 'sedan'
  | 'police'
  | 'scooter'
  | 'boat'
  | 'bike'
  | 'undercover'
  | 'van'
  | 'vtc';

export type GarageVehicleKind = 'vintage2cv' | 'scooter' | 'van' | 'taxi' | 'vtc' | 'sport';

export type RadioStationId = 'off' | 'frenchtouch' | 'rap' | 'fanfare' | 'info';

export interface MonumentQuiz {
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export interface MonumentDefinition {
  id: MonumentId;
  name: string;
  shortName: string;
  district: string;
  era: string;
  architect: string;
  heightLabel: string;
  position: [number, number, number];
  spawnOffset: [number, number, number];
  inspectOffset: [number, number, number];
  discoveryRadius: number;
  summary: string;
  anecdote: string;
  quiz: MonumentQuiz;
}

export interface MedallionDefinition {
  id: string;
  monumentId: MonumentId;
  hint: string;
  position: [number, number, number];
}

export type TerritoryZoneId = '75' | '93' | '94' | '92';

export type ChallengeTheme = 'vitesse' | 'drift' | 'livraison' | 'evasion';

export type ChallengeKind = 'checkpoint' | 'evasion-survive' | 'stunt-radar';

export interface TerritoryChapterDefinition {
  id: TerritoryZoneId;
  badge: string;
  title: string;
  subtitle: string;
  status: 'complete' | 'challenges' | 'soon';
  statusLabel: string;
  accentHex: string;
}

export interface MissionStep {
  label: string;
  target: [number, number, number];
  radius: number;
  requireVehicleMount?: boolean;
  requireBoat?: boolean;
  controlHint?: string;
  narrativeLine?: string;
}

export interface MissionDefinition {
  id: string;
  zoneId: TerritoryZoneId;
  theme: ChallengeTheme;
  challengeKind?: ChallengeKind;
  isIntro?: boolean;
  title: string;
  subtitle: string;
  rewardCash: number;
  wantedOnStart: number;
  timeLimitSec: number;
  startPos: [number, number, number];
  spawnVehicleKind?: GarageVehicleKind;
  targetRadars?: number;
  targetJumps?: number;
  targetDriftPts?: number;
  minVehicleHealthPct?: number;
  steps: MissionStep[];
}

export interface StuntRampDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  rotationY: number;
}

export interface SpeedRadarDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  rotationY: number;
  limitKmh: number;
}

export interface RoadworkZoneDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  yaw: number;
}

export interface TerraceSpotDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  yaw: number;
  awningColorHex: number;
}

export interface StreetSignDefinition {
  id: string;
  label: string;
  position: [number, number, number];
  yaw: number;
}

export interface GarageSpotDefinition {
  id: string;
  name: string;
  position: [number, number, number];
}

export interface MetroStationDefinition {
  id: string;
  name: string;
  nextName: string;
  position: [number, number, number];
  exitOffset: [number, number, number];
}

export interface RoadblockSpotDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  yaw: number;
}

export interface VelibStationDefinition {
  id: string;
  name: string;
  position: [number, number, number];
  yaw: number;
}

export interface EnterableBuildingDefinition {
  id: string;
  name: string;
  category: 'bistrot' | 'galerie' | 'brasserie';
  doorPosition: [number, number, number];
  exteriorFacingYaw: number;
  interiorCenter: [number, number, number];
  hostName: string;
  hostRole: string;
  serviceLabel: string;
  serviceCost: number;
  serviceKind: 'heal' | 'bribe' | 'payout';
  accentHex: number;
}

export interface DialogOption {
  id: string;
  label: string;
  outcomeText: string;
  cashDelta?: number;
  healthDelta?: number;
  wantedDelta?: number;
  hostile?: boolean;
}

export interface ActiveDialogState {
  npcId: string;
  npcName: string;
  npcRole: string;
  greeting: string;
  options: DialogOption[];
  resolvedText: string | null;
}

export interface GarageUpgrades {
  speed: number; // 0..3
  nitro: number; // 0..3
  armor: number; // 0..3
}

export interface ChallengeRecord {
  bestTimeRemainingSec: number;
  bestScore: number;
  completions: number;
}

export interface PlayerRecords {
  maxRadarSpeedKmh: number;
  bestDriftScore: number;
  totalJumps: number;
  totalRadarsFlashed: number;
  challengesById: Record<string, ChallengeRecord>;
}

export interface WorldProgressSave {
  discoveredMonuments: MonumentId[];
  collectedMedallions: string[];
  solvedQuizzes: MonumentId[];
  completedMissions: string[];
}

export interface GarageSaveData {
  cash: number;
  unlockedVehicles: GarageVehicleKind[];
  selectedVehicle: GarageVehicleKind;
  selectedColorHex: number;
  upgrades: GarageUpgrades;
  records: PlayerRecords;
  progress: WorldProgressSave;
}

export interface ActiveChallengeProgress {
  jumps: number;
  radars: number;
  driftScore: number;
  evadeTimerSec: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind:
    | 'monument'
    | 'police'
    | 'mission'
    | 'garage'
    | 'vehicle'
    | 'metro'
    | 'velib'
    | 'building'
    | 'roadblock'
    | 'helicopter'
    | 'radar'
    | 'medallion';
  label?: string;
  radiusWorld?: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  sceneStatus: SceneStatus;
  currentDistrict: string;
  nearbyMonumentId: MonumentId | null;
  nearbyVehicleName: string | null;
  nearbyMissionId: string | null;
  nearbyMetroName: string | null;
  nearbyNpcLabel: string | null;
  nearbyBuildingLabel: string | null;
  nearbyBuildingAction: 'enter' | 'exit' | 'service' | null;
  insideBuildingName: string | null;
  discoveredMonuments: MonumentId[];
  collectedMedallions: string[];
  solvedQuizzes: MonumentId[];
  completedMissions: string[];
  activeMissionId: string | null;
  activeMissionStepIndex: number;
  activeMissionLabel: string | null;
  activeMissionControlHint: string | null;
  activeMissionTimer: number;
  activeChallengeProgress: ActiveChallengeProgress | null;
  suggestGarageUpgrade: boolean;
  introCompletionSummary: IntroCompletionSummary | null;
  timeOfDay: TimeOfDay;
  cameraMode: CameraMode;
  inspectingMonumentId: MonumentId | null;
  playerHeadingRad: number;
  playerX: number;
  playerZ: number;
  isSprinting: boolean;
  isBraking?: boolean;
  inVehicle: boolean;
  inBoat: boolean;
  inBike: boolean;
  vehicleName: string | null;
  vehicleHealth: number;
  speedKmh: number;
  nitroCharge: number;
  nitroActive: boolean;
  driftComboScore: number;
  comboMultiplier: number;
  comboTimer: number;
  surfaceType: SurfaceType;
  missionResultSummary: MissionResultSummary | null;
  playerHealth: number;
  cash: number;
  wantedStars: number;
  wantedEvadeProgress: number;
  stealthEvading?: boolean;
  fragileShockAlert?: boolean;
  roadblockCount: number;
  helicopterActive: boolean;
  inHeliSpotlight: boolean;
  bustedReason: 'arrested' | 'wrecked' | null;
  canSecondWind: boolean;
  radioStation: RadioStationId;
  radioHeadline: string | null;
  republiqueChantLine?: string | null;
  streetChatter: string | null;
  activeDialog: ActiveDialogState | null;
  garage: GarageSaveData;
  blips: MinimapBlip[];
  webglError: string | null;
}
