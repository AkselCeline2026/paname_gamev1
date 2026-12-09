import { MedallionDefinition, MonumentDefinition } from '../types';

export const MONUMENTS: MonumentDefinition[] = [
  {
    id: 'eiffel',
    name: 'La Tour Eiffel',
    shortName: 'Tour Eiffel',
    district: 'Champ-de-Mars · VIIe',
    era: '1887 – 1889',
    architect: 'Gustave Eiffel, Maurice Koechlin & Émile Nouguier',
    heightLabel: '330 m',
    position: [-88, 0, 56],
    spawnOffset: [0, 0, 32],
    inspectOffset: [48, 36, 48],
    discoveryRadius: 34,
    summary:
      'Érigée pour l’Exposition universelle de 1889 célébrant le centenaire de la Révolution française, la Dame de Fer assemble 18 038 pièces de fer puddlé et 2,5 millions de rivets.',
    anecdote:
      'Prévue pour être démontée au bout de vingt ans, elle fut sauvée grâce à son antenne de télégraphie sans fil installée au sommet par Gustave Eiffel.',
    quiz: {
      question: 'En quelle année la Tour Eiffel fut-elle inaugurée pour l’Exposition universelle ?',
      choices: ['1878', '1889', '1900', '1914'],
      correctIndex: 1,
      explanation: 'Inaugurée le 31 mars 1889, elle demeura le monument le plus haut du monde pendant 41 ans.',
    },
  },
  {
    id: 'arc',
    name: 'L’Arc de Triomphe',
    shortName: 'Arc de Triomphe',
    district: 'Place Charles-de-Gaulle · VIIIe',
    era: '1806 – 1836',
    architect: 'Jean Chalgrin',
    heightLabel: '50 m',
    position: [-95, 0, -68],
    spawnOffset: [0, 0, 28],
    inspectOffset: [34, 20, 36],
    discoveryRadius: 28,
    summary:
      'Commandé par Napoléon Ier au lendemain de la victoire d’Austerlitz, ce colosse néoclassique trône au centre de l’Étoile, d’où rayonnent douze grandes avenues parisiennes.',
    anecdote:
      'Depuis le 11 novembre 1923, la Flamme du Soldat Inconnu brûle sans interruption sous sa voûte centrale et est ravivée chaque soir à 18 h 30.',
    quiz: {
      question: 'Combien d’avenues convergent vers la place de l’Étoile autour de l’Arc de Triomphe ?',
      choices: ['6 avenues', '8 avenues', '10 avenues', '12 avenues'],
      correctIndex: 3,
      explanation: 'Douze avenues rayonnent en étoile autour du monument, dont les célèbres Champs-Élysées.',
    },
  },
  {
    id: 'concorde',
    name: 'Place de la Concorde & Pont Alexandre III',
    shortName: 'Concorde & Pont',
    district: 'Concorde · VIIIe',
    era: '1755 / 1836 / 1900',
    architect: 'Ange-Jacques Gabriel & Joseph Résal',
    heightLabel: '23 m (Obélisque)',
    position: [-26, 0, -24],
    spawnOffset: [0, 0, 22],
    inspectOffset: [28, 16, 28],
    discoveryRadius: 24,
    summary:
      'La plus vaste place de Paris s’orne en son cœur de l’obélisque millénaire de Louxor offert par l’Égypte en 1830, face au fastueux Pont Alexandre III et ses pylônes dorés.',
    anecdote:
      'Haut de 23 mètres et pesant 227 tonnes de granit rose, l’obélisque a plus de 3 300 ans : c’est le plus ancien monument visible à l’air libre dans Paris.',
    quiz: {
      question: 'De quel temple égyptien provient l’obélisque dressé place de la Concorde ?',
      choices: ['Karnak', 'Louxor', 'Abou Simbel', 'Memphis'],
      correctIndex: 1,
      explanation: 'Offert par Méhémet Ali en 1830, cet obélisque provient du temple de Louxor.',
    },
  },
  {
    id: 'louvre',
    name: 'Le Palais & La Pyramide du Louvre',
    shortName: 'Le Louvre',
    district: 'Cour Napoléon · Ier',
    era: 'XIIe s. – 1989',
    architect: 'Pierre Lescot, Claude Perrault & Ieoh Ming Pei',
    heightLabel: '21,6 m (Pyramide)',
    position: [36, 0, -34],
    spawnOffset: [0, 0, 26],
    inspectOffset: [42, 24, 42],
    discoveryRadius: 30,
    summary:
      'Ancienne forteresse médiévale devenue palais des rois de France puis musée universel en 1793, le Louvre unit la pierre de taille classique à l’audacieuse pyramide de verre de 1989.',
    anecdote:
      'La Pyramide du Louvre se compose exactement de 603 losanges et 70 triangles de verre feuilleté maintenus par une fine résille d’acier inoxydable.',
    quiz: {
      question: 'Quel architecte a conçu la Pyramide de verre du Louvre inaugurée en 1989 ?',
      choices: ['Renzo Piano', 'Jean Nouvel', 'Ieoh Ming Pei', 'Le Corbusier'],
      correctIndex: 2,
      explanation: 'L’architecte sino-américain Ieoh Ming Pei a dessiné cette pyramide géométrique emblématique.',
    },
  },
  {
    id: 'notredame',
    name: 'Cathédrale Notre-Dame de Paris',
    shortName: 'Notre-Dame',
    district: 'Île de la Cité · IVe',
    era: '1163 – 1345',
    architect: 'Maurice de Sully & Eugène Viollet-le-Duc',
    heightLabel: '96 m (Flèche)',
    position: [86, 0, 12],
    spawnOffset: [-30, 0, 0],
    inspectOffset: [-42, 26, 36],
    discoveryRadius: 28,
    summary:
      'Chef-d’œuvre du gothique français posé au cœur de l’Île de la Cité, Notre-Dame déploie ses deux tours carrées, ses arcs-boutants aériens et sa grande rosace flamboyante.',
    anecdote:
      'C’est devant le parvis de Notre-Dame que se trouve le Point Zéro des routes de France, d’où sont mesurées toutes les distances routières du pays.',
    quiz: {
      question: 'Que marque la plaque de bronze scellée sur le parvis devant Notre-Dame ?',
      choices: [
        'Le méridien de Paris',
        'Le Point Zéro des routes de France',
        'La crue de 1910',
        'L’ancien palais de Lutèce',
      ],
      correctIndex: 1,
      explanation: 'Le Point Zéro sert de référence officielle pour calculer les distances depuis Paris.',
    },
  },
  {
    id: 'sacrecoeur',
    name: 'Basilique du Sacré-Cœur',
    shortName: 'Sacré-Cœur',
    district: 'Butte Montmartre · XVIIIe',
    era: '1875 – 1914',
    architect: 'Paul Abadie',
    heightLabel: '83 m (Dôme)',
    position: [56, 8.5, -108],
    spawnOffset: [0, 0, 28],
    inspectOffset: [38, 28, 42],
    discoveryRadius: 28,
    summary:
      'Couronnant la butte Montmartre à 130 mètres d’altitude, la basilique romano-byzantine étincelle grâce à sa pierre de Château-Landon qui blanchit naturellement sous la pluie.',
    anecdote:
      'Son campanile abrite la Savoyarde, l’une des plus grosses cloches du monde, pesant près de 19 tonnes et audible à plusieurs kilomètres.',
    quiz: {
      question: 'Pourquoi les pierres du Sacré-Cœur restent-elles d’un blanc éclatant au fil des ans ?',
      choices: [
        'Elles sont repeintes chaque décennie',
        'Elles sécrètent du calcin blanc sous la pluie',
        'Elles sont en marbre de Carrare poli',
        'Elles sont recouvertes de chaux vitrifiée',
      ],
      correctIndex: 1,
      explanation: 'Le travertin de Château-Landon libère de la calcite blanche au contact de l’eau de pluie.',
    },
  },
  {
    id: 'republique',
    name: 'Place de la République',
    shortName: 'République',
    district: 'République · IIIe / Xe / XIe',
    era: '1883 (Monument à la République)',
    architect: 'Léopold & Charles Morice, Gabriel Davioud',
    heightLabel: '25 m (Statue de Marianne)',
    position: [118, 0, -58],
    spawnOffset: [-24, 0, 14],
    inspectOffset: [34, 22, 34],
    discoveryRadius: 30,
    summary:
      'Grand carrefour populaire de l’Est parisien dominé par la statue de Marianne brandissant le rameau d’olivier au-dessus du lion de bronze, théâtre emblématique des sit-ins, grèves et fanfares.',
    anecdote:
      'Lors des rassemblements et grèves festives sur l’esplanade, les fanfares de rue y entonnent en chœur « J’ai deux passions, la fanfare, la révolution » au milieu des drapeaux.',
    quiz: {
      question: 'Quelle allégorie républicaine couronne le monument central de la place de la République ?',
      choices: ['Athéna', 'Marianne', 'Victoire de Samothrace', 'Cérès'],
      correctIndex: 1,
      explanation: 'Érigée en 1883 par les frères Morice, la statue de bronze représente Marianne coiffée du bonnet phrygien.',
    },
  },
];

export const MEDALLIONS: MedallionDefinition[] = [
  // Eiffel (3)
  { id: 'med-eiffel-1', monumentId: 'eiffel', hint: 'Sous la grande arche de la Tour Eiffel', position: [-88, 1.4, 56] },
  { id: 'med-eiffel-2', monumentId: 'eiffel', hint: 'Sur la pelouse du Champ-de-Mars', position: [-88, 1.4, 88] },
  { id: 'med-eiffel-3', monumentId: 'eiffel', hint: 'Près du quai d’Orsay face à la Tour', position: [-72, 1.4, 34] },

  // Arc (3)
  { id: 'med-arc-1', monumentId: 'arc', hint: 'Près de la Flamme du Soldat Inconnu', position: [-95, 1.4, -68] },
  { id: 'med-arc-2', monumentId: 'arc', hint: 'En haut de l’avenue des Champs-Élysées', position: [-68, 1.4, -48] },
  { id: 'med-arc-3', monumentId: 'arc', hint: 'À l’ouest de la place de l’Étoile', position: [-116, 1.4, -72] },

  // Concorde & Pont (3)
  { id: 'med-concorde-1', monumentId: 'concorde', hint: 'Au pied de l’Obélisque de Louxor', position: [-26, 1.4, -18] },
  { id: 'med-concorde-2', monumentId: 'concorde', hint: 'Au milieu du Pont Alexandre III', position: [-40, 2.5, 4] },
  { id: 'med-concorde-3', monumentId: 'concorde', hint: 'Près de la fontaine des Mers', position: [-14, 1.4, -28] },

  // Louvre (3)
  { id: 'med-louvre-1', monumentId: 'louvre', hint: 'Devant l’entrée de la Pyramide de verre', position: [36, 1.4, -18] },
  { id: 'med-louvre-2', monumentId: 'louvre', hint: 'Dans la cour carrée à l’est du palais', position: [56, 1.4, -34] },
  { id: 'med-louvre-3', monumentId: 'louvre', hint: 'Sous l’arc du Carrousel côté Tuileries', position: [12, 1.4, -34] },

  // Notre-Dame (3)
  { id: 'med-nd-1', monumentId: 'notredame', hint: 'Sur le Point Zéro du parvis', position: [68, 1.4, 12] },
  { id: 'med-nd-2', monumentId: 'notredame', hint: 'Derrière le chevet et les arcs-boutants', position: [108, 1.4, 12] },
  { id: 'med-nd-3', monumentId: 'notredame', hint: 'Sur le pont menant à l’Île de la Cité', position: [62, 2.4, -6] },

  // Sacré-Cœur (3)
  { id: 'med-sc-1', monumentId: 'sacrecoeur', hint: 'Sur le parvis supérieur de Montmartre', position: [56, 9.8, -88] },
  { id: 'med-sc-2', monumentId: 'sacrecoeur', hint: 'À mi-hauteur des grands escaliers de la Butte', position: [56, 5.2, -74] },
  { id: 'med-sc-3', monumentId: 'sacrecoeur', hint: 'Derrière le dôme du Sacré-Cœur', position: [56, 9.8, -124] },

  // Place de la République (3)
  { id: 'med-rep-1', monumentId: 'republique', hint: 'Au pied du Lion de bronze de la République', position: [118, 1.4, -50] },
  { id: 'med-rep-2', monumentId: 'republique', hint: 'Au cœur du sit-in sous les drapeaux', position: [108, 1.4, -58] },
  { id: 'med-rep-3', monumentId: 'republique', hint: 'Près de la fanfare des grévistes à l’est', position: [128, 1.4, -64] },
];

export const MONUMENT_BY_ID: Record<string, MonumentDefinition> = Object.fromEntries(
  MONUMENTS.map((m) => [m.id, m])
);

import {
  EnterableBuildingDefinition,
  GarageSpotDefinition,
  MetroStationDefinition,
  MissionDefinition,
  RoadblockSpotDefinition,
  RoadworkZoneDefinition,
  SpeedRadarDefinition,
  StreetSignDefinition,
  StuntRampDefinition,
  TerraceSpotDefinition,
  TerritoryChapterDefinition,
  VelibStationDefinition,
} from '../types';

export const TERRITORY_CHAPTERS: TerritoryChapterDefinition[] = [
  {
    id: '75',
    badge: '75',
    title: 'Paris Centre & Monuments',
    subtitle: 'Grands boulevards, quais de Seine et poursuites au cœur des monuments historiques.',
    status: 'complete',
    statusLabel: 'Carte 3D complète',
    accentHex: '#E7B85A',
  },
  {
    id: '93',
    badge: '93',
    title: 'Portes Nord & Canal',
    subtitle: 'Chronos urbains, tremplins et pointes de vitesse depuis les portes de Montmartre.',
    status: 'challenges',
    statusLabel: 'Pack Défi actif · Carte Bientôt',
    accentHex: '#38BDF8',
  },
  {
    id: '94',
    badge: '94',
    title: 'Quais Est & Val-de-Marne',
    subtitle: 'Slaloms serrés, livraisons express et fuites le long des berges orientales.',
    status: 'challenges',
    statusLabel: 'Pack Défi actif · Carte Bientôt',
    accentHex: '#34D399',
  },
  {
    id: '92',
    badge: '92',
    title: 'La Défense & Boucle Ouest',
    subtitle: 'Esplanade de verre, échangeurs souterrains et défis de drift nocturne en préparation.',
    status: 'soon',
    statusLabel: 'Bientôt · Prochaine mise à jour',
    accentHex: '#A78BFA',
  },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'mission-intro-coursier',
    zoneId: '75',
    theme: 'livraison',
    isIntro: true,
    title: 'Premier Colis à Paname',
    subtitle:
      'Mission guidée : enfourchez votre scooter, passez chez Marcel au Bistrot Le Zinc et livrez le pli sous la Tour Eiffel.',
    rewardCash: 700,
    wantedOnStart: 0,
    timeLimitSec: 120,
    startPos: [-88, 0, 82],
    steps: [
      {
        label: 'Enfourchez le Scooter Paname garé devant vous',
        target: [-88, 0, 79],
        radius: 4.5,
        requireVehicleMount: true,
        controlHint: 'Touchez « Monter » (ou appuyez sur F) pour enfourcher le scooter vert',
        narrativeLine:
          'Marcel (Le Zinc) : « Petit, j’ai un pli urgent pour la Tour Eiffel. Prends le scoot devant toi ! »',
      },
      {
        label: 'Récupérez le colis au Bistrot Le Zinc',
        target: [-66, 0, 62],
        radius: 8,
        controlHint: 'Utilisez GAZ / ← → (ou ZQSD) jusqu’au bistrot Le Zinc de Marcel',
        narrativeLine:
          'Marcel : « Attrape le colis sur le comptoir extérieur et file vers la Dame de Fer ! »',
      },
      {
        label: 'Livrez le pli sous l’arche de la Tour Eiffel',
        target: [-88, 0, 56],
        radius: 11,
        controlHint: 'Suivez le tracé lumineux bleu jusqu’à l’arche · Nitro (Shift / bouton NITRO)',
        narrativeLine:
          'Client Eiffel : « Pile à l’heure ! Tu vas vite te faire un nom comme coursier à Paname. »',
      },
    ],
  },
  {
    id: 'mission-dernier-croissant',
    zoneId: '75',
    theme: 'livraison',
    title: 'Le Dernier Croissant',
    subtitle:
      'Livrez deux cafés parisiens avant l’ouverture. Bonus +400 € si le scooter arrive intact (> 50 %).',
    rewardCash: 1650,
    wantedOnStart: 0,
    timeLimitSec: 90,
    startPos: [-66, 0, 62],
    spawnVehicleKind: 'scooter',
    minVehicleHealthPct: 50,
    steps: [
      {
        label: 'Livrez la fournée à la Brasserie Royal Rivoli',
        target: [-4, 0, -61],
        radius: 9,
        controlHint: 'Traversez la Seine par le Pont Alexandre III',
        narrativeLine:
          'Gaspard (Royal Rivoli) : « Encore chaud ! File maintenant vers la butte Montmartre ! »',
      },
      {
        label: 'Terminez la tournée à la Terrasse des Abbesses',
        target: [38, 0, -64],
        radius: 9,
        controlHint: 'Évitez les chocs frontaux pour conserver le bonus intact',
      },
    ],
  },
  {
    id: 'mission-minuit-quais',
    zoneId: '75',
    theme: 'evasion',
    title: 'Minuit sur les Quais',
    subtitle:
      'Retrouvez un contact quai d’Orsay puis transportez la mallette en hors-bord sur la Seine jusqu’à Notre-Dame.',
    rewardCash: 2250,
    wantedOnStart: 1,
    timeLimitSec: 95,
    startPos: [-74, 0, 32],
    steps: [
      {
        label: 'Rejoignez le contact près du hors-bord quai d’Orsay',
        target: [-80, 0, 23],
        radius: 8,
        controlHint: 'Descendez sur le quai en contrebas au pied de la Tour Eiffel',
        narrativeLine:
          'Le Contact : « La police surveille les ponts. Prends le bateau amarré juste devant ! »',
      },
      {
        label: 'Embarquez à bord du hors-bord sur la Seine (F)',
        target: [-80, 0, 16.5],
        radius: 12,
        requireVehicleMount: true,
        controlHint: 'Approchez du bord de l’eau et appuyez sur F pour piloter le bateau',
      },
      {
        label: 'Transportez la mallette jusqu’à Notre-Dame par la Seine',
        target: [62, 0, 2],
        radius: 13,
        controlHint: 'Plein gaz entre les quais jusqu’à l’Île de la Cité',
      },
    ],
  },
  {
    id: 'mission-detour-montmartre',
    zoneId: '75',
    theme: 'vitesse',
    title: 'Un Détour par Montmartre',
    subtitle:
      'Conduisez une passagère exigeante du Louvre jusqu’au Sacré-Cœur avec deux arrêts imposés en route.',
    rewardCash: 1950,
    wantedOnStart: 0,
    timeLimitSec: 100,
    startPos: [30, 0, -34],
    spawnVehicleKind: 'taxi',
    steps: [
      {
        label: 'Prenez la cliente devant la Pyramide du Louvre',
        target: [36, 0, -20],
        radius: 9,
        controlHint: 'Suivez le marqueur bleu jusqu’à l’esplanade du Louvre',
        narrativeLine:
          'Claire : « Déposez-moi d’abord rue de Rivoli, je vous explique la suite en chemin. »',
      },
      {
        label: 'Marquez un arrêt devant la Brasserie Royal Rivoli',
        target: [-4, 0, -59],
        radius: 9,
        controlHint: 'Remontez la Rue de Rivoli vers l’ouest',
        narrativeLine:
          'Claire : « Mon frère nous attend sur le parvis du Sacré-Cœur. Foncez vers Montmartre ! »',
      },
      {
        label: 'Déposez la cliente au parvis du Sacré-Cœur',
        target: [56, 8.5, -88],
        radius: 11,
        controlHint: 'Empruntez la rampe de la Butte Montmartre jusqu’en haut',
      },
    ],
  },
  {
    id: 'mission-evasion-etoile',
    zoneId: '75',
    theme: 'evasion',
    challengeKind: 'evasion-survive',
    title: 'Évasion Express : L’Étoile',
    subtitle: '75 secondes sous alerte 3 ★ : semez la police ou survivez jusqu’au gong avec vos cascades.',
    rewardCash: 2400,
    wantedOnStart: 3,
    timeLimitSec: 75,
    startPos: [-82, 0, -56],
    steps: [
      {
        label: 'Semez les patrouilles ou tenez 75 s (boost Nitro avec Shift)',
        target: [-82, 0, -56],
        radius: 999,
      },
    ],
  },
  {
    id: 'mission-radar-cascades',
    zoneId: '75',
    theme: 'drift',
    challengeKind: 'stunt-radar',
    title: 'Défi Radars & Cascades',
    subtitle: 'Flashez 2 radars (> 85 km/h), passez 1 tremplin et scorez 200 pts de drift en 85 s.',
    rewardCash: 2300,
    wantedOnStart: 1,
    timeLimitSec: 85,
    startPos: [-74, 0, -48],
    spawnVehicleKind: 'sport',
    targetRadars: 2,
    targetJumps: 1,
    targetDriftPts: 200,
    steps: [
      {
        label: 'Flashez 2 radars, sautez 1 tremplin et driftez (200 pts)',
        target: [-46, 0, -24],
        radius: 999,
      },
    ],
  },
  {
    id: 'mission-louvre-heist',
    zoneId: '75',
    theme: 'evasion',
    title: 'Braquage du Louvre',
    subtitle: 'Dérobez le Diamant du Régent au Louvre et semez les patrouilles vers Montmartre.',
    rewardCash: 2500,
    wantedOnStart: 2,
    timeLimitSec: 95,
    startPos: [-26, 0, -4],
    steps: [
      {
        label: 'Rejoignez la Pyramide du Louvre',
        target: [36, 0, -18],
        radius: 10,
      },
      {
        label: 'Semez la police jusqu’au pied de Montmartre',
        target: [56, 0, -56],
        radius: 11,
      },
    ],
  },
  {
    id: 'mission-champs-sprint',
    zoneId: '75',
    theme: 'vitesse',
    title: 'Grand Prix des Champs-Élysées',
    subtitle: 'Course contre la montre de l’Étoile jusqu’au Pont Alexandre III.',
    rewardCash: 1800,
    wantedOnStart: 1,
    timeLimitSec: 65,
    startPos: [-80, 0, -52],
    steps: [
      {
        label: 'Passez sous l’Arc de Triomphe',
        target: [-95, 0, -68],
        radius: 9,
      },
      {
        label: 'Foncez vers la Place de la Concorde',
        target: [-26, 0, -34],
        radius: 10,
      },
      {
        label: 'Franchissez le Pont Alexandre III',
        target: [-40, 1.8, 4],
        radius: 9,
      },
    ],
  },
  {
    id: 'mission-rive-gauche',
    zoneId: '75',
    theme: 'livraison',
    title: 'Livraison Express · Cité → Eiffel',
    subtitle: 'Récupérez le colis fragile à Notre-Dame et livrez-le sous la Tour Eiffel sans casser le véhicule.',
    rewardCash: 2200,
    wantedOnStart: 2,
    timeLimitSec: 85,
    startPos: [18, 0, -24],
    spawnVehicleKind: 'scooter',
    minVehicleHealthPct: 35,
    steps: [
      {
        label: 'Prenez le colis sur le parvis de Notre-Dame',
        target: [68, 0, 12],
        radius: 9,
      },
      {
        label: 'Livrez la mallette sous la Tour Eiffel',
        target: [-88, 0, 56],
        radius: 11,
      },
    ],
  },
  {
    id: 'mission-93-periph',
    zoneId: '93',
    theme: 'livraison',
    title: 'Livraison Express Portes Nord (93)',
    subtitle: 'Défi secteur 93 : foncez en utilitaire ou scooter de Montmartre jusqu’à l’Arc de Triomphe.',
    rewardCash: 2050,
    wantedOnStart: 1,
    timeLimitSec: 70,
    startPos: [32, 0, -82],
    spawnVehicleKind: 'van',
    steps: [
      {
        label: 'Franchissez le tremplin de Montmartre',
        target: [40, 0, -56],
        radius: 10,
      },
      {
        label: 'Livrez le chargement à l’Arc de Triomphe',
        target: [-95, 0, -68],
        radius: 11,
      },
    ],
  },
  {
    id: 'mission-94-berges',
    zoneId: '94',
    theme: 'drift',
    title: 'Slalom des Berges Est (94)',
    subtitle: 'Défi secteur 94 : enchaînez les quais depuis la pointe orientale jusqu’à Concorde.',
    rewardCash: 2100,
    wantedOnStart: 2,
    timeLimitSec: 80,
    startPos: [104, 0, 18],
    steps: [
      {
        label: 'Longez le parvis de Notre-Dame en dérapage',
        target: [68, 0, 12],
        radius: 10,
      },
      {
        label: 'Passez le tremplin des Quais de Seine',
        target: [4, 0, 28],
        radius: 10,
      },
      {
        label: 'Terminez sur la Place de la Concorde',
        target: [-26, 0, -24],
        radius: 11,
      },
    ],
  },
  {
    id: 'mission-relais-multimodal',
    zoneId: '75',
    theme: 'vitesse',
    title: 'Relais Multimodal de Paname',
    subtitle:
      'Enchaînez terre et Seine : embarquez au quai d’Orsay en hors-bord, accostez à Notre-Dame puis grimpez au Sacré-Cœur.',
    rewardCash: 2550,
    wantedOnStart: 1,
    timeLimitSec: 110,
    startPos: [-80, 0, 32],
    spawnVehicleKind: 'scooter',
    steps: [
      {
        label: 'Embarquez sur le hors-bord au quai d’Orsay (F)',
        target: [-80, 0, 16.5],
        radius: 11,
        requireBoat: true,
        controlHint: 'Descendez à pied au bord de l’eau et appuyez sur F pour piloter le bateau',
      },
      {
        label: 'Naviguez sur la Seine jusqu’à l’Île de la Cité',
        target: [62, 0, 2],
        radius: 13,
        controlHint: 'Passez sous les ponts puis appuyez sur F devant le quai pour accoster',
      },
      {
        label: 'Rejoignez le parvis du Sacré-Cœur au sommet de Montmartre',
        target: [56, 8.5, -88],
        radius: 12,
        controlHint: 'Prenez une voiture ou un Vélib’ et montez le grand escalier de la Butte',
      },
    ],
  },
  {
    id: 'mission-fanfare-republique',
    zoneId: '75',
    theme: 'livraison',
    title: 'Fanfare & Ravitaillement à République',
    subtitle:
      'Apportez caisses de partitions et thermos de café au sit-in de la Place de la République sans abîmer le chargement.',
    rewardCash: 1650,
    wantedOnStart: 1,
    timeLimitSec: 90,
    minVehicleHealthPct: 75,
    startPos: [20, 0, -58],
    spawnVehicleKind: 'van',
    steps: [
      {
        label: 'Prenez le volant rue de Rivoli et foncez plein est',
        target: [68, 0, -58],
        radius: 11,
        requireVehicleMount: true,
        controlHint: 'Évitez les chocs pour conserver les +400 € de bonus intact',
      },
      {
        label: 'Rejoignez le sit-in et la fanfare place de la République',
        target: [103, 0, -58],
        radius: 12,
        narrativeLine:
          'Milo (Tubiste) : « Pile à l’heure ! La fanfare repart sur "J’ai deux passions" ! »',
      },
    ],
  },
];

export const STUNT_RAMPS: StuntRampDefinition[] = [
  {
    id: 'ramp-champ-de-mars',
    name: 'Tremplin du Champ-de-Mars',
    position: [-88, 0, 74],
    rotationY: Math.PI,
  },
  {
    id: 'ramp-concorde',
    name: 'Tremplin de la Concorde',
    position: [-46, 0, -24],
    rotationY: -Math.PI / 2,
  },
  {
    id: 'ramp-quai-seine',
    name: 'Tremplin des Quais',
    position: [4, 0, 28],
    rotationY: Math.PI / 2,
  },
  {
    id: 'ramp-montmartre',
    name: 'Tremplin de Montmartre',
    position: [40, 0, -56],
    rotationY: Math.PI,
  },
];

export const GARAGE_SPOTS: GarageSpotDefinition[] = [
  {
    id: 'garage-rive-gauche',
    name: 'Atelier Clandestin · Rive Gauche',
    position: [-60, 0, 70],
  },
  {
    id: 'garage-rivoli',
    name: 'Atelier Clandestin · Rivoli',
    position: [76, 0, -56],
  },
];

export const SPEED_RADARS: SpeedRadarDefinition[] = [
  {
    id: 'radar-champs',
    name: 'Radar Champs-Élysées',
    position: [-56, 0, -40],
    rotationY: Math.atan2(-69, 44),
    limitKmh: 50,
  },
  {
    id: 'radar-rivoli',
    name: 'Radar Rue de Rivoli',
    position: [28, 0, -53],
    rotationY: Math.PI,
    limitKmh: 50,
  },
  {
    id: 'radar-quais',
    name: 'Radar Quai d’Orsay',
    position: [-64, 0, 27],
    rotationY: 0,
    limitKmh: 50,
  },
  {
    id: 'radar-seine-est',
    name: 'Radar Voie Georges-Pompidou',
    position: [36, 0, 27],
    rotationY: 0,
    limitKmh: 70,
  },
];

export const ROADWORK_ZONES: RoadworkZoneDefinition[] = [
  {
    id: 'works-rivoli',
    name: 'Travaux Rue de Rivoli',
    position: [-24, 0, -58],
    yaw: 0,
  },
  {
    id: 'works-quai-champ',
    name: 'Chantier Rive Gauche',
    position: [-54, 0, 32],
    yaw: Math.PI / 2,
  },
];

export const TERRACE_SPOTS: TerraceSpotDefinition[] = [
  {
    id: 'terrace-bistrot',
    name: 'Terrasse Le Zinc',
    position: [-62, 0, 56],
    yaw: Math.PI,
    awningColorHex: 0xb83b3b,
  },
  {
    id: 'terrace-rivoli',
    name: 'Terrasse Royal Rivoli',
    position: [-8, 0, -61],
    yaw: 0,
    awningColorHex: 0x264673,
  },
  {
    id: 'terrace-montmartre',
    name: 'Terrasse des Abbesses',
    position: [38, 0, -66],
    yaw: 0,
    awningColorHex: 0x156847,
  },
];

export const STREET_SIGNS: StreetSignDefinition[] = [
  { id: 'sign-champs', label: 'Av. des Champs-Élysées', position: [-78, 0, -46], yaw: 0.4 },
  { id: 'sign-rivoli', label: 'Rue de Rivoli', position: [12, 0, -52], yaw: 0 },
  { id: 'sign-orsay', label: 'Quai d’Orsay', position: [-78, 0, 31], yaw: 0 },
  { id: 'sign-abbesses', label: 'Butte Montmartre', position: [49, 0, -62], yaw: 0 },
  { id: 'sign-republique', label: 'Place de la République', position: [97, 0, -52], yaw: 0 },
];

export const METRO_STATIONS: MetroStationDefinition[] = [
  {
    id: 'metro-eiffel',
    name: 'Métro Bir-Hakeim (Tour Eiffel)',
    nextName: 'Concorde / Louvre',
    position: [-74, 0, 42],
    exitOffset: [0, 0, 4],
  },
  {
    id: 'metro-louvre',
    name: 'Métro Palais-Royal (Louvre)',
    nextName: 'Abbesses (Montmartre)',
    position: [14, 0, -48],
    exitOffset: [0, 0, 4],
  },
  {
    id: 'metro-montmartre',
    name: 'Métro Abbesses (Montmartre)',
    nextName: 'République (Sit-in & Fanfare)',
    position: [44, 0, -64],
    exitOffset: [-4, 0, 0],
  },
  {
    id: 'metro-republique',
    name: 'Métro République (Place)',
    nextName: 'Bir-Hakeim (Tour Eiffel)',
    position: [102, 0, -45],
    exitOffset: [0, 0, 4],
  },
];

export const VELIB_STATIONS: VelibStationDefinition[] = [
  {
    id: 'velib-eiffel',
    name: 'Station Vélib’ Champ-de-Mars',
    position: [-82, 0, 72],
    yaw: Math.PI,
  },
  {
    id: 'velib-champs',
    name: 'Station Vélib’ Champs-Élysées',
    position: [-70, 0, -40],
    yaw: Math.PI * 0.75,
  },
  {
    id: 'velib-concorde',
    name: 'Station Vélib’ Concorde',
    position: [-14, 0, -24],
    yaw: Math.PI / 2,
  },
  {
    id: 'velib-louvre',
    name: 'Station Vélib’ Rivoli-Louvre',
    position: [22, 0, -50],
    yaw: Math.PI / 2,
  },
  {
    id: 'velib-notredame',
    name: 'Station Vélib’ Parvis Notre-Dame',
    position: [68, 0.2, 18],
    yaw: -Math.PI / 2,
  },
];

export const ROADBLOCK_SPOTS: RoadblockSpotDefinition[] = [
  {
    id: 'rb-champs',
    name: 'Barrage Champs-Élysées',
    position: [-62, 0, -47],
    yaw: Math.atan2(-69, 44),
  },
  {
    id: 'rb-rivoli',
    name: 'Barrage Rue de Rivoli',
    position: [8, 0, -58],
    yaw: Math.PI / 2,
  },
  {
    id: 'rb-alexandre',
    name: 'Barrage Pont Alexandre III',
    position: [-40, 0, -15],
    yaw: 0,
  },
  {
    id: 'rb-quai-orsay',
    name: 'Barrage Quai d’Orsay',
    position: [-74, 0, 26],
    yaw: Math.PI / 2,
  },
];

export const ENTERABLE_BUILDINGS: EnterableBuildingDefinition[] = [
  {
    id: 'bistrot-paname',
    name: 'Bistrot Le Zinc de Paname',
    category: 'bistrot',
    doorPosition: [-66, 0, 62],
    exteriorFacingYaw: Math.PI,
    interiorCenter: [0, 0, -300],
    hostName: 'Marcel',
    hostRole: 'Patron du Zinc',
    serviceLabel: 'Commander un Café Crème (+100% Santé · 40 €)',
    serviceCost: 40,
    serviceKind: 'heal',
    accentHex: 0xb83b3b,
  },
  {
    id: 'brasserie-rivoli',
    name: 'Brasserie Le Royal Rivoli',
    category: 'brasserie',
    doorPosition: [-4, 0, -63],
    exteriorFacingYaw: 0,
    interiorCenter: [60, 0, -300],
    hostName: 'Gaspard',
    hostRole: 'Fixer de la Rue de Rivoli',
    serviceLabel: 'Effacer le dossier Police (-2 ★ · 220 €)',
    serviceCost: 220,
    serviceKind: 'bribe',
    accentHex: 0x264673,
  },
  {
    id: 'galerie-montmartre',
    name: 'Galerie & Atelier Montmartre',
    category: 'galerie',
    doorPosition: [34, 0, -68],
    exteriorFacingYaw: 0,
    interiorCenter: [120, 0, -300],
    hostName: 'Camille',
    hostRole: 'Marchande d’Art',
    serviceLabel: 'Vendre un croquis de Paris (+250 €)',
    serviceCost: 0,
    serviceKind: 'payout',
    accentHex: 0x8a5a32,
  },
];

export const PARISIAN_ENCOUNTER_LINES: string[] = [
  '« Pardon ! On ne pousse pas sur le trottoir ! »',
  '« Vous avez vu la circulation place de l’Étoile ? Un enfer ! »',
  '« Encore un Vélib’ garé n’importe comment devant le bistrot... »',
  '« Un p’tit café allongé ? Ça fait 6 euros, monsieur ! »',
  '« Attention, la Préfecture contrôle sur le quai d’Orsay aujourd’hui. »',
  '« Quelle lumière dorée sur la Seine ce soir ! »',
  '« Vous croyez que le Métro passe à l’heure aujourd’hui ? »',
  '« Chapeau l’artiste ! Toujours pressé à Paname ! »',
];

export const RADIO_SATIRE_LINES: string[] = [
  'Info Périph’ : 42 km de bouchons porte de Saint-Cloud à cause d’un scooter mal garé.',
  'Pub : Assurance Place de l’Étoile — douze avenues, zéro constat, franchise offerte !',
  'Flash Social : Les statues du Louvre réclament la semaine de 32 heures.',
  'Pub : Croissant Artisanal Doré à l’Or Fin — seulement 14,50 € chez Maison Chic.',
  'Météo Paname : Ciel doré idéal pour griller trois radars rue de Rivoli.',
  'Préfecture : Un conducteur en Deuche Rétro vient de semer deux patrouilles sur les quais.',
  'Pub : RER B Zen Academy — retrouvez votre calme en moins de 45 minutes d’attente.',
  'Culture : Le Pont Alexandre III fermé aux trottinettes... sauf les vôtres.',
  'Info Trafic : Évitez la place de l’Étoile, douze avenues et zéro priorité respectée.',
  'Flash Grève : Circulation alternée : seuls les véhicules bleus, blancs ou rouges roulent.',
  'Direct République : Sit-in géant, drapeaux et fanfare autour de Marianne !',
];

export const FANFARE_PASSIONS_LINES: string[] = [
  '🎺 « J’ai deux passions, la fanfare, la révolution ! »',
  '🥁 « Vive les blocages, les manifs et le sit-in à République ! »',
  '🎷 « Se soutenir, construire le rêve, que la place entière se lève ! »',
  '🚩 « J’ai deux passions, le tuba et le saxo sur les pavés de Paname ! »',
];

export function computeMissionDurationRange(
  missions: MissionDefinition[]
): { minSec: number; maxSec: number; label: string } {
  if (missions.length === 0) {
    return { minSec: 0, maxSec: 0, label: '0 s' };
  }
  let minSec = Infinity;
  let maxSec = -Infinity;
  for (const m of missions) {
    if (m.timeLimitSec < minSec) minSec = m.timeLimitSec;
    if (m.timeLimitSec > maxSec) maxSec = m.timeLimitSec;
  }
  const label = minSec === maxSec ? `${minSec} s` : `${minSec} à ${maxSec} s`;
  return { minSec, maxSec, label };
}




