import * as THREE from 'three';
import { ParisMaterials } from './materials';

export interface MonumentBuildResult {
  group: THREE.Group;
  eiffelSparkles?: THREE.Points;
  eiffelBeacon?: THREE.Mesh;
  eternalFlame?: THREE.Mesh;
  beaconLight?: THREE.PointLight;
}

function addShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// 1. LA TOUR EIFFEL (-88, 0, 56)
export function buildEiffelTower(mats: ParisMaterials): {
  group: THREE.Group;
  sparkles: THREE.Points;
  beaconLight: THREE.PointLight;
} {
  const group = new THREE.Group();
  group.name = 'monument-eiffel';

  // 4 Stone masonry pedestals at corners
  const pedGeo = new THREE.BoxGeometry(5.2, 2.2, 5.2);
  const corners: [number, number][] = [
    [-7.5, 7.5],
    [7.5, 7.5],
    [-7.5, -7.5],
    [7.5, -7.5],
  ];
  for (const [cx, cz] of corners) {
    const ped = new THREE.Mesh(pedGeo, mats.limestone);
    ped.position.set(cx, 1.1, cz);
    group.add(ped);
  }

  // 4 Sweeping curved lower legs using TubeGeometry along CatmullRomCurve3
  for (const [cx, cz] of corners) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 1.8, cz),
      new THREE.Vector3(cx * 0.72, 11, cz * 0.72),
      new THREE.Vector3(cx * 0.48, 22, cz * 0.48),
      new THREE.Vector3(cx * 0.34, 34, cz * 0.34),
    ]);
    const legGeo = new THREE.TubeGeometry(legCurve, 16, 1.15, 6, false);
    const leg = new THREE.Mesh(legGeo, mats.eiffelIron);
    group.add(leg);

    // Inner diagonal cross-brace strut
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.85, 2.0, cz * 0.85),
      new THREE.Vector3(cx * 0.54, 14, cz * 0.54),
    ]);
    const innerGeo = new THREE.TubeGeometry(innerCurve, 8, 0.45, 5, false);
    group.add(new THREE.Mesh(innerGeo, mats.eiffelIron));
  }

  // Decorative iron arches connecting the 4 legs at y ~ 9
  const archGeo = new THREE.TorusGeometry(4.6, 0.35, 6, 18, Math.PI);
  const archOffsets: [number, number, number][] = [
    [0, 6.2, 5.4],
    [0, 6.2, -5.4],
    [5.4, 6.2, 0],
    [-5.4, 6.2, 0],
  ];
  archOffsets.forEach(([ax, ay, az], idx) => {
    const arch = new THREE.Mesh(archGeo, mats.eiffelLattice);
    arch.position.set(ax, ay, az);
    if (idx >= 2) arch.rotation.y = Math.PI / 2;
    group.add(arch);
  });

  // First Observation Deck (y = 14)
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.4, 11.6), mats.eiffelIron);
  deck1.position.y = 14;
  group.add(deck1);
  const deck1Trim = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.35, 12.2), mats.brushedGold);
  deck1Trim.position.y = 14.8;
  group.add(deck1Trim);

  // Tapered Lattice Body (First -> Second Deck)
  const midLattice = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 5.2, 18, 4, 1, true),
    mats.eiffelLattice
  );
  midLattice.rotation.y = Math.PI / 4;
  midLattice.position.y = 24;
  group.add(midLattice);

  // Second Observation Deck (y = 33.5)
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 6.8), mats.eiffelIron);
  deck2.position.y = 33.5;
  group.add(deck2);

  // Upper Tapered Spire (Second -> Summit Deck)
  const upperSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 2.9, 32, 4, 1, true),
    mats.eiffelLattice
  );
  upperSpire.rotation.y = Math.PI / 4;
  upperSpire.position.y = 50;
  group.add(upperSpire);

  // Third Summit Deck (y = 66)
  const deck3 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.6, 1.8, 8), mats.eiffelIron);
  deck3.position.y = 66;
  group.add(deck3);

  // Lantern Cupola & Radio Antenna Spire (to y = 78)
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8), mats.brushedGold);
  cupola.position.y = 67.6;
  group.add(cupola);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.32, 10, 8), mats.steelFrame);
  antenna.position.y = 73;
  group.add(antenna);

  // Night sparkle point cloud along the tower silhouette
  const sparkleCount = 260;
  const positions = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    const h = 3 + Math.random() * 64;
    const halfSpan = h < 14 ? 7.2 - (h / 14) * 2.5 : h < 34 ? 4.8 - ((h - 14) / 20) * 1.8 : 2.8 - ((h - 34) / 34) * 1.8;
    const side = i % 4;
    const along = (Math.random() * 2 - 1) * halfSpan;
    positions[i * 3] = side < 2 ? along : side === 2 ? halfSpan : -halfSpan;
    positions[i * 3 + 1] = h;
    positions[i * 3 + 2] = side < 2 ? (side === 0 ? halfSpan : -halfSpan) : along;
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sparkleMat = new THREE.PointsMaterial({
    color: 0xffe49e,
    size: 0.75,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  group.add(sparkles);

  const beaconLight = new THREE.PointLight(0xffcb6b, 0, 95, 1.6);
  beaconLight.position.set(0, 68, 0);
  group.add(beaconLight);

  addShadow(group, true, true);
  sparkles.castShadow = false;
  return { group, sparkles, beaconLight };
}

// 2. L'ARC DE TRIOMPHE (-95, 0, -68)
export function buildArcDeTriomphe(mats: ParisMaterials): {
  group: THREE.Group;
  flame: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'monument-arc';

  // Circular raised stone island plaza
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.4, 0.35, 32), mats.cobble);
  plaza.position.y = 0.17;
  group.add(plaza);

  // Left & Right monumental piers (with central walkable arch!)
  const pierGeo = new THREE.BoxGeometry(5.2, 13.5, 9.6);
  const leftPier = new THREE.Mesh(pierGeo, mats.limestone);
  leftPier.position.set(-5.2, 6.75, 0);
  group.add(leftPier);

  const rightPier = new THREE.Mesh(pierGeo, mats.limestone);
  rightPier.position.set(5.2, 6.75, 0);
  group.add(rightPier);

  // Sculpted pedestal reliefs & pilasters on piers
  const reliefGeo = new THREE.BoxGeometry(1.4, 4.2, 0.5);
  [-5.2, 5.2].forEach((px) => {
    [-4.95, 4.95].forEach((pz) => {
      const relief = new THREE.Mesh(reliefGeo, mats.whiteTravertine);
      relief.position.set(px, 4.2, pz);
      group.add(relief);
    });
  });

  // Central vaulted arch spandrel & entablature
  const topBlock = new THREE.Mesh(new THREE.BoxGeometry(15.8, 4.6, 9.8), mats.limestone);
  topBlock.position.y = 15.8;
  group.add(topBlock);

  // Extruded Arch crown
  const archShape = new THREE.Shape();
  archShape.moveTo(-7.8, 0);
  archShape.lineTo(7.8, 0);
  archShape.lineTo(7.8, 5.0);
  archShape.lineTo(-7.8, 5.0);
  archShape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 2.75, 0, Math.PI, false);
  archShape.holes.push(hole);
  const archExtrude = new THREE.ExtrudeGeometry(archShape, {
    depth: 9.6,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  archExtrude.translate(0, 0, -4.8);
  const archMesh = new THREE.Mesh(archExtrude, mats.limestone);
  archMesh.position.y = 8.6;
  group.add(archMesh);

  // Cornice & Attic Frieze
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.9, 10.6), mats.whiteTravertine);
  cornice.position.y = 13.8;
  group.add(cornice);

  const attic = new THREE.Mesh(new THREE.BoxGeometry(16.2, 2.2, 10.0), mats.limestone);
  attic.position.y = 18.6;
  group.add(attic);

  const topBalustrade = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.7, 10.4), mats.whiteTravertine);
  topBalustrade.position.y = 20.0;
  group.add(topBalustrade);

  // Tomb of the Unknown Soldier & Eternal Flame under the arch
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 1.8), mats.pinkGranite);
  slab.position.set(0, 0.42, 0);
  group.add(slab);

  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.25, 16), mats.brushedGold);
  brazier.position.set(0, 0.65, 0);
  group.add(brazier);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9d2e });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 10), flameMat);
  flame.position.set(0, 1.1, 0);
  group.add(flame);

  addShadow(group, true, true);
  flame.castShadow = false;
  return { group, flame };
}

// 3. LE PALAIS & LA PYRAMIDE DU LOUVRE (36, 0, -34)
export function buildLouvre(mats: ParisMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'monument-louvre';

  // Cour Napoléon paved plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(46, 0.25, 42), mats.cobble);
  plaza.position.y = 0.12;
  group.add(plaza);

  // Reflecting water basins flanking the Pyramid
  const basinGeo = new THREE.BoxGeometry(10, 0.18, 10);
  const basinPositions: [number, number][] = [
    [-9.5, -8.5],
    [9.5, -8.5],
    [-9.5, 8.5],
    [9.5, 8.5],
  ];
  for (const [bx, bz] of basinPositions) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.35, 10.8), mats.limestone);
    rim.position.set(bx, 0.2, bz);
    group.add(rim);
    const water = new THREE.Mesh(basinGeo, mats.seineWater);
    water.position.set(bx, 0.34, bz);
    group.add(water);
  }

  // Main Louvre Glass Pyramid (4-sided cone)
  const pyrGeo = new THREE.ConeGeometry(8.2, 7.6, 4, 1);
  pyrGeo.rotateY(Math.PI / 4);
  const pyramid = new THREE.Mesh(pyrGeo, mats.louvreGlass);
  pyramid.position.y = 4.05;
  pyramid.renderOrder = 2;
  group.add(pyramid);

  // Brushed steel structural wireframe lattice over the pyramid
  const pyrEdges = new THREE.EdgesGeometry(pyrGeo);
  const pyrFrame = new THREE.LineSegments(
    pyrEdges,
    new THREE.LineBasicMaterial({ color: 0xbac4ce })
  );
  pyrFrame.position.copy(pyramid.position);
  group.add(pyrFrame);

  // 3 Mini flanking Pyramidions
  const miniGeo = new THREE.ConeGeometry(2.1, 2.0, 4);
  miniGeo.rotateY(Math.PI / 4);
  const miniCoords: [number, number][] = [
    [-9.5, 0],
    [9.5, 0],
    [0, -10.5],
  ];
  for (const [mx, mz] of miniCoords) {
    const mini = new THREE.Mesh(miniGeo, mats.louvreGlass);
    mini.position.set(mx, 1.25, mz);
    group.add(mini);
  }

  // Three Classical Palace Wings (North, East, South forming Cour Napoléon U-shape)
  const buildWing = (w: number, d: number, x: number, z: number) => {
    const wing = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 10.5, d), mats.haussmannFacade);
    body.position.y = 5.25;
    wing.add(body);

    // Mansard slate roof (trapezoidal prism via CylinderGeometry 4-sided)
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(w, d) * 0.36, Math.min(w, d) * 0.68, 3.2, 4),
      mats.slateRoof
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.min(w, d), 1, d / Math.min(w, d));
    roof.position.y = 12.1;
    wing.add(roof);

    // Central pavilion pediment
    const pav = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w, 8), 12.2, Math.min(d, 8) + 0.8), mats.limestone);
    pav.position.y = 6.1;
    wing.add(pav);

    wing.position.set(x, 0, z);
    return wing;
  };

  group.add(buildWing(38, 8.5, 0, -17.5)); // North wing
  group.add(buildWing(38, 8.5, 0, 17.5));  // South wing
  group.add(buildWing(8.5, 43, 18.5, 0));  // East wing

  addShadow(group, true, true);
  pyramid.castShadow = false;
  return group;
}

// 4. CATHÉDRALE NOTRE-DAME DE PARIS (86, 0, 12)
export function buildNotreDame(mats: ParisMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'monument-notredame';

  // Main Nave & Choir body
  const nave = new THREE.Mesh(new THREE.BoxGeometry(24, 12.5, 11.5), mats.limestone);
  nave.position.set(2, 6.25, 0);
  group.add(nave);

  // Steep pitched Gothic lead roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-5.9, 0);
  roofShape.lineTo(5.9, 0);
  roofShape.lineTo(0, 5.0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 22, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-9, 12.5, 0);
  const roof = new THREE.Mesh(roofGeo, mats.slateRoof);
  group.add(roof);

  // Twin Gothic West Bell Towers (facing -X towards the Parvis)
  const towerGeo = new THREE.BoxGeometry(5.0, 21, 4.4);
  [-3.8, 3.8].forEach((tz) => {
    const tower = new THREE.Mesh(towerGeo, mats.limestone);
    tower.position.set(-10.5, 10.5, tz);
    group.add(tower);

    // Belfry louvered arches
    const belfry = new THREE.Mesh(new THREE.BoxGeometry(5.25, 4.5, 2.2), mats.slateRoof);
    belfry.position.set(-10.5, 16.8, tz);
    group.add(belfry);

    // Crown balustrade
    const crown = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.8, 4.8), mats.whiteTravertine);
    crown.position.set(-10.5, 21.2, tz);
    group.add(crown);
  });

  // Central West Facade Gallery & Triple Portals
  const westGallery = new THREE.Mesh(new THREE.BoxGeometry(4.6, 13.5, 3.6), mats.limestone);
  westGallery.position.set(-10.5, 6.75, 0);
  group.add(westGallery);

  // Glowing Rose Window (Rosace) on West Facade
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.35, 24), mats.roseGlass);
  rose.rotation.z = Math.PI / 2;
  rose.position.set(-12.9, 9.8, 0);
  group.add(rose);

  // Side Rose Windows on Transept
  [-6.0, 6.0].forEach((tz) => {
    const sideRose = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.35, 20), mats.roseGlass);
    sideRose.rotation.x = Math.PI / 2;
    sideRose.position.set(-1, 9.4, tz);
    group.add(sideRose);
  });

  // Flying Buttresses along both sides of the Nave
  const buttressGeo = new THREE.BoxGeometry(1.2, 9.0, 1.4);
  const flyerGeo = new THREE.BoxGeometry(0.7, 0.7, 3.2);
  for (let bx = -5; bx <= 10; bx += 3.6) {
    [-6.9, 6.9].forEach((bz) => {
      const pier = new THREE.Mesh(buttressGeo, mats.limestone);
      pier.position.set(bx, 4.5, bz);
      group.add(pier);

      const flyer = new THREE.Mesh(flyerGeo, mats.limestone);
      flyer.position.set(bx, 9.2, bz * 0.84);
      flyer.rotation.x = bz > 0 ? 0.45 : -0.45;
      group.add(flyer);
    });
  }

  // Reconstructed Gothic Flèche (Spire) at the crossing
  const flecheBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 4.5, 8), mats.slateRoof);
  flecheBase.position.set(-1, 18.2, 0);
  group.add(flecheBase);

  const flecheSpire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 13.5, 8), mats.brushedGold);
  flecheSpire.position.set(-1, 26.8, 0);
  group.add(flecheSpire);

  addShadow(group, true, true);
  return group;
}

// 5. BASILIQUE DU SACRÉ-CŒUR (56, 8.5, -108)
export function buildSacreCoeur(mats: ParisMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'monument-sacrecoeur';

  // Parvis stone terrace plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 28), mats.whiteTravertine);
  plinth.position.y = 0.4;
  group.add(plinth);

  // Main Romano-Byzantine Basilica Body
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(18, 10.5, 20), mats.whiteTravertine);
  mainBody.position.set(0, 5.6, -2);
  group.add(mainBody);

  // Triple Portico Arched Entrance (South facing +Z)
  const portico = new THREE.Mesh(new THREE.BoxGeometry(12, 7.2, 3.6), mats.whiteTravertine);
  portico.position.set(0, 4.0, 9.2);
  group.add(portico);

  // Central Great Ovoid Dome (LatheGeometry for authentic ovoid profile!)
  const domePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(4.4, 0),
    new THREE.Vector2(4.4, 4.0),
    new THREE.Vector2(4.0, 7.5),
    new THREE.Vector2(2.6, 10.5),
    new THREE.Vector2(1.0, 12.2),
    new THREE.Vector2(0, 12.6),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 24);
  const centralDome = new THREE.Mesh(domeGeo, mats.whiteTravertine);
  centralDome.position.set(0, 10.8, -1.5);
  group.add(centralDome);

  // Dome Lantern & Golden Cross
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 3.2, 12), mats.whiteTravertine);
  lantern.position.set(0, 24.4, -1.5);
  group.add(lantern);

  const domeTip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.2, 12), mats.brushedGold);
  domeTip.position.set(0, 27.0, -1.5);
  group.add(domeTip);

  // Flanking Side Domes
  const sideDomeGeo = new THREE.LatheGeometry(
    domePts.map((p) => new THREE.Vector2(p.x * 0.52, p.y * 0.56)),
    16
  );
  const sideDomeCoords: [number, number][] = [
    [-5.8, 5.2],
    [5.8, 5.2],
    [-5.8, -6.8],
    [5.8, -6.8],
  ];
  for (const [sx, sz] of sideDomeCoords) {
    const sd = new THREE.Mesh(sideDomeGeo, mats.whiteTravertine);
    sd.position.set(sx, 10.8, sz);
    group.add(sd);
  }

  // Tall North Campanile Bell Tower (housing La Savoyarde)
  const campanile = new THREE.Mesh(new THREE.BoxGeometry(5.2, 22, 5.2), mats.whiteTravertine);
  campanile.position.set(0, 11.4, -12.5);
  group.add(campanile);

  const campDome = new THREE.Mesh(sideDomeGeo, mats.whiteTravertine);
  campDome.position.set(0, 22.4, -12.5);
  group.add(campDome);

  addShadow(group, true, true);
  return group;
}

// 6. PLACE DE LA CONCORDE & OBÉLISQUE DE LOUXOR (-26, 0, -24)
export function buildConcorde(mats: ParisMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'monument-concorde';

  // Octagonal plaza carpet
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(21, 21.4, 0.18, 8), mats.cobble);
  plaza.position.y = 0.09;
  group.add(plaza);

  // Granite Pedestal of the Obelisk
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 3.8), mats.limestone);
  base1.position.y = 0.8;
  group.add(base1);
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 2.6), mats.pinkGranite);
  base2.position.y = 3.0;
  group.add(base2);

  // Luxor Obelisk Shaft (tapered 4-sided stone monolith)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.15, 13.5, 4), mats.pinkGranite);
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = 11.2;
  group.add(shaft);

  // Gilded Golden Pyramidion Cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.9, 4), mats.brushedGold);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 18.9;
  group.add(cap);

  // Twin Classical Fountains (North & South of the Obelisk)
  const buildFountain = (fz: number) => {
    const fGroup = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.7, 20), mats.limestone);
    basin.position.y = 0.45;
    fGroup.add(basin);

    const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.1, 20), mats.seineWater);
    waterDisk.position.y = 0.82;
    fGroup.add(waterDisk);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.6, 12), mats.steelFrame);
    stem.position.y = 1.9;
    fGroup.add(stem);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.4, 0.55, 16), mats.steelFrame);
    bowl.position.y = 2.9;
    fGroup.add(bowl);

    fGroup.position.set(0, 0, fz);
    return fGroup;
  };

  group.add(buildFountain(-12));
  group.add(buildFountain(12));

  addShadow(group, true, true);
  return group;
}

// 7. PLACE DE LA RÉPUBLIQUE · MARIANNE, SIT-IN, GRÈVE, DRAPEAUX & FANFARE (118, 0, -58)
function makeCanvasSignTexture(
  bgHex: string,
  borderHex: string,
  textHex: string,
  lines: string[],
  maxAniso: number,
  w = 256,
  h = 128
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = lines.length > 1 ? Math.floor(h * 0.27) : Math.floor(h * 0.34);
  ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  if (lines.length === 1) {
    ctx.fillText(lines[0], w / 2, h / 2, w - 24);
  } else {
    const step = h / (lines.length + 1);
    lines.forEach((line, idx) => {
      ctx.fillText(line, w / 2, step * (idx + 1), w - 24);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function makeFlagTexture(
  kind: 'tricolore' | 'greve' | 'fanfare',
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  if (kind === 'tricolore') {
    ctx.fillStyle = '#0f3f9c';
    ctx.fillRect(0, 0, 86, 160);
    ctx.fillStyle = '#f8f8f5';
    ctx.fillRect(86, 0, 84, 160);
    ctx.fillStyle = '#d4242b';
    ctx.fillRect(170, 0, 86, 160);
  } else if (kind === 'greve') {
    ctx.fillStyle = '#c81e24';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#f8f5ee';
    ctx.fillRect(0, 126, 256, 14);
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GRÈVE', 128, 66);
  } else {
    ctx.fillStyle = '#5b21b6';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#f4c254';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 142, 256, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('2 PASSIONS', 128, 64);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('FANFARE', 128, 102);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildPlaceDeLaRepublique(
  mats: ParisMaterials,
  maxAnisotropy = 4
): {
  group: THREE.Group;
  animate: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  group.name = 'monument-republique';

  // 1. Broad circular cobblestone & granite esplanade
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(22.5, 23, 0.16, 40), mats.cobble);
  plaza.position.y = 0.08;
  group.add(plaza);

  const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.1, 0.28, 24), mats.sidewalkStone);
  innerRing.position.y = 0.14;
  group.add(innerRing);

  // Monument steps (3 granite tiers)
  for (let i = 0; i < 3; i++) {
    const r = 6.2 - i * 0.85;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.18, 0.36, 16), mats.limestone);
    step.position.y = 0.34 + i * 0.34;
    group.add(step);
  }

  // Sculpted Bronze & Stone Material
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x3b483d,
    roughness: 0.42,
    metalness: 0.72,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x22252b,
    roughness: 0.5,
    metalness: 0.65,
  });

  // 2. Central Pedestal & Column (y = 1.2 .. 10.0)
  const pedBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 5.6), mats.limestone);
  pedBase.position.y = 2.6;
  group.add(pedBase);

  const pedMid = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.65, 5.2, 16), mats.whiteTravertine);
  pedMid.position.y = 6.6;
  group.add(pedMid);

  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.35, 0.9, 16), mats.limestone);
  pedCap.position.y = 9.6;
  group.add(pedCap);

  // Relief plaques around the pedestal
  const reliefMat = bronzeMat;
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.25), reliefMat);
    plaque.position.set(Math.sin(ry) * 2.85, 2.8, Math.cos(ry) * 2.85);
    plaque.rotation.y = ry;
    group.add(plaque);
  });

  // Guarding Bronze Lion at the South Foot (+Z facing Rue de Rivoli)
  const lion = new THREE.Group();
  const lionBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 2.0), bronzeMat);
  lionBody.position.set(0, 0.75, 0);
  const lionMane = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), bronzeMat);
  lionMane.position.set(0, 1.25, 0.78);
  const lionHead = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.7), bronzeMat);
  lionHead.position.set(0, 1.32, 1.18);
  const lionUrn = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.55), mats.pinkGranite);
  lionUrn.position.set(0, 0.45, 1.35);
  lion.add(lionBody, lionMane, lionHead, lionUrn);
  lion.position.set(0, 1.1, 4.1);
  group.add(lion);

  // 3. Statue of Marianne atop the Pedestal (y = 10.05 .. 16.5)
  const marianne = new THREE.Group();
  marianne.position.y = 10.05;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.55, 16), bronzeMat);
  plinth.position.y = 0.28;
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.12, 3.3, 14), bronzeMat);
  robe.position.y = 2.1;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 1.3, 12), bronzeMat);
  torso.position.y = 4.2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bronzeMat);
  head.position.y = 5.15;
  const phrygianCap = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.78, 10), bronzeMat);
  phrygianCap.position.set(0, 5.58, -0.05);
  phrygianCap.rotation.x = -0.22;

  // Raised right arm holding the Gilded Olive Branch
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.85, 8), bronzeMat);
  rightArm.position.set(-0.68, 5.3, 0.1);
  rightArm.rotation.z = 0.28;
  const oliveBranch = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 8), mats.brushedGold);
  oliveBranch.position.set(-0.96, 6.45, 0.1);
  oliveBranch.rotation.z = 0.24;

  // Left arm resting on the Constitutional Tablet
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.2), mats.brushedGold);
  tablet.position.set(0.8, 3.2, 0.2);

  marianne.add(plinth, robe, torso, head, phrygianCap, rightArm, oliveBranch, tablet);
  group.add(marianne);

  // 4. Sit-in Protesters (14 composite seated demonstrators wearing gilets & holding slogans)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2b394, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.85 });
  const coatPalette = [
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 }), // Gilet jaune
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }),  // Veste rouge
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.82 }), // Bleu ouvrier
    new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.8 }),  // Violet
  ];
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x8b6742, roughness: 0.85 });

  const signTextures = [
    makeCanvasSignTexture('#f8f5ee', '#b91c1c', '#18181b', ['GRÈVE', 'GÉNÉRALE'], maxAnisotropy),
    makeCanvasSignTexture('#fef08a', '#18181b', '#18181b', ['SIT-IN', 'RÉPUBLIQUE'], maxAnisotropy),
    makeCanvasSignTexture('#ffffff', '#6d28d9', '#4c1d95', ['J’AI DEUX', 'PASSIONS'], maxAnisotropy),
    makeCanvasSignTexture('#fee2e2', '#dc2626', '#991b1b', ['LA FANFARE', 'RÉVOLUTION'], maxAnisotropy),
  ];
  const signMats = signTextures.map(
    (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide })
  );

  const sitInCoords: [number, number, number, boolean][] = [
    [-11.5, -5.5, 0.6, true],
    [-13.0, -1.5, 1.2, false],
    [-12.2, 3.2, 1.9, true],
    [-9.5, 7.2, 2.4, true],
    [-6.0, 10.2, 2.8, false],
    [-1.8, 11.8, 3.1, true],
    [2.8, 11.4, -2.9, false],
    [6.6, 9.6, -2.4, true],
    [-9.2, -9.2, 0.8, true],
    [-5.0, -11.5, 0.3, false],
    [0.0, -12.4, 0.0, true],
    [5.2, -11.2, -0.4, false],
    [-15.5, 1.2, 1.4, true],
    [-14.2, 6.4, 2.1, false],
  ];

  const protesterArms: { arm: THREE.Object3D; phase: number }[] = [];

  sitInCoords.forEach(([sx, sz, syaw, hasSign], idx) => {
    const p = new THREE.Group();
    const coatMat = coatPalette[idx % coatPalette.length];

    // Crossed seated legs resting flush on pavement
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.56), pantsMat);
    legs.position.set(0, 0.14, 0.12);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.62, 10), coatMat);
    torso.position.set(0, 0.52, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
    head.position.set(0, 0.98, 0);
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 6), coatMat);
    leftArm.position.set(-0.24, 0.62, 0.1);
    leftArm.rotation.x = -0.6;

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.24, 0.72, 0);
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 6), coatMat);
    rightArm.position.set(0, 0.18, 0.08);
    rightArmPivot.add(rightArm);

    if (hasSign) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), stickMat);
      pole.position.set(0, 0.72, 0.14);
      const placard = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.62, 0.04),
        signMats[idx % signMats.length]
      );
      placard.position.set(0, 1.36, 0.14);
      rightArmPivot.add(pole, placard);
      protesterArms.push({ arm: rightArmPivot, phase: idx * 0.7 });
    } else {
      rightArmPivot.rotation.x = -0.4;
      protesterArms.push({ arm: rightArmPivot, phase: idx * 0.9 });
    }

    p.add(legs, torso, head, leftArm, rightArmPivot);
    p.position.set(sx, 0.12, sz);
    p.rotation.y = syaw;
    group.add(p);
  });

  // 5. Large Strike Banderole (Banderole de Grève) stretched between two poles
  const banderoleTex = makeCanvasSignTexture(
    '#b91c1c',
    '#fef08a',
    '#ffffff',
    ['GRÈVE & SIT-IN · PLACE DE LA RÉPUBLIQUE', 'J’AI DEUX PASSIONS · LA FANFARE, LA RÉVOLUTION'],
    maxAnisotropy,
    512,
    128
  );
  const banderoleMat = new THREE.MeshStandardMaterial({
    map: banderoleTex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const bandGroup = new THREE.Group();
  [-3.8, 3.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8), darkIronMat);
    post.position.set(px, 1.6, 0);
    bandGroup.add(post);
  });
  const bannerCloth = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.55, 12, 2), banderoleMat);
  bannerCloth.position.set(0, 2.3, 0);
  bandGroup.add(bannerCloth);
  bandGroup.position.set(-13.5, 0.08, -9.5);
  bandGroup.rotation.y = Math.PI * 0.25;
  group.add(bandGroup);

  // 6. Strike Braziers (Braseros) & Wooden Pallets
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: new THREE.Color(0xff5500),
    emissiveIntensity: 1.8,
    roughness: 0.5,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9b7444, roughness: 0.9 });
  const emberMeshes: THREE.Mesh[] = [];
  [
    [-14.5, -3.5],
    [-8.5, 12.2],
  ].forEach(([bx, bz]) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 1.05, 12), darkIronMat);
    barrel.position.set(bx, 0.62, bz);
    const coals = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.52, 8), emberMat);
    coals.position.set(bx, 1.24, bz);
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.1), woodMat);
    pallet.position.set(bx + 1.2, 0.18, bz + 0.3);
    group.add(barrel, coals, pallet);
    emberMeshes.push(coals);
  });

  // 7. Street Fanfare Band (Tuba + Saxophone + Snare Drum) on the East Side
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6c945,
    roughness: 0.18,
    metalness: 0.92,
    clearcoat: 0.4,
  });
  const drumWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.5 });
  const musiciansGroup = new THREE.Group();
  musiciansGroup.position.set(10.8, 0.16, -2.5);
  musiciansGroup.rotation.y = -Math.PI * 0.55;

  const musicianGroups: { root: THREE.Group; phase: number }[] = [];
  const fanfareOffsets: { x: number; z: number; instrument: 'tuba' | 'sax' | 'drum'; coat: number }[] = [
    { x: 0, z: -1.7, instrument: 'tuba', coat: 0 },
    { x: 0.8, z: 0, instrument: 'sax', coat: 2 },
    { x: -0.2, z: 1.6, instrument: 'drum', coat: 1 },
  ];
  fanfareOffsets.forEach((mSpec, idx) => {
    const m = new THREE.Group();
    const cMat = coatPalette[mSpec.coat];
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.82, 8), pantsMat);
    legL.position.set(-0.11, 0.41, 0);
    const legR = legL.clone();
    legR.position.x = 0.11;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.72, 10), cMat);
    body.position.y = 1.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
    head.position.y = 1.72;
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 12), darkIronMat);
    beret.position.set(-0.02, 1.88, 0);
    m.add(legL, legR, body, head, beret);

    if (mSpec.instrument === 'tuba') {
      const loopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, 1.15, 0.15),
        new THREE.Vector3(0.38, 1.4, 0.24),
        new THREE.Vector3(0.28, 1.85, 0.2),
        new THREE.Vector3(0.02, 2.05, 0.25),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 12, 0.06, 8, false), brassMat);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 12, 1, true), brassMat);
      bell.position.set(0.02, 2.24, 0.28);
      bell.rotation.x = Math.PI * 0.88;
      m.add(tube, bell);
    } else if (mSpec.instrument === 'sax') {
      const saxBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.56, 8), brassMat);
      saxBody.position.set(0, 1.32, 0.26);
      saxBody.rotation.x = 0.35;
      const saxBell = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 10, 1, true), brassMat);
      saxBell.position.set(0, 1.12, 0.42);
      saxBell.rotation.x = -Math.PI * 0.35;
      m.add(saxBody, saxBell);
    } else {
      const drumShell = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.28, 14), drumWhiteMat);
      drumShell.position.set(0, 1.05, 0.32);
      const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 16), brassMat);
      drumRim.rotation.x = Math.PI / 2;
      drumRim.position.set(0, 1.19, 0.32);
      m.add(drumShell, drumRim);
    }

    m.position.set(mSpec.x, 0, mSpec.z);
    musiciansGroup.add(m);
    musicianGroups.push({ root: m, phase: idx * 1.4 });
  });
  group.add(musiciansGroup);

  // 8. Animated Waving Flags (Tricolore, Red Strike, & Fanfare Flags)
  const flagTextures = {
    tricolore: makeFlagTexture('tricolore', maxAnisotropy),
    greve: makeFlagTexture('greve', maxAnisotropy),
    fanfare: makeFlagTexture('fanfare', maxAnisotropy),
  };
  const flagMaterials = {
    tricolore: new THREE.MeshStandardMaterial({
      map: flagTextures.tricolore,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
    greve: new THREE.MeshStandardMaterial({
      map: flagTextures.greve,
      roughness: 0.74,
      side: THREE.DoubleSide,
    }),
    fanfare: new THREE.MeshStandardMaterial({
      map: flagTextures.fanfare,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  };

  interface AnimatedFlag {
    geo: THREE.PlaneGeometry;
    baseZ: Float32Array;
    baseY: Float32Array;
    uFactors: Float32Array;
    phase: number;
    speed: number;
    amp: number;
  }
  const animatedFlags: AnimatedFlag[] = [];

  const flagSpecs: {
    x: number;
    z: number;
    poleH: number;
    w: number;
    h: number;
    kind: 'tricolore' | 'greve' | 'fanfare';
    yaw: number;
  }[] = [
    { x: -6.8, z: -6.8, poleH: 6.2, w: 2.3, h: 1.45, kind: 'tricolore', yaw: 0.3 },
    { x: 6.8, z: -6.8, poleH: 6.2, w: 2.3, h: 1.45, kind: 'greve', yaw: -0.2 },
    { x: -6.8, z: 6.8, poleH: 6.2, w: 2.3, h: 1.45, kind: 'greve', yaw: 0.5 },
    { x: 6.8, z: 6.8, poleH: 6.2, w: 2.3, h: 1.45, kind: 'tricolore', yaw: -0.4 },
    { x: -12.8, z: -3.2, poleH: 4.1, w: 1.7, h: 1.08, kind: 'greve', yaw: 0.25 },
    { x: -10.5, z: 4.5, poleH: 3.9, w: 1.65, h: 1.05, kind: 'fanfare', yaw: 0.45 },
    { x: -4.2, z: 10.6, poleH: 4.0, w: 1.65, h: 1.05, kind: 'greve', yaw: -0.15 },
    { x: 11.4, z: 2.4, poleH: 4.2, w: 1.75, h: 1.1, kind: 'fanfare', yaw: -0.3 },
    { x: 11.2, z: -6.2, poleH: 4.0, w: 1.7, h: 1.08, kind: 'tricolore', yaw: 0.1 },
    { x: -1.8, z: -12.6, poleH: 4.1, w: 1.7, h: 1.08, kind: 'greve', yaw: 0.35 },
  ];

  flagSpecs.forEach((fs, idx) => {
    const fHolder = new THREE.Group();
    fHolder.position.set(fs.x, 0.12, fs.z);
    fHolder.rotation.y = fs.yaw;

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, fs.poleH, 8),
      mats.steelFrame
    );
    pole.position.y = fs.poleH * 0.5;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.brushedGold);
    finial.position.y = fs.poleH + 0.06;

    const geo = new THREE.PlaneGeometry(fs.w, fs.h, 10, 4);
    // Pin left edge x = 0 so the flag streams out in +X
    geo.translate(fs.w * 0.5, 0, 0);
    const posAttr = geo.attributes.position;
    const vCount = posAttr.count;
    const baseZ = new Float32Array(vCount);
    const baseY = new Float32Array(vCount);
    const uFactors = new Float32Array(vCount);
    for (let vi = 0; vi < vCount; vi++) {
      const vx = posAttr.getX(vi);
      baseY[vi] = posAttr.getY(vi);
      baseZ[vi] = posAttr.getZ(vi);
      uFactors[vi] = Math.max(0, Math.min(1, vx / fs.w));
    }

    const flagMesh = new THREE.Mesh(geo, flagMaterials[fs.kind]);
    flagMesh.position.set(0.04, fs.poleH - fs.h * 0.5 - 0.12, 0);
    fHolder.add(pole, finial, flagMesh);
    group.add(fHolder);

    animatedFlags.push({
      geo,
      baseZ,
      baseY,
      uFactors,
      phase: idx * 0.85,
      speed: 5.4 + (idx % 3) * 0.7,
      amp: 0.24 + (idx % 2) * 0.06,
    });
  });

  addShadow(group, true, true);
  // Don't shadow-cast small moving cloth/embers unnecessarily for mobile performance
  emberMeshes.forEach((em) => {
    em.castShadow = false;
  });

  const animate = (elapsed: number) => {
    // 1. Flag cloth flutter in Parisian breeze
    for (let f = 0; f < animatedFlags.length; f++) {
      const fl = animatedFlags[f];
      const pos = fl.geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = fl.uFactors[i];
        const wave = Math.sin(u * 5.2 - elapsed * fl.speed + fl.phase);
        const ripple = Math.cos(u * 3.1 - elapsed * (fl.speed * 0.6) + fl.phase);
        pos.setZ(i, fl.baseZ[i] + wave * fl.amp * u);
        pos.setY(i, fl.baseY[i] + ripple * 0.06 * u);
      }
      pos.needsUpdate = true;
    }

    // 2. Sit-in demonstrators swaying signs
    for (let i = 0; i < protesterArms.length; i++) {
      const pa = protesterArms[i];
      pa.arm.rotation.z = Math.sin(elapsed * 2.4 + pa.phase) * 0.12;
      pa.arm.rotation.x = Math.cos(elapsed * 1.9 + pa.phase) * 0.08;
    }

    // 3. Fanfare musicians bouncing to the ~122 BPM brass groove
    for (let i = 0; i < musicianGroups.length; i++) {
      const mg = musicianGroups[i];
      mg.root.position.y = Math.abs(Math.sin(elapsed * 6.4 + mg.phase)) * 0.07;
      mg.root.rotation.z = Math.sin(elapsed * 3.2 + mg.phase) * 0.06;
    }

    // 4. Brasero ember flicker
    for (let i = 0; i < emberMeshes.length; i++) {
      const em = emberMeshes[i];
      const s = 0.92 + Math.sin(elapsed * 9.5 + i * 2.1) * 0.12;
      em.scale.set(1, s, 1);
    }
  };

  return { group, animate };
}

