import { GarageSaveData, GarageVehicleKind, MonumentId } from '../types';
import { MEDALLIONS, MISSIONS, MONUMENTS } from './monuments';

const STORAGE_KEY = 'paname_stories_save_v1';
const VALID_MONUMENT_IDS = new Set<string>(MONUMENTS.map((m) => m.id));
const VALID_MEDALLION_IDS = new Set<string>(MEDALLIONS.map((m) => m.id));
const VALID_MISSION_IDS = new Set<string>(MISSIONS.map((m) => m.id));

export interface GarageCatalogEntry {
  id: GarageVehicleKind;
  name: string;
  category: string;
  price: number;
  speedRating: number; // 1..5
  handlingRating: number; // 1..5
  armorRating: number; // 1..5
  tagline: string;
  tacticalPerk: string;
  defaultColorHex: number;
}

export const GARAGE_CATALOG: GarageCatalogEntry[] = [
  {
    id: 'vintage2cv',
    name: 'Deuche Rétro 1968',
    category: 'Classique',
    price: 0,
    speedRating: 2,
    handlingRating: 4,
    armorRating: 3,
    tagline: 'Légère, culte et étonnamment agile sur les pavés.',
    tacticalPerk: 'Tenue souple sur pavés & Montmartre',
    defaultColorHex: 0x5c859e,
  },
  {
    id: 'scooter',
    name: 'Scooter Paname 300',
    category: 'Deux-Roues',
    price: 0,
    speedRating: 4,
    handlingRating: 5,
    armorRating: 2,
    tagline: 'Idéal pour faufiler les bouchons de l’Étoile et livrer vite.',
    tacticalPerk: 'Passe entre les plots de chantiers & barrages sans collision',
    defaultColorHex: 0x15803d,
  },
  {
    id: 'van',
    name: 'Fourgonnette Paname Express',
    category: 'Utilitaire',
    price: 1200,
    speedRating: 3,
    handlingRating: 3,
    armorRating: 5,
    tagline: 'Châssis blindé pour enfoncer les barrages et livrer intact.',
    tacticalPerk: 'Protège les colis fragiles (-28 % dégâts) & force les barrages',
    defaultColorHex: 0xf1f2ee,
  },
  {
    id: 'taxi',
    name: 'Taxi Parisien G7',
    category: 'Berline',
    price: 1800,
    speedRating: 4,
    handlingRating: 4,
    armorRating: 4,
    tagline: 'Passe partout en centre-ville sans éveiller les soupçons.',
    tacticalPerk: 'Tolérance policière accrue aux radars & évasion 25 % plus rapide',
    defaultColorHex: 0x20252d,
  },
  {
    id: 'vtc',
    name: 'Berline VTC Électrique',
    category: 'Berline VIP',
    price: 2400,
    speedRating: 4,
    handlingRating: 5,
    armorRating: 4,
    tagline: 'Couple instantané au démarrage et tenue de route chirurgicale.',
    tacticalPerk: 'Silencieuse (n’effraie pas les passants) & Nitro +25 %',
    defaultColorHex: 0x171a21,
  },
  {
    id: 'sport',
    name: 'Coupé Élégance GT',
    category: 'Supersport',
    price: 3500,
    speedRating: 5,
    handlingRating: 4,
    armorRating: 3,
    tagline: 'La reine des radars sur les Champs-Élysées et les quais.',
    tacticalPerk: 'Vitesse maximale et drifts prolongés sur grands axes',
    defaultColorHex: 0xb82428,
  },
];

export const PAINT_PALETTE: { id: string; label: string; hex: number; css: string }[] = [
  { id: 'rouge', label: 'Rouge Paname', hex: 0xb82428, css: '#b82428' },
  { id: 'bleu', label: 'Bleu Nuit', hex: 0x1e3a6e, css: '#1e3a6e' },
  { id: 'noir', label: 'Noir Obsidienne', hex: 0x1a1e26, css: '#1a1e26' },
  { id: 'blanc', label: 'Blanc Haussmann', hex: 0xeceae2, css: '#eceae2' },
  { id: 'vert', label: 'Vert Tuileries', hex: 0x156847, css: '#156847' },
  { id: 'or', label: 'Or Champs-Élysées', hex: 0xc9962c, css: '#c9962c' },
];

export interface ParodyAdSpot {
  brand: string;
  slogan: string;
  detail: string;
  accentCss: string;
}

export const PARODY_ADS: ParodyAdSpot[] = [
  {
    brand: 'Assurance Étoile 360°',
    slogan: '« Douze avenues, zéro constat ! »',
    detail: 'Remise immédiate sur vos pare-chocs après passage devant la Police Nationale.',
    accentCss: '#E7B85A',
  },
  {
    brand: 'Croissant Doré 24 Carats',
    slogan: '« Le feuilleté à 14,50 € qui vous redonne des ailes. »',
    detail: 'Élu meilleur carburant matinal des livreurs de Rivoli à Montmartre.',
    accentCss: '#F59E0B',
  },
  {
    brand: 'RER B Zen Academy',
    slogan: '« Retrouvez votre calme en moins de 45 minutes d’attente. »',
    detail: 'Profitez d’un second souffle garanti sans grève ni retard imprévu.',
    accentCss: '#38BDF8',
  },
];

export const NEIGHBORHOOD_LEADERBOARD_BENCHMARKS: Record<
  string,
  { handle: string; zone: string; score: number }[]
> = {
  'mission-intro-coursier': [
    { handle: 'Marcel_Zinc', zone: '75', score: 2150 },
    { handle: 'Bastien_Scoot', zone: '75', score: 1750 },
    { handle: 'Karim_93', zone: '93', score: 1450 },
  ],
  'mission-dernier-croissant': [
    { handle: 'Claire_Bakery', zone: '75', score: 2950 },
    { handle: 'Bastien_Scoot', zone: '75', score: 2500 },
    { handle: 'Yanis_94', zone: '94', score: 2100 },
  ],
  'mission-minuit-quais': [
    { handle: 'Jules_Seine', zone: '75', score: 3100 },
    { handle: 'Arsène_Ier', zone: '75', score: 2650 },
    { handle: 'Chloe_Est', zone: '94', score: 2250 },
  ],
  'mission-detour-montmartre': [
    { handle: 'Benoit_VTC', zone: '92', score: 2800 },
    { handle: 'Camille_Art', zone: '75', score: 2400 },
    { handle: 'Ines_8e', zone: '75', score: 2050 },
  ],
  'mission-evasion-etoile': [
    { handle: 'Karim_93', zone: '93', score: 2650 },
    { handle: 'Léa_Paname', zone: '75', score: 2150 },
    { handle: 'Toto_Quai', zone: '94', score: 1700 },
  ],
  'mission-radar-cascades': [
    { handle: 'Nico_GT', zone: '75', score: 2400 },
    { handle: 'Sarah_Rivoli', zone: '75', score: 1950 },
    { handle: 'Momo_Periph', zone: '93', score: 1600 },
  ],
  'mission-louvre-heist': [
    { handle: 'Arsène_Ier', zone: '75', score: 2900 },
    { handle: 'Camille_Art', zone: '75', score: 2450 },
    { handle: 'Jules_Seine', zone: '94', score: 2050 },
  ],
  'mission-champs-sprint': [
    { handle: 'Max_Etoile', zone: '75', score: 2250 },
    { handle: 'Ines_8e', zone: '75', score: 1900 },
    { handle: 'Benoit_VTC', zone: '92', score: 1650 },
  ],
  'mission-rive-gauche': [
    { handle: 'Bastien_Scoot', zone: '75', score: 2550 },
    { handle: 'Zoe_Cite', zone: '75', score: 2100 },
    { handle: 'Luc_Express', zone: '94', score: 1850 },
  ],
  'mission-93-periph': [
    { handle: 'Sofiane_93', zone: '93', score: 2350 },
    { handle: 'Amel_Nord', zone: '93', score: 1980 },
    { handle: 'Hugo_75', zone: '75', score: 1700 },
  ],
  'mission-94-berges': [
    { handle: 'Yanis_94', zone: '94', score: 2480 },
    { handle: 'Chloe_Est', zone: '94', score: 2050 },
    { handle: 'Enzo_Drift', zone: '75', score: 1800 },
  ],
  'mission-relais-multimodal': [
    { handle: 'Jules_Seine', zone: '75', score: 3250 },
    { handle: 'Camille_Art', zone: '75', score: 2850 },
    { handle: 'Benoit_VTC', zone: '92', score: 2450 },
  ],
  'mission-fanfare-republique': [
    { handle: 'Milo_Tuba', zone: '75', score: 2680 },
    { handle: 'Sonia_Repub', zone: '75', score: 2290 },
    { handle: 'Karim_93', zone: '93', score: 1920 },
  ],
};

export function createDefaultGarageSave(): GarageSaveData {
  return {
    cash: 650,
    unlockedVehicles: ['vintage2cv', 'scooter'],
    selectedVehicle: 'scooter',
    selectedColorHex: 0x15803d,
    upgrades: {
      speed: 0,
      nitro: 1,
      armor: 0,
    },
    records: {
      maxRadarSpeedKmh: 0,
      bestDriftScore: 0,
      totalJumps: 0,
      totalRadarsFlashed: 0,
      challengesById: {},
    },
    progress: {
      discoveredMonuments: [],
      collectedMedallions: [],
      solvedQuizzes: [],
      completedMissions: [],
    },
  };
}

function sanitizeIdList<T extends string>(raw: unknown, validSet: Set<string>): T[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<T>();
  for (const item of raw) {
    const key = String(item);
    if (validSet.has(key)) {
      unique.add(key as T);
    }
  }
  return Array.from(unique);
}

export function loadGarageSave(): GarageSaveData {
  const fallback = createDefaultGarageSave();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GarageSaveData>;
    const unlocked = Array.isArray(parsed.unlockedVehicles)
      ? parsed.unlockedVehicles.filter((v): v is GarageVehicleKind =>
          ['vintage2cv', 'scooter', 'van', 'taxi', 'vtc', 'sport'].includes(String(v))
        )
      : fallback.unlockedVehicles;
    if (!unlocked.includes('vintage2cv')) unlocked.push('vintage2cv');
    if (!unlocked.includes('scooter')) unlocked.push('scooter');

    return {
      cash: typeof parsed.cash === 'number' && parsed.cash >= 0 ? parsed.cash : fallback.cash,
      unlockedVehicles: Array.from(new Set(unlocked)),
      selectedVehicle:
        parsed.selectedVehicle && unlocked.includes(parsed.selectedVehicle)
          ? parsed.selectedVehicle
          : fallback.selectedVehicle,
      selectedColorHex:
        typeof parsed.selectedColorHex === 'number'
          ? parsed.selectedColorHex
          : fallback.selectedColorHex,
      upgrades: {
        speed: clampUpgrade(parsed.upgrades?.speed, fallback.upgrades.speed),
        nitro: clampUpgrade(parsed.upgrades?.nitro, fallback.upgrades.nitro),
        armor: clampUpgrade(parsed.upgrades?.armor, fallback.upgrades.armor),
      },
      records: {
        maxRadarSpeedKmh:
          typeof parsed.records?.maxRadarSpeedKmh === 'number' &&
          parsed.records.maxRadarSpeedKmh >= 0
            ? parsed.records.maxRadarSpeedKmh
            : 0,
        bestDriftScore:
          typeof parsed.records?.bestDriftScore === 'number' &&
          parsed.records.bestDriftScore >= 0
            ? parsed.records.bestDriftScore
            : 0,
        totalJumps:
          typeof parsed.records?.totalJumps === 'number' && parsed.records.totalJumps >= 0
            ? parsed.records.totalJumps
            : 0,
        totalRadarsFlashed:
          typeof parsed.records?.totalRadarsFlashed === 'number' &&
          parsed.records.totalRadarsFlashed >= 0
            ? parsed.records.totalRadarsFlashed
            : 0,
        challengesById:
          parsed.records?.challengesById && typeof parsed.records.challengesById === 'object'
            ? parsed.records.challengesById
            : {},
      },
      progress: {
        discoveredMonuments: sanitizeIdList<MonumentId>(
          parsed.progress?.discoveredMonuments,
          VALID_MONUMENT_IDS
        ),
        collectedMedallions: sanitizeIdList<string>(
          parsed.progress?.collectedMedallions,
          VALID_MEDALLION_IDS
        ),
        solvedQuizzes: sanitizeIdList<MonumentId>(
          parsed.progress?.solvedQuizzes,
          VALID_MONUMENT_IDS
        ),
        completedMissions: sanitizeIdList<string>(
          parsed.progress?.completedMissions,
          VALID_MISSION_IDS
        ),
      },
    };
  } catch {
    return fallback;
  }
}

function clampUpgrade(val: unknown, def: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return def;
  return Math.max(0, Math.min(3, Math.round(val)));
}

export function saveGarageData(data: GarageSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export const UPGRADE_MAX_LEVEL = 3;

export function getUpgradeCost(currentLevel: number): number {
  return (currentLevel + 1) * 600;
}

export interface GaragePurchaseRecommendation {
  kind: 'vehicle' | 'upgrade';
  id: string;
  title: string;
  subtitle: string;
  price: number;
}

const UPGRADE_META: {
  id: 'speed' | 'nitro' | 'armor';
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'speed',
    title: 'Moteur & Vitesse Max',
    subtitle: '+10 % de pointe et accélération sur vos véhicules',
  },
  {
    id: 'armor',
    title: 'Châssis Renforcé',
    subtitle: '-18 % de dégâts aux chocs et barrages',
  },
  {
    id: 'nitro',
    title: 'Injection Nitro',
    subtitle: 'Recharge accélérée du boost sur les grands axes',
  },
];

/**
 * Computes a real purchasable vehicle or upgrade based on current cash, unlocked vehicles,
 * and garage upgrade progression rules. Returns null if nothing can be bought right now.
 */
export function getAffordableGarageRecommendation(
  garage: GarageSaveData
): GaragePurchaseRecommendation | null {
  const affordableVehicles = GARAGE_CATALOG.filter(
    (entry) => !garage.unlockedVehicles.includes(entry.id) && garage.cash >= entry.price
  ).sort((a, b) => b.price - a.price);

  if (affordableVehicles.length > 0) {
    const v = affordableVehicles[0];
    return {
      kind: 'vehicle',
      id: v.id,
      title: v.name,
      subtitle: `${v.category} · ${v.tagline}`,
      price: v.price,
    };
  }

  const affordableUpgrades = UPGRADE_META.map((meta) => {
    const level = garage.upgrades[meta.id];
    const price = getUpgradeCost(level);
    return { meta, level, price };
  })
    .filter((u) => u.level < UPGRADE_MAX_LEVEL && garage.cash >= u.price)
    .sort((a, b) => a.price - b.price);

  if (affordableUpgrades.length > 0) {
    const chosen = affordableUpgrades[0];
    return {
      kind: 'upgrade',
      id: chosen.meta.id,
      title: `${chosen.meta.title} (Niv. ${chosen.level + 1}/${UPGRADE_MAX_LEVEL})`,
      subtitle: chosen.meta.subtitle,
      price: chosen.price,
    };
  }

  return null;
}

