import * as THREE from 'three';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadowPlane: THREE.Mesh;
  triggerPunch: () => void;
  animate: (dt: number, speedNorm: number, isAirborne: boolean) => void;
}

function createWoolFabricTexture(baseHex: string, weaveHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = weaveHex;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 128; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function buildPlayerCharacter(): PlayerRig {
  const root = new THREE.Group();
  root.name = 'paris-explorer';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const woolTex = createWoolFabricTexture('#233042', '#17202c');
  const scarfTex = createWoolFabricTexture('#b53838', '#8a2525');

  const coatMat = new THREE.MeshStandardMaterial({
    map: woolTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xeae5db,
    roughness: 0.72,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    map: scarfTex,
    roughness: 0.88,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6baa0,
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.06,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2c2018,
    roughness: 0.78,
  });
  const beretMat = new THREE.MeshStandardMaterial({
    color: 0x16181e,
    roughness: 0.86,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x1d2026,
    roughness: 0.86,
  });
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x2d1e15,
    roughness: 0.38,
    metalness: 0.08,
    clearcoat: 0.35,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.22,
    metalness: 0.88,
  });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x102235,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  // --- Articulated 2-Segment Legs with Knees & Derby Boots ---
  const buildLeg = (xOffset: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOffset, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 10), trouserMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.41, 0);
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 6, 10), trouserMat);
    shin.position.y = -0.2;
    shin.castShadow = true;
    kneePivot.add(shin);

    // Sculpted Leather Derby Shoe (heel, upper vamp, rounded toe box)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.43, 0.03);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.28), beretMat);
    sole.position.set(0, -0.025, 0.02);
    const vamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.14, 6, 10), leatherMat);
    vamp.rotation.x = Math.PI / 2;
    vamp.scale.set(1.0, 0.72, 1.0);
    vamp.position.set(0, 0.015, 0.03);
    vamp.castShadow = true;
    shoeGroup.add(sole, vamp);
    kneePivot.add(shoeGroup);

    return { hipPivot, kneePivot };
  };

  const leftLegRig = buildLeg(-0.13);
  const rightLegRig = buildLeg(0.13);
  const leftLeg = leftLegRig.hipPivot;
  const rightLeg = rightLegRig.hipPivot;
  bodyGroup.add(leftLeg, rightLeg);

  // --- Tailored Pelvis & Trench Coat Torso ---
  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.14, 6, 12), trouserMat);
  hips.rotation.z = Math.PI / 2;
  hips.scale.set(0.85, 1.0, 0.72);
  hips.position.y = 0.92;
  bodyGroup.add(hips);

  // Flared Coat Skirt (open front trench drape)
  const coatSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.31, 0.44, 16, 1, true, 0.35, Math.PI * 2 - 0.7),
    coatMat
  );
  coatSkirt.position.y = 0.88;
  coatSkirt.castShadow = true;
  bodyGroup.add(coatSkirt);

  // Upper tailored torso & chest
  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.22, 0.52, 14), coatMat);
  upperTorso.scale.set(1.06, 1.0, 0.74);
  upperTorso.position.y = 1.34;
  upperTorso.castShadow = true;
  bodyGroup.add(upperTorso);

  // Broad shoulder yoke
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.42, 6, 12), coatMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(1.0, 1.0, 0.82);
  shoulders.position.y = 1.54;
  shoulders.castShadow = true;
  bodyGroup.add(shoulders);

  // Inner cream shirt V-front + coat lapels
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.06), shirtMat);
  shirtFront.position.set(0, 1.48, 0.155);
  bodyGroup.add(shirtFront);

  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.045), coatMat);
    lapel.position.set(side * 0.095, 1.47, 0.165);
    lapel.rotation.z = side * -0.22;
    lapel.rotation.y = side * 0.24;
    bodyGroup.add(lapel);
  });

  // Double-breasted brass coat buttons
  for (let row = 0; row < 2; row++) {
    [-0.065, 0.065].forEach((bx) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), goldAccentMat);
      btn.position.set(bx, 1.28 - row * 0.14, 0.18);
      bodyGroup.add(btn);
    });
  }

  // Leather Trench Belt + Brass Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.236, 0.065, 16), leatherMat);
  belt.scale.set(1.06, 1.0, 0.76);
  belt.position.y = 1.13;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.03), goldAccentMat);
  buckle.position.set(0, 1.13, 0.185);
  bodyGroup.add(belt, buckle);

  // Multi-wrap Knit Scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.058, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.scale.set(1.05, 0.92, 1);
  scarf.position.y = 1.64;
  const scarfTail1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.036), scarfMat);
  scarfTail1.position.set(0.07, 1.46, 0.19);
  scarfTail1.rotation.set(-0.12, 0, -0.1);
  const scarfTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.032), scarfMat);
  scarfTail2.position.set(-0.04, 1.5, 0.185);
  scarfTail2.rotation.set(-0.1, 0, 0.08);
  bodyGroup.add(scarf, scarfTail1, scarfTail2);

  // --- Crossbody Leather Satchel & Leica Camera ---
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 6, 20), leatherMat);
  strap.scale.set(0.85, 1.35, 0.65);
  strap.rotation.set(0.15, 0.4, -0.58);
  strap.position.set(0.02, 1.32, 0);
  bodyGroup.add(strap);

  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.24), leatherMat);
  satchel.position.set(0.25, 1.02, -0.02);
  satchel.castShadow = true;
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), beretMat);
  camBody.position.set(0.24, 1.15, 0.13);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.065, 12), goldAccentMat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0.24, 1.15, 0.18);
  const camOptic = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.015, 12), lensGlassMat);
  camOptic.rotation.x = Math.PI / 2;
  camOptic.position.set(0.24, 1.15, 0.212);
  bodyGroup.add(satchel, camBody, camLens, camOptic);

  // --- Articulated 2-Segment Arms (Shoulder -> Elbow -> Hand) ---
  const buildArm = (xOffset: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOffset, 1.54, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.2, 6, 10), coatMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.28, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 10), coatMat);
    forearm.position.y = -0.14;
    forearm.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 10), beretMat);
    cuff.position.y = -0.25;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
    hand.scale.set(0.85, 1.15, 0.72);
    hand.position.y = -0.31;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.035, 4, 6), skinMat);
    thumb.position.set(xOffset > 0 ? -0.045 : 0.045, -0.3, 0.03);
    thumb.rotation.z = xOffset > 0 ? 0.5 : -0.5;
    elbowPivot.add(forearm, cuff, hand, thumb);

    return { shoulderPivot, elbowPivot };
  };

  const leftArmRig = buildArm(-0.31);
  const rightArmRig = buildArm(0.31);
  const leftArm = leftArmRig.shoulderPivot;
  const rightArm = rightArmRig.shoulderPivot;
  bodyGroup.add(leftArm, rightArm);

  // --- Sculpted Head, Neck, Facial Features & Wool Beret ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.12, 0.98);
  cranium.position.y = 0.2;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Jawline & chin definition
  const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.06, 6, 10), skinMat);
  jaw.scale.set(1.05, 0.75, 0.95);
  jaw.position.set(0, 0.125, 0.035);
  headGroup.add(jaw);

  // Ears
  [-0.15, 0.15].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), skinMat);
    ear.scale.set(0.45, 1.0, 0.75);
    ear.position.set(ex, 0.19, -0.01);
    headGroup.add(ear);
  });

  // Nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 6), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.185, 0.165);
  headGroup.add(nose);

  // Eyes & Brows
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.15 });
  [-0.052, 0.052].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
    sclera.scale.set(1.1, 0.75, 0.6);
    sclera.position.set(ex, 0.215, 0.145);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), pupilMat);
    pupil.position.set(ex, 0.215, 0.156);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.018), hairMat);
    brow.position.set(ex, 0.244, 0.148);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGroup.add(sclera, pupil, brow);
  });

  // Back & side hair beneath beret
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12, 0, Math.PI * 2, 0.5, 1.6), hairMat);
  hairBack.position.set(0, 0.21, -0.015);
  headGroup.add(hairBack);

  // Sculpted Parisian Beret (Lathe profile with classic top nub)
  const beretPoints = [
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.195, 0.03),
    new THREE.Vector2(0.235, 0.075),
    new THREE.Vector2(0.18, 0.125),
    new THREE.Vector2(0.05, 0.14),
    new THREE.Vector2(0.012, 0.142),
    new THREE.Vector2(0.012, 0.165),
    new THREE.Vector2(0.0, 0.165),
  ];
  const beretGeo = new THREE.LatheGeometry(beretPoints, 20);
  const beret = new THREE.Mesh(beretGeo, beretMat);
  beret.position.set(-0.025, 0.295, -0.015);
  beret.rotation.set(-0.08, 0, 0.18);
  beret.castShadow = true;
  headGroup.add(beret);

  // --- Contact Shadow Disc ---
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10, 10, 14, 0.55)');
  grad.addColorStop(1, 'rgba(10, 10, 14, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  let walkPhase = 0;
  let idleTime = 0;
  let punchTimer = 0;

  const triggerPunch = () => {
    punchTimer = 0.28;
  };

  const animate = (dt: number, speedNorm: number, isAirborne: boolean) => {
    idleTime += dt;
    if (punchTimer > 0) {
      punchTimer = Math.max(0, punchTimer - dt);
    }

    if (isAirborne) {
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0.48, 10, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, -0.35, 10, dt);
      leftLegRig.kneePivot.rotation.x = THREE.MathUtils.damp(leftLegRig.kneePivot.rotation.x, 0.55, 10, dt);
      rightLegRig.kneePivot.rotation.x = THREE.MathUtils.damp(rightLegRig.kneePivot.rotation.x, 0.35, 10, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -0.55, 10, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, 0.5, 10, dt);
      leftArmRig.elbowPivot.rotation.x = THREE.MathUtils.damp(leftArmRig.elbowPivot.rotation.x, -0.5, 10, dt);
      rightArmRig.elbowPivot.rotation.x = THREE.MathUtils.damp(rightArmRig.elbowPivot.rotation.x, -0.5, 10, dt);
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, 0.05, 12, dt);
    } else if (speedNorm > 0.04) {
      walkPhase += dt * (7.5 + speedNorm * 6.5);
      const swing = Math.sin(walkPhase) * Math.min(0.76, 0.36 + speedNorm * 0.42);
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftLegRig.kneePivot.rotation.x = Math.max(0.08, -Math.sin(walkPhase) * 0.65);
      rightLegRig.kneePivot.rotation.x = Math.max(0.08, Math.sin(walkPhase) * 0.65);

      leftArm.rotation.x = -swing * 0.72;
      rightArm.rotation.x = swing * 0.72;
      leftArmRig.elbowPivot.rotation.x = -0.28 - Math.max(0, Math.sin(walkPhase)) * 0.35;
      rightArmRig.elbowPivot.rotation.x = -0.28 - Math.max(0, -Math.sin(walkPhase)) * 0.35;
      bodyGroup.position.y = Math.abs(Math.sin(walkPhase)) * 0.055 * speedNorm;
    } else {
      const breathe = Math.sin(idleTime * 2.1) * 0.008;
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, 0, 12, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0, 12, dt);
      leftLegRig.kneePivot.rotation.x = THREE.MathUtils.damp(leftLegRig.kneePivot.rotation.x, 0.04, 12, dt);
      rightLegRig.kneePivot.rotation.x = THREE.MathUtils.damp(rightLegRig.kneePivot.rotation.x, 0.04, 12, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, 0.04, 12, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, 0.04, 12, dt);
      leftArmRig.elbowPivot.rotation.x = THREE.MathUtils.damp(leftArmRig.elbowPivot.rotation.x, -0.18, 12, dt);
      rightArmRig.elbowPivot.rotation.x = THREE.MathUtils.damp(rightArmRig.elbowPivot.rotation.x, -0.18, 12, dt);
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, breathe, 10, dt);
    }

    if (punchTimer > 0) {
      const pProgress = 1 - punchTimer / 0.28;
      const thrust = Math.sin(pProgress * Math.PI);
      rightArm.rotation.x = -1.55 * thrust;
      rightArmRig.elbowPivot.rotation.x = -0.22 * (1 - thrust);
      bodyGroup.rotation.y = 0.48 * thrust;
    } else {
      bodyGroup.rotation.y = THREE.MathUtils.damp(bodyGroup.rotation.y, 0, 14, dt);
    }
  };

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shadowPlane,
    triggerPunch,
    animate,
  };
}
