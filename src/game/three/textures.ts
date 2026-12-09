import * as THREE from 'three';

export interface ParisTextures {
  cobbleMap: THREE.CanvasTexture;
  cobbleBumpMap: THREE.CanvasTexture;
  cobbleRoughnessMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  haussmannMap: THREE.CanvasTexture;
  haussmannEmissiveMap: THREE.CanvasTexture;
  haussmannBumpMap: THREE.CanvasTexture;
  haussmannRoughnessMap: THREE.CanvasTexture;
  zincRoofMap: THREE.CanvasTexture;
  zincBumpMap: THREE.CanvasTexture;
  eiffelLatticeMap: THREE.CanvasTexture;
  roseWindowMap: THREE.CanvasTexture;
  lawnMap: THREE.CanvasTexture;
  lawnBumpMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBumpMap: THREE.CanvasTexture;
  guideArrowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createParisTextures(maxAnisotropy: number): ParisTextures {
  const created: THREE.Texture[] = [];

  const registerAlbedo = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  const registerLinear = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // Deterministic pseudo-random helper for micro-grain
  const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  // 1. Parisian Cobblestones (Pavés) — Albedo + Bump + Roughness
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = 256;
  cobbleCanvas.height = 256;
  const cCtx = cobbleCanvas.getContext('2d')!;

  const cobbleBumpCanvas = document.createElement('canvas');
  cobbleBumpCanvas.width = 256;
  cobbleBumpCanvas.height = 256;
  const cbCtx = cobbleBumpCanvas.getContext('2d')!;

  const cobbleRoughCanvas = document.createElement('canvas');
  cobbleRoughCanvas.width = 256;
  cobbleRoughCanvas.height = 256;
  const crCtx = cobbleRoughCanvas.getContext('2d')!;

  // Dark mortar bed (deep, rough)
  cCtx.fillStyle = '#3d3a35';
  cCtx.fillRect(0, 0, 256, 256);
  cbCtx.fillStyle = '#242424';
  cbCtx.fillRect(0, 0, 256, 256);
  crCtx.fillStyle = '#f0f0f0';
  crCtx.fillRect(0, 0, 256, 256);

  const rows = 12;
  const cols = 8;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const h = hash(r * 17 + c, c * 31 + r);
      const shade = 104 + Math.floor(h * 34);
      const warm = Math.floor(hash(c, r) * 10);
      cCtx.fillStyle = `rgb(${shade + warm}, ${shade + 1}, ${shade - 5})`;
      const x = c * cellW + offset + 1.8;
      const y = r * cellH + 1.8;
      const w = cellW - 3.6;
      const hh = cellH - 3.6;
      cCtx.fillRect(x, y, w, hh);
      // Worn stone crown highlight
      cCtx.fillStyle = 'rgba(255,250,240,0.1)';
      cCtx.fillRect(x + 1, y + 1, w - 2, 2.2);

      // Height bump: raised pillowed stone top
      const bumpVal = 175 + Math.floor(h * 55);
      cbCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      cbCtx.fillRect(x, y, w, hh);
      cbCtx.fillStyle = 'rgb(238,238,238)';
      cbCtx.fillRect(x + 2, y + 2, w - 4, hh - 4);

      // Roughness: worn smooth granite crowns (~0.52-0.66) vs rough mortar (~0.94)
      const rVal = 132 + Math.floor(h * 38);
      crCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      crCtx.fillRect(x + 1, y + 1, w - 2, hh - 2);
    }
  }
  const cobbleMap = registerAlbedo(cobbleCanvas, 45, 45);
  const cobbleBumpMap = registerLinear(cobbleBumpCanvas, 45, 45);
  const cobbleRoughnessMap = registerLinear(cobbleRoughCanvas, 45, 45);

  // 2. Parisian Bitumen Asphalt — Albedo + Roughness (fine mineral aggregate)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  const aCtx = asphaltCanvas.getContext('2d')!;
  const asphaltImg = aCtx.createImageData(256, 256);

  const asphaltRoughCanvas = document.createElement('canvas');
  asphaltRoughCanvas.width = 256;
  asphaltRoughCanvas.height = 256;
  const arCtx = asphaltRoughCanvas.getContext('2d')!;
  const asphaltRoughImg = arCtx.createImageData(256, 256);

  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const n1 = hash(x, y);
      const n2 = hash(Math.floor(x / 3), Math.floor(y / 3));
      const wearBand = Math.sin((x / 256) * Math.PI * 4) * 5;
      const base = 54 + n1 * 18 + n2 * 10 - wearBand;
      const idx = (y * 256 + x) * 4;
      asphaltImg.data[idx] = Math.min(255, Math.max(0, base));
      asphaltImg.data[idx + 1] = Math.min(255, Math.max(0, base + 1));
      asphaltImg.data[idx + 2] = Math.min(255, Math.max(0, base + 4));
      asphaltImg.data[idx + 3] = 255;

      const roughVal = Math.min(255, Math.max(145, 196 + n1 * 38 - wearBand * 2));
      asphaltRoughImg.data[idx] = roughVal;
      asphaltRoughImg.data[idx + 1] = roughVal;
      asphaltRoughImg.data[idx + 2] = roughVal;
      asphaltRoughImg.data[idx + 3] = 255;
    }
  }
  aCtx.putImageData(asphaltImg, 0, 0);
  arCtx.putImageData(asphaltRoughImg, 0, 0);
  const asphaltMap = registerAlbedo(asphaltCanvas, 16, 16);
  const asphaltRoughnessMap = registerLinear(asphaltRoughCanvas, 16, 16);

  // 3. Haussmann Facade (Lutetian Stone, Shopfront, Balcon filant, Bump & Glossy Window Roughness)
  const hausCanvas = document.createElement('canvas');
  hausCanvas.width = 512;
  hausCanvas.height = 512;
  const hCtx = hausCanvas.getContext('2d')!;

  const hausEmissiveCanvas = document.createElement('canvas');
  hausEmissiveCanvas.width = 512;
  hausEmissiveCanvas.height = 512;
  const heCtx = hausEmissiveCanvas.getContext('2d')!;
  heCtx.fillStyle = '#000000';
  heCtx.fillRect(0, 0, 512, 512);

  const hausBumpCanvas = document.createElement('canvas');
  hausBumpCanvas.width = 512;
  hausBumpCanvas.height = 512;
  const hbCtx = hausBumpCanvas.getContext('2d')!;
  hbCtx.fillStyle = '#a8a8a8';
  hbCtx.fillRect(0, 0, 512, 512);

  const hausRoughCanvas = document.createElement('canvas');
  hausRoughCanvas.width = 512;
  hausRoughCanvas.height = 512;
  const hrCtx = hausRoughCanvas.getContext('2d')!;
  hrCtx.fillStyle = '#dcdcdc'; // Matte limestone ~0.86
  hrCtx.fillRect(0, 0, 512, 512);

  // Lutetian warm cream limestone base + subtle weathering streaks
  hCtx.fillStyle = '#e4dac5';
  hCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const gx = (i * 8) % 512;
    const tone = hash(i, 9) > 0.5 ? 'rgba(130, 114, 88, 0.04)' : 'rgba(255, 250, 240, 0.04)';
    hCtx.fillStyle = tone;
    hCtx.fillRect(gx, 0, 8, 512);
  }

  // Top frieze & sculpted 5th-floor continuous cornice
  hCtx.fillStyle = '#efe7d8';
  hCtx.fillRect(0, 0, 512, 22);
  hCtx.fillStyle = '#c4b69e';
  hCtx.fillRect(0, 22, 512, 5);
  hbCtx.fillStyle = '#e8e8e8';
  hbCtx.fillRect(0, 0, 512, 22);
  hbCtx.fillStyle = '#707070';
  hbCtx.fillRect(0, 22, 512, 5);

  // Ground floor rusticated stone piers
  hCtx.fillStyle = '#cfc3ad';
  hCtx.fillRect(0, 386, 512, 126);
  // Subtle horizontal ashlar stone lines across upper floors
  hCtx.fillStyle = 'rgba(88, 75, 58, 0.16)';
  hbCtx.fillStyle = '#848484';
  for (let y = 26; y < 386; y += 22) {
    hCtx.fillRect(0, y, 512, 1.5);
    hbCtx.fillRect(0, y, 512, 1.5);
  }
  // Bossage lines on ground floor piers
  hCtx.fillStyle = 'rgba(72, 62, 48, 0.22)';
  hbCtx.fillStyle = '#686868';
  for (let y = 392; y < 512; y += 16) {
    hCtx.fillRect(0, y, 512, 2);
    hbCtx.fillRect(0, y, 512, 2);
  }

  // Ground-floor Parisian shop vitrines (left & right) + central carriage portal (porte cochère)
  const drawShopBay = (bx: number, bw: number, isDoor: boolean) => {
    hCtx.fillStyle = isDoor ? '#2b323b' : '#233b34';
    hCtx.fillRect(bx, 404, bw, 108);
    hCtx.fillStyle = isDoor ? '#463222' : '#16212a';
    hCtx.fillRect(bx + 8, 418, bw - 16, 94);
    hbCtx.fillStyle = '#383838'; // Deeply recessed doorway/vitrine
    hbCtx.fillRect(bx + 8, 418, bw - 16, 94);

    if (!isDoor) {
      // Brass fascia sign strip & warm shop interior glow + reflective vitrine glass
      hCtx.fillStyle = '#d4aa57';
      hCtx.fillRect(bx + 4, 408, bw - 8, 6);
      hrCtx.fillStyle = '#222222'; // Glossy storefront glass
      hrCtx.fillRect(bx + 10, 422, bw - 20, 86);
      const sGrad = heCtx.createLinearGradient(bx, 420, bx, 510);
      sGrad.addColorStop(0, '#ffd480');
      sGrad.addColorStop(1, '#c77a2b');
      heCtx.fillStyle = sGrad;
      heCtx.fillRect(bx + 10, 422, bw - 20, 86);
      heCtx.fillStyle = '#1d2226';
      heCtx.fillRect(bx + bw / 2 - 2, 422, 4, 86);
    } else {
      hCtx.fillStyle = '#5c3c24';
      hCtx.fillRect(bx + 12, 424, bw - 24, 88);
      hCtx.fillStyle = '#2d1d11';
      hCtx.fillRect(bx + bw / 2 - 2, 424, 4, 88);
      hrCtx.fillStyle = '#a0a0a0'; // Satin oak door
      hrCtx.fillRect(bx + 12, 424, bw - 24, 88);
    }
  };
  drawShopBay(20, 152, false);
  drawShopBay(204, 104, true);
  drawShopBay(340, 152, false);

  // Horizontal string courses (bandeaux en pierre de taille)
  hCtx.fillStyle = '#efe7d8';
  hCtx.fillRect(0, 114, 512, 8);
  hCtx.fillRect(0, 294, 512, 8);
  hCtx.fillRect(0, 382, 512, 10);
  hbCtx.fillStyle = '#f2f2f2';
  hbCtx.fillRect(0, 114, 512, 8);
  hbCtx.fillRect(0, 294, 512, 8);
  hbCtx.fillRect(0, 382, 512, 10);
  hCtx.fillStyle = 'rgba(55, 46, 36, 0.24)';
  hCtx.fillRect(0, 122, 512, 3);
  hCtx.fillRect(0, 302, 512, 3);
  hCtx.fillRect(0, 392, 512, 4);

  // 4 upper floors of tall Parisian casement windows (4 columns)
  const winCols = 4;
  const winRows = 4;
  for (let r = 0; r < winRows; r++) {
    const wy = 32 + r * 88;
    const wh = r === 2 ? 64 : 58;
    for (let c = 0; c < winCols; c++) {
      const wx = 30 + c * 124;
      const ww = 64;
      // Sculpted limestone pediment lintel & jambs
      hCtx.fillStyle = '#cfc3ae';
      hCtx.fillRect(wx - 6, wy - 7, ww + 12, wh + 10);
      hCtx.fillStyle = '#efe7d8';
      hCtx.fillRect(wx - 8, wy - 9, ww + 16, 5);
      hbCtx.fillStyle = '#dadada';
      hbCtx.fillRect(wx - 6, wy - 7, ww + 12, wh + 10);
      hbCtx.fillStyle = '#f4f4f4';
      hbCtx.fillRect(wx - 8, wy - 9, ww + 16, 5);

      // Dark reflective glass pane with subtle sky gradient
      const glassGrad = hCtx.createLinearGradient(wx, wy, wx, wy + wh);
      glassGrad.addColorStop(0, '#2a3d52');
      glassGrad.addColorStop(0.5, '#192532');
      glassGrad.addColorStop(1, '#121922');
      hCtx.fillStyle = glassGrad;
      hCtx.fillRect(wx, wy, ww, wh);
      hbCtx.fillStyle = '#303030'; // Recessed window glass
      hbCtx.fillRect(wx, wy, ww, wh);
      hrCtx.fillStyle = '#1e1e1e'; // Smooth glossy window glass (~0.12 roughness)
      hrCtx.fillRect(wx, wy, ww, wh);

      // French casement mullions
      hCtx.fillStyle = '#ded5c5';
      hCtx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      hCtx.fillRect(wx, wy + wh * 0.42, ww, 2.5);
      hbCtx.fillStyle = '#909090';
      hbCtx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      hbCtx.fillRect(wx, wy + wh * 0.42, ww, 2.5);
      hrCtx.fillStyle = '#c8c8c8';
      hrCtx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      hrCtx.fillRect(wx, wy + wh * 0.42, ww, 2.5);

      // Wrought-iron guardrails
      hCtx.fillStyle = '#1b1f24';
      const railY = wy + wh - 17;
      hCtx.fillRect(wx - 4, railY, ww + 8, 2.5);
      for (let b = wx - 2; b <= wx + ww + 2; b += 6) {
        hCtx.fillRect(b, railY, 1.8, 17);
      }

      // Warm lit Parisian apartment windows at night
      const lit = (r * 7 + c * 11) % 3 !== 0;
      if (lit) {
        const grad = heCtx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, '#ffd485');
        grad.addColorStop(1, '#d88332');
        heCtx.fillStyle = grad;
        heCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
        heCtx.fillStyle = '#17130f';
        heCtx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
        heCtx.fillRect(wx, wy + wh * 0.42, ww, 2.5);
      }
    }
  }

  // Continuous wrought-iron balcony railings along 5th (r=0) and 2nd (r=2) floors
  [96, 276].forEach((by) => {
    hCtx.fillStyle = '#191d22';
    hCtx.fillRect(0, by, 512, 3);
    hCtx.fillRect(0, by + 16, 512, 2.5);
    for (let x = 4; x < 512; x += 8) {
      hCtx.fillRect(x, by, 2, 18);
    }
    hCtx.fillStyle = '#cbbda6';
    for (let x = 22; x < 512; x += 62) {
      hCtx.fillRect(x, by + 24, 10, 7);
    }
  });

  const haussmannMap = registerAlbedo(hausCanvas, 1, 1);
  const haussmannEmissiveMap = registerAlbedo(hausEmissiveCanvas, 1, 1);
  const haussmannBumpMap = registerLinear(hausBumpCanvas, 1, 1);
  const haussmannRoughnessMap = registerLinear(hausRoughCanvas, 1, 1);

  // 4. Parisian Standing-Seam Zinc Roof (Toits en zinc) — Albedo + Bump
  const zincCanvas = document.createElement('canvas');
  zincCanvas.width = 256;
  zincCanvas.height = 256;
  const zCtx = zincCanvas.getContext('2d')!;
  const zincBumpCanvas = document.createElement('canvas');
  zincBumpCanvas.width = 256;
  zincBumpCanvas.height = 256;
  const zbCtx = zincBumpCanvas.getContext('2d')!;

  zCtx.fillStyle = '#5c6670';
  zCtx.fillRect(0, 0, 256, 256);
  zbCtx.fillStyle = '#808080';
  zbCtx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    const shade = 88 + Math.floor(hash(x, 3) * 18);
    zCtx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 16})`;
    zCtx.fillRect(x + 2, 0, 12, 256);
    // Standing seam rib
    zCtx.fillStyle = '#3d454d';
    zCtx.fillRect(x, 0, 2, 256);
    zCtx.fillStyle = '#7e8994';
    zCtx.fillRect(x + 2, 0, 1.5, 256);

    zbCtx.fillStyle = '#f0f0f0';
    zbCtx.fillRect(x, 0, 2.5, 256);
  }
  const zincRoofMap = registerAlbedo(zincCanvas, 2, 1);
  const zincBumpMap = registerLinear(zincBumpCanvas, 2, 1);

  // 5. Eiffel Iron Lattice Texture (with transparency)
  const eiffelCanvas = document.createElement('canvas');
  eiffelCanvas.width = 256;
  eiffelCanvas.height = 256;
  const eCtx = eiffelCanvas.getContext('2d')!;
  eCtx.clearRect(0, 0, 256, 256);
  eCtx.strokeStyle = '#6c5647';
  eCtx.lineWidth = 14;
  eCtx.strokeRect(4, 4, 248, 248);
  eCtx.lineWidth = 9;
  for (let i = 0; i < 4; i++) {
    const y0 = i * 64;
    const y1 = (i + 1) * 64;
    eCtx.beginPath();
    eCtx.moveTo(8, y0);
    eCtx.lineTo(248, y1);
    eCtx.moveTo(248, y0);
    eCtx.lineTo(8, y1);
    eCtx.stroke();
    eCtx.lineWidth = 6;
    eCtx.beginPath();
    eCtx.moveTo(8, y0);
    eCtx.lineTo(248, y0);
    eCtx.stroke();
    eCtx.lineWidth = 9;
  }
  const eiffelLatticeMap = registerAlbedo(eiffelCanvas, 1, 3);

  // 6. Notre-Dame Rose Window Stained Glass
  const roseCanvas = document.createElement('canvas');
  roseCanvas.width = 256;
  roseCanvas.height = 256;
  const rCtx = roseCanvas.getContext('2d')!;
  rCtx.fillStyle = '#16141a';
  rCtx.fillRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;
  const palette = ['#2158b8', '#c83246', '#e0a938', '#2c8c7c', '#6e3ba6'];
  for (let ring = 3; ring >= 1; ring--) {
    const rad = ring * 36;
    const petals = ring * 8;
    for (let i = 0; i < petals; i++) {
      const a0 = (i / petals) * Math.PI * 2;
      const a1 = ((i + 0.82) / petals) * Math.PI * 2;
      rCtx.beginPath();
      rCtx.moveTo(cx, cy);
      rCtx.arc(cx, cy, rad, a0, a1);
      rCtx.closePath();
      rCtx.fillStyle = palette[(i + ring) % palette.length];
      rCtx.fill();
      rCtx.strokeStyle = '#121015';
      rCtx.lineWidth = 3;
      rCtx.stroke();
    }
  }
  rCtx.beginPath();
  rCtx.arc(cx, cy, 16, 0, Math.PI * 2);
  rCtx.fillStyle = '#f3c65f';
  rCtx.fill();
  const roseWindowMap = registerAlbedo(roseCanvas, 1, 1);

  // 7. Champ-de-Mars / Tuileries Lawn Texture — Albedo + Botanical Bump
  const lawnCanvas = document.createElement('canvas');
  lawnCanvas.width = 256;
  lawnCanvas.height = 256;
  const lCtx = lawnCanvas.getContext('2d')!;
  const lawnBumpCanvas = document.createElement('canvas');
  lawnBumpCanvas.width = 256;
  lawnBumpCanvas.height = 256;
  const lbCtx = lawnBumpCanvas.getContext('2d')!;

  lCtx.fillStyle = '#486e3b';
  lCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    lCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
    lCtx.fillRect(i * 32, 0, 32, 256);
  }
  // Grass micro-blades & clover variation
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const g = hash(x, y);
      if (g > 0.72) {
        lCtx.fillStyle = g > 0.88 ? 'rgba(132, 168, 92, 0.22)' : 'rgba(35, 58, 28, 0.2)';
        lCtx.fillRect(x, y, 2, 2);
      }
      const bVal = 95 + Math.floor(g * 120);
      lbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      lbCtx.fillRect(x, y, 2, 2);
    }
  }
  const lawnMap = registerAlbedo(lawnCanvas, 6, 12);
  const lawnBumpMap = registerLinear(lawnBumpCanvas, 6, 12);

  // 8. Monumental Stone Ashlar Texture — Albedo + Bump
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const sCtx = stoneCanvas.getContext('2d')!;
  const stoneBumpCanvas = document.createElement('canvas');
  stoneBumpCanvas.width = 256;
  stoneBumpCanvas.height = 256;
  const sbCtx = stoneBumpCanvas.getContext('2d')!;

  sCtx.fillStyle = '#dfd4be';
  sCtx.fillRect(0, 0, 256, 256);
  sbCtx.fillStyle = '#c8c8c8';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const y = r * 32;
    const offset = (r % 2) * 32;
    for (let c = 0; c < 4; c++) {
      const x = (c * 64 + offset) % 256;
      const tone = 212 + Math.floor(hash(r * 7 + c, c) * 16);
      sCtx.fillStyle = `rgb(${tone}, ${tone - 10}, ${tone - 26})`;
      sCtx.fillRect(x + 2, y + 2, 60, 28);
      const bShade = 195 + Math.floor(hash(c, r) * 35);
      sbCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      sbCtx.fillRect(x + 2, y + 2, 60, 28);
    }
    sCtx.fillStyle = 'rgba(72, 60, 44, 0.2)';
    sCtx.fillRect(0, y, 256, 2);
    sbCtx.fillStyle = '#484848';
    sbCtx.fillRect(0, y, 256, 2);
  }
  const stoneMap = registerAlbedo(stoneCanvas, 2, 2);
  const stoneBumpMap = registerLinear(stoneBumpCanvas, 2, 2);

  // 9. Seine Water Normal Map (Linear NoColorSpace, multi-octave crisp waves)
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 256;
  waterCanvas.height = 256;
  const wCtx = waterCanvas.getContext('2d')!;
  const imgData = wCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.34 +
        Math.cos(u * 7 - v * 5) * 0.22 +
        Math.sin(u * 13 + v * 9) * 0.12;
      const dy =
        Math.sin(v * 6 + u * 3) * 0.34 +
        Math.sin(v * 9 + u * 2) * 0.22 +
        Math.cos(v * 14 - u * 8) * 0.12;
      const idx = (y * 256 + x) * 4;
      imgData.data[idx] = Math.floor((dx * 0.5 + 0.5) * 255);
      imgData.data[idx + 1] = Math.floor((dy * 0.5 + 0.5) * 255);
      imgData.data[idx + 2] = 236;
      imgData.data[idx + 3] = 255;
    }
  }
  wCtx.putImageData(imgData, 0, 0);
  const waterNormalMap = registerLinear(waterCanvas, 22, 6);

  // 10. Mission Ground Guidance Chevrons (Glowing Cyan & Gold)
  const guideCanvas = document.createElement('canvas');
  guideCanvas.width = 128;
  guideCanvas.height = 128;
  const gCtx = guideCanvas.getContext('2d')!;
  gCtx.clearRect(0, 0, 128, 128);

  const laneGrad = gCtx.createLinearGradient(0, 0, 128, 0);
  laneGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  laneGrad.addColorStop(0.18, 'rgba(56, 189, 248, 0.25)');
  laneGrad.addColorStop(0.5, 'rgba(231, 184, 90, 0.22)');
  laneGrad.addColorStop(0.82, 'rgba(56, 189, 248, 0.25)');
  laneGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  gCtx.fillStyle = laneGrad;
  gCtx.fillRect(0, 0, 128, 128);

  gCtx.strokeStyle = '#38bdf8';
  gCtx.lineWidth = 14;
  gCtx.lineCap = 'round';
  gCtx.lineJoin = 'round';
  gCtx.beginPath();
  gCtx.moveTo(26, 92);
  gCtx.lineTo(64, 34);
  gCtx.lineTo(102, 92);
  gCtx.stroke();

  gCtx.strokeStyle = '#fef08a';
  gCtx.lineWidth = 6;
  gCtx.beginPath();
  gCtx.moveTo(30, 92);
  gCtx.lineTo(64, 38);
  gCtx.lineTo(98, 92);
  gCtx.stroke();

  const guideArrowMap = registerAlbedo(guideCanvas, 1, 4);

  return {
    cobbleMap,
    cobbleBumpMap,
    cobbleRoughnessMap,
    asphaltMap,
    asphaltRoughnessMap,
    haussmannMap,
    haussmannEmissiveMap,
    haussmannBumpMap,
    haussmannRoughnessMap,
    zincRoofMap,
    zincBumpMap,
    eiffelLatticeMap,
    roseWindowMap,
    lawnMap,
    lawnBumpMap,
    waterNormalMap,
    stoneMap,
    stoneBumpMap,
    guideArrowMap,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
