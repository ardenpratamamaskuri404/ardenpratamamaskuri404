import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function resolvePkg(name, fallback) {
  try {
    return require(name);
  } catch {
    if (fallback && fs.existsSync(fallback)) return require(fallback);
    throw new Error(`Missing package: ${name}`);
  }
}

const SCRATCH_NM = 'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\f2caa20c-bfc0-4be2-8cbe-d8bdf84b5e04\\scratch\\banner-gen\\node_modules';
const puppeteer = resolvePkg('puppeteer-core', path.join(SCRATCH_NM, 'puppeteer-core'));

let ffmpegBin = 'ffmpeg';
try {
  ffmpegBin = resolvePkg('ffmpeg-static', path.join(SCRATCH_NM, 'ffmpeg-static'));
} catch {
  // fallback to system ffmpeg
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome/Chromium binary not found');
}

// 1. Load & extend the original 3D Octocat SVG (restored intact + widened side bay for laptop!)
function prepareExtendedSvg() {
  const srcPath = fs.existsSync(path.resolve('assets/components/contrib-3d-octocat.svg'))
    ? path.resolve('assets/components/contrib-3d-octocat.svg')
    : path.resolve('profile-3d-contrib/profile-night-green.svg');

  let svg = fs.readFileSync(srcPath, 'utf8');

  // Parse all real 370 tiles from profile-night-green.svg (live uncropped coordinates & bar heights)
  const raw3d = fs.readFileSync(path.resolve('profile-3d-contrib/profile-night-green.svg'), 'utf8');
  const tileRe =
    /<g transform="translate\(([\d.]+) ([\d.]+)\)">(?:<animateTransform[^>]*values="([^;]+);([^"]+)"[^>]*><\/animateTransform>)?<rect[^>]*class="cont-top-(\d)"[^>]*><\/rect><rect[^>]*height="([\d.]+)"/g;

  const tiles = [];
  let m;
  while ((m = tileRe.exec(raw3d)) !== null) {
    const x = +m[1];
    const y = +m[2];
    const yBase = m[3] ? +m[3].split(' ')[1] : y;
    const lvl = +m[5];
    const h = +m[6];
    const w = Math.round(((x - 140) / 20 + (yBase - 154.18) / 11.547) / 2);
    const d = Math.round(((yBase - 154.18) / 11.547 - (x - 140) / 20) / 2);
    const dh = Math.max(0, (h - 2.6) * 1.15); // exact screen pixel elevation of top face
    tiles.push({ w, d, x, yBase, yTop: y, lvl, h, dh });
  }

  // Widen the middle contribution walkway to the side (w=20..26, d=7..10 -> 7x4 bay for desk/laptop!)
  // Rendered in exact isometric painter order (sorted by w + d, then w) right before radar/donut
  const bayTiles = [];
  for (let w = 20; w <= 26; w++) {
    for (let d = 7; d <= 10; d++) {
      const tx = (140 + (w - d) * 20).toFixed(2).replace(/\.00$/, '');
      const ty = (154.18 + (w + d) * 11.547).toFixed(2);
      bayTiles.push(
        `<g transform="translate(${tx} ${ty})"><rect stroke="none" x="0" y="0" width="18" height="18" transform="skewY(-30) skewX(40.89) scale(1 1.15)" class="cont-top-0"></rect><rect stroke="none" x="0" y="0" width="18" height="2.6" transform="skewY(30) scale(1 1.15)" class="cont-left-0"></rect><rect stroke="none" x="0" y="0" width="18" height="2.6" transform="translate(18 10.39) skewY(-30) scale(1 1.15)" class="cont-right-0"></rect></g>`
      );
    }
  }

  // Insert widened side-bay tiles inside the main isometric grid right before </g></g><g transform="translate(980
  svg = svg.replace(
    '</g></g><g transform="translate(980',
    `</g>${bayTiles.join('')}</g><g transform="translate(980`
  );

  // Lock contribution towers at their real peak live heights so jumping feet never hover over shrinking bars,
  // AND strip heavy full-scene bar redraws so the animated GIF compresses to ~1.5-2.2 MB smoothly!
  svg = svg.replace(/<animateTransform attributeName="transform" type="translate" values="[^"]+" keyTimes="[^"]+" dur="5\.5s"[^>]*><\/animateTransform>/g, '');
  svg = svg.replace(/<animate attributeName="height" values="[^"]+" keyTimes="[^"]+" dur="5\.5s"[^>]*><\/animate>/g, '');

  // Pick 3 real live active green blocks in the middle stretch (w=23..33, d>=1) to jump on!
  const midActive = tiles.filter((t) => t.w >= 23 && t.w <= 33 && t.d >= 1 && t.lvl > 0);
  // Pick spaced jump targets (or fallback flat center tiles if zero commits in that slice)
  const pickTarget = (wMin, wMax, fallbackW, fallbackD) => {
    const cands = midActive.filter((t) => t.w >= wMin && t.w <= wMax);
    if (cands.length > 0) {
      cands.sort((a, b) => b.dh - a.dh);
      return cands[0];
    }
    return { w: fallbackW, d: fallbackD, dh: 0 };
  };

  const hop1 = pickTarget(23, 27, 25, 2);
  const hop2 = pickTarget(28, 30, 29, 3);
  const hop3 = pickTarget(31, 33, 32, 3);

  return { svg, tiles, hopTargets: [hop1, hop2, hop3] };
}

const { svg: extendedSvg, tiles, hopTargets } = prepareExtendedSvg();
console.log('Prepared original 3D Octocat + widened side bay. Jump targets on real green bars:', hopTargets.map(t => ({ w: t.w, d: t.d, lvl: t.lvl, dh: +t.dh.toFixed(1) })));

// Cache Three.js locally during render, clean after
let threeCode = '';
const threeCache = path.resolve('.github/scripts/.three.min.js');
if (fs.existsSync(threeCache)) {
  threeCode = fs.readFileSync(threeCache, 'utf8');
} else {
  const r = await fetch('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
  if (!r.ok) throw new Error(`Three.js fetch failed: ${r.status}`);
  threeCode = await r.text();
  fs.writeFileSync(threeCache, threeCode, 'utf8');
}

// Output dimensions matching clean full-width crisp GitHub bento card (< 2 MB!)
const SVG_W = 1280;
const SVG_H = 850;
const OUT_W = 880;
const OUT_H = 584; // exact 1280:850 aspect ratio!
const DURATION = 8.0; // seconds seamless loop
const FPS = 15;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 120 frames

const svgDataUri = 'data:image/svg+xml;base64,' + Buffer.from(extendedSvg, 'utf8').toString('base64');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; width: ${SVG_W}px; height: ${SVG_H}px; overflow: hidden; background: #151515; position: relative; }
  #bgSvg { position: absolute; inset: 0; width: ${SVG_W}px; height: ${SVG_H}px; display: block; }
  #c { position: absolute; inset: 0; width: ${SVG_W}px; height: ${SVG_H}px; display: block; pointer-events: none; }
</style>
</head>
<body>
<img id="bgSvg" src="${svgDataUri}" width="${SVG_W}" height="${SVG_H}" />
<canvas id="c" width="${SVG_W}" height="${SVG_H}"></canvas>
<script>${threeCode}</script>
<script>
(function(){
  const TILES = ${JSON.stringify(tiles.map(t => ({ w: t.w, d: t.d, dh: t.dh })))};
  const HOPS = ${JSON.stringify(hopTargets.map(t => ({ w: t.w, d: t.d, dh: t.dh })))};
  const W = ${SVG_W}, H = ${SVG_H}, DUR = ${DURATION};
  const T = THREE, cv = document.getElementById('c');

  // Transparent WebGL canvas layered seamlessly over the exact SVG scene!
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, canvas: cv, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();

  // EXACT 30-degree Isometric Projection calibrated to profile-night-green.svg!
  // SVG tile (w, d) top center = (158 + (w-d)*20, 154.18 + (w+d)*11.547).
  // Wait: SVG center (640, 425) maps to w+d -> (425-154.18)/11.547 = 23.453, w-d -> (640-158)/20 = 24.1
  // => Origin at SVG center: w0 = 23.777, d0 = -0.323.
  // In Three.js world units, let (X = w - w0, Z = d - d0, Y = svgElevationPx / 23.094).
  // At az = PI/4, el = atan(sqrt(0.5)) = 0.6154797:
  // Half vertical orthographic span hh = (850 / 2) * (sqrt(0.5) / 20) = 15.0260!
  // Half horizontal hw = (1280 / 2) * (sqrt(0.5) / 20) = 22.6274!
  const W0 = 23.777, D0 = -0.323, PX_PER_Y = 23.094;
  const hh = 15.0260, hw = hh * (W / H);
  const cam = new T.OrthographicCamera(-hw, hw, hh, -hh, 0.1, 140);
  const az = Math.PI / 4, el = Math.atan(Math.SQRT1_2);
  cam.position.set(Math.sin(az) * Math.cos(el) * 50, Math.sin(el) * 50, Math.cos(az) * Math.cos(el) * 50);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();

  const toWorldX = (w) => w - W0;
  const toWorldZ = (d) => d - D0;
  const toWorldY = (dhPx) => dhPx / PX_PER_Y;

  /* Isometric Lighting & Real Shadows onto invisible SVG floor/bar proxies */
  scene.add(new T.HemisphereLight(0xd0e2ff, 0x1e222a, 1.05));
  const key = new T.DirectionalLight(0xffffff, 1.35);
  key.position.set(-8, 18, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 60 });
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new T.DirectionalLight(0x39d353, 0.75);
  rim.position.set(10, 6, -10);
  scene.add(rim);

  // Invisible shadow-catcher proxies matching SVG floor, widened side bay (w=20..26, d=7..10), and active green pillars!
  const shadowMat = new T.ShadowMaterial({ opacity: 0.42 });
  for (let w = 14; w <= 42; w++) {
    for (let d = 0; d <= (w >= 20 && w <= 26 ? 10 : 6); d++) {
      const f = new T.Mesh(new T.BoxGeometry(0.95, 0.1, 0.95), shadowMat);
      f.position.set(toWorldX(w), -0.05, toWorldZ(d));
      f.receiveShadow = true;
      scene.add(f);
    }
  }
  for (const t of TILES) {
    if (t.w >= 14 && t.w <= 42 && t.dh > 2) {
      const bh = toWorldY(t.dh);
      const b = new T.Mesh(new T.BoxGeometry(0.92, bh, 0.92), shadowMat);
      b.position.set(toWorldX(t.w), bh / 2, toWorldZ(t.d));
      b.receiveShadow = true;
      scene.add(b);
    }
  }

  /* Desk, Stool & Glowing Laptop placed cleanly on the widened side bay (w=22.6, d=8.35) */
  const propGroup = new T.Group();
  const PROP_SCALE = 2.05;
  propGroup.scale.setScalar(PROP_SCALE);
  propGroup.position.set(toWorldX(22.6), 0, toWorldZ(8.35));
  // Face northeast toward the diagonal contribution path (-Z direction = facing back toward w-strip!)
  propGroup.rotation.y = Math.PI;
  scene.add(propGroup);

  const M = (c, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const dm = M(0x2d3038, 0.65);
  const deskTop = new T.Mesh(new T.BoxGeometry(1.38, 0.05, 0.78), dm);
  deskTop.position.set(0, 0.715, 0.25);
  deskTop.castShadow = deskTop.receiveShadow = true;
  propGroup.add(deskTop);
  [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]].forEach((p) => {
    const l = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.69), dm);
    l.position.set(p[0], 0.345, 0.25 + p[1]);
    l.castShadow = true;
    propGroup.add(l);
  });

  const stoolM = M(0x22252b, 0.55);
  const seat = new T.Mesh(new T.CylinderGeometry(0.24, 0.22, 0.05, 24), stoolM);
  seat.position.set(0, 0.395, -0.46);
  seat.castShadow = true;
  propGroup.add(seat);
  const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.37), stoolM);
  stem.position.set(0, 0.19, -0.46);
  propGroup.add(stem);
  const sb = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.03, 24), stoolM);
  sb.position.set(0, 0.015, -0.46);
  propGroup.add(sb);

  // Laptop sitting on desk
  const lap = new T.Group();
  lap.position.set(0, 0.74, 0.14);
  propGroup.add(lap);
  const lb = new T.Mesh(new T.BoxGeometry(0.52, 0.02, 0.34), M(0x9ca3af, 0.35, 0.6));
  lb.position.y = 0.01;
  lb.castShadow = true;
  lap.add(lb);

  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 256; scrCanvas.height = 160;
  const g = scrCanvas.getContext('2d');
  g.fillStyle = '#0d1117'; g.fillRect(0, 0, 256, 160);
  const scols = ['#39d353', '#38bdf8', '#fafafa', '#fbbf24'];
  for (let i = 0; i < 10; i++) {
    g.fillStyle = scols[i % 4];
    g.fillRect(14 + (i % 3) * 18, 14 + i * 14, 42 + ((i * 37) % 115), 6);
  }
  const scrTex = new T.CanvasTexture(scrCanvas);
  const lh = new T.Group();
  lh.position.set(0, 0.02, 0.16);
  lh.rotation.x = 0.30;
  lap.add(lh);
  const ls = new T.Mesh(new T.BoxGeometry(0.52, 0.34, 0.015), M(0x9ca3af, 0.35, 0.6));
  ls.position.y = 0.17;
  lh.add(ls);
  const lsc = new T.Mesh(new T.PlaneGeometry(0.47, 0.29), new T.MeshBasicMaterial({ map: scrTex, side: T.DoubleSide }));
  lsc.position.set(0, 0.17, -0.009);
  lsc.rotation.y = Math.PI;
  lh.add(lsc);

  /* Exact Character Rig ("The Quiet Architect") scaled cleanly to match widened path */
  const mats = {
    shirt: M(0x1d1d21, 0.95), pants: M(0x3a3d42, 0.85), cuff: M(0x4b4e55, 0.85),
    skin: M(0xd2a07e, 0.7), hair: M(0x0b0b0c, 0.55), shoe: M(0x0c0c0d, 0.35),
    frame: M(0x070707, 0.4, 0.3)
  };
  function J(n, p, x, y, z) { const g = new T.Group(); g.name = n; g.position.set(x, y, z); p.add(g); return g; }
  function mesh(geo, mat, p, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m;
  }
  const cyl = (a, b, h, s = 18) => new T.CylinderGeometry(a, b, h, s);
  const sph = (r, w = 22, h = 16) => new T.SphereGeometry(r, w, h);

  const root = new T.Group();
  root.scale.setScalar(PROP_SCALE);
  scene.add(root);
  const hips = J('Hips', root, 0, 0.95, 0);
  mesh(cyl(0.19, 0.2, 0.2, 22), mats.pants, hips, 0, -0.02, 0, 1, 1, 0.72);
  const spine = J('Spine', hips, 0, 0.08, 0);
  mesh(cyl(0.215, 0.185, 0.52, 24), mats.shirt, spine, 0, 0.26, 0, 1, 1, 0.68);
  mesh(sph(0.2, 24, 14), mats.shirt, spine, 0, 0.44, 0, 1.35, 0.42, 0.72);
  const neck = J('Neck', spine, 0, 0.56, 0);
  mesh(cyl(0.07, 0.08, 0.14), mats.skin, neck);
  mesh(new T.TorusGeometry(0.085, 0.022, 10, 24), mats.shirt, spine, 0, 0.54, 0).rotation.x = Math.PI / 2;
  const vp = mesh(new T.PlaneGeometry(0.1, 0.1), mats.skin, spine, 0, 0.5, 0.148, 1, 1.5, 1);
  vp.rotation.z = Math.PI / 4;
  [1, -1].forEach((s) => {
    mesh(new T.BoxGeometry(0.11, 0.02, 0.07), mats.shirt, spine, s * 0.07, 0.55, 0.13).rotation.set(0.45, 0, -s * 0.5);
  });

  const head = J('Head', neck, 0, 0.07, 0);
  const face = J('Face', head, 0, 0.2, 0);
  face.scale.setScalar(0.77);
  mesh(sph(0.3, 32, 24), mats.skin, face, 0, 0, 0, 0.95, 1.05, 1);
  mesh(sph(0.045, 12, 10), mats.skin, face, 0.285, 0, -0.01, 0.5, 1, 0.8);
  mesh(sph(0.045, 12, 10), mats.skin, face, -0.285, 0, -0.01, 0.5, 1, 0.8);
  mesh(sph(0.036, 12, 10), M(0xc48f6e, 0.7), face, 0, -0.04, 0.305, 1, 1.1, 1);
  const eyes = [1, -1].map((s) => mesh(sph(0.032, 12, 10), M(0x101010, 0.3), face, s * 0.105, 0.03, 0.272, 1, 1.2, 0.5));
  [1, -1].forEach((s) => {
    mesh(new T.BoxGeometry(0.09, 0.014, 0.015), mats.hair, face, s * 0.105, 0.098, 0.285).rotation.z = -s * 0.08;
    mesh(new T.TorusGeometry(0.075, 0.01, 8, 28), mats.frame, face, s * 0.105, 0.03, 0.292, 1.15, 0.9, 1);
    mesh(new T.CircleGeometry(0.074, 24), new T.MeshBasicMaterial({ color: 0x39d353, transparent: true, opacity: 0.18 }), face, s * 0.105, 0.03, 0.289, 1.15, 0.9, 1);
    mesh(new T.BoxGeometry(0.01, 0.01, 0.305), mats.frame, face, s * 0.238, 0.035, 0.145).rotation.y = -s * 0.317;
  });
  const sm = mesh(new T.TorusGeometry(0.055, 0.007, 6, 18, Math.PI * 0.7), M(0x8a4f43, 0.6), face, 0, -0.075, 0.283);
  sm.rotation.z = -0.85 * Math.PI;
  mesh(cyl(0.006, 0.006, 0.05, 8), mats.frame, face, 0, 0.04, 0.295).rotation.z = Math.PI / 2;

  mesh(new T.SphereGeometry(0.318, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.hair, face, 0, 0.02, -0.01).rotation.x = -0.8;
  mesh(sph(0.13, 16, 12), mats.hair, face, 0, 0.3, 0.1, 1.25, 0.7, 1.15);
  mesh(sph(0.09, 14, 10), mats.hair, face, 0.1, 0.3, 0.17, 1, 0.7, 1).rotation.z = -0.4;
  mesh(sph(0.08, 14, 10), mats.hair, face, -0.09, 0.31, 0.15, 1, 0.7, 1).rotation.z = 0.5;
  mesh(sph(0.08, 14, 10), mats.hair, face, 0.2, 0.22, -0.02, 0.8, 1, 1);
  mesh(sph(0.08, 14, 10), mats.hair, face, -0.2, 0.22, -0.02, 0.8, 1, 1);

  const R = { L: {}, R: {} };
  [['L', 1], ['R', -1]].forEach(([k, s]) => {
    const sh = J((s > 0 ? 'Left' : 'Right') + 'Arm', spine, s * 0.27, 0.44, 0);
    mesh(cyl(0.062, 0.055, 0.34), mats.skin, sh, 0, -0.17);
    mesh(cyl(0.088, 0.08, 0.2), mats.shirt, sh, 0, -0.1);
    mesh(sph(0.085), mats.shirt, sh);
    const el = J((s > 0 ? 'Left' : 'Right') + 'ForeArm', sh, 0, -0.32, 0);
    mesh(cyl(0.052, 0.042, 0.3), mats.skin, el, 0, -0.15);
    const hd = J((s > 0 ? 'Left' : 'Right') + 'Hand', el, 0, -0.3, 0);
    mesh(sph(0.055), mats.skin, hd, 0, -0.03, 0, 0.9, 1.2, 0.6);
    const hp = J((s > 0 ? 'Left' : 'Right') + 'UpLeg', hips, s * 0.1, 0, 0);
    mesh(cyl(0.105, 0.085, 0.44), mats.pants, hp, 0, -0.22);
    const kn = J((s > 0 ? 'Left' : 'Right') + 'Leg', hp, 0, -0.44, 0);
    mesh(cyl(0.08, 0.07, 0.4), mats.pants, kn, 0, -0.2);
    mesh(new T.TorusGeometry(0.072, 0.016, 8, 20), mats.cuff, kn, 0, -0.37, 0).rotation.x = Math.PI / 2;
    const ft = J((s > 0 ? 'Left' : 'Right') + 'Foot', kn, 0, -0.44, 0);
    mesh(cyl(0.04, 0.04, 0.07, 10), mats.skin, ft, 0, 0.03, 0);
    mesh(sph(0.075, 18, 12), mats.shoe, ft, 0, -0.02, 0.05, 1, 0.7, 2.1);
    Object.assign(R[k], { sh, el, hp, kn });
  });
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  // Seat exact SVG->World coords (matches stool at propGroup (0,0,-0.46*PROP_SCALE) where propGroup is rotated PI -> world +0.46*1.9 in Z!)
  const stoolW = 22.6;
  const stoolD = 8.35 + 0.46 * PROP_SCALE;
  const edgeW = 24.0, edgeD = 5.4;
  const h1 = HOPS[0], h2 = HOPS[1], h3 = HOPS[2];
  const y1 = toWorldY(h1.dh), y2 = toWorldY(h2.dh), y3 = toWorldY(h3.dh);

  function hopSegment(u, a, b, fromW, fromD, fromY, toW, toD, toY, arcH) {
    const p = smoothstep(a, b, u);
    const lin = clamp((u - a) / (b - a), 0, 1);
    const w = lerp(fromW, toW, lin);
    const d = lerp(fromD, toD, lin);
    const base = lerp(fromY, toY, lin);
    const y = base + 4 * lin * (1 - lin) * arcH;
    const air = Math.sin(lin * Math.PI);
    const yaw = Math.atan2(toWorldX(toW) - toWorldX(fromW), toWorldZ(toD) - toWorldZ(fromD));
    return { w, d, y, air, yaw };
  }

  /* Full 8s Playful Closed Loop: Sit & Type -> Hop out onto Live Green Blocks -> Spin/Play -> Hop back & Sit! */
  window.renderAt = function(t) {
    const u = (((t % DUR) + DUR) % DUR) / DUR;

    let pw = stoolW, pd = stoolD, py = 0, yaw = 0, walkSpeed = 0, sit = 0, typ = 0, air = 0;

    if (u < 0.22) {
      // Phase 1: Seated at his laptop on the widened side bay, typing code energetically
      pw = stoolW; pd = stoolD; py = 0; yaw = Math.PI;
      sit = 1 - smoothstep(0.18, 0.22, u);
      typ = 1 - smoothstep(0.16, 0.20, u);
    } else if (u < 0.34) {
      // Phase 2: Walks & hops from side laptop bay onto middle contribution path
      const seg = hopSegment(u, 0.22, 0.34, stoolW, stoolD, 0, edgeW, edgeD, 0, 0.85);
      pw = seg.w; pd = seg.d; py = seg.y; yaw = seg.yaw; air = seg.air;
      walkSpeed = 1;
    } else if (u < 0.45) {
      // Phase 3: Jumps directly onto REAL live green block #1!
      const seg = hopSegment(u, 0.34, 0.45, edgeW, edgeD, 0, h1.w, h1.d, y1, 1.35);
      pw = seg.w; pd = seg.d; py = seg.y; yaw = seg.yaw; air = seg.air;
    } else if (u < 0.56) {
      // Phase 4: Leaps onto REAL live green block #2!
      const seg = hopSegment(u, 0.45, 0.56, h1.w, h1.d, y1, h2.w, h2.d, y2, 1.45);
      pw = seg.w; pd = seg.d; py = seg.y; yaw = seg.yaw; air = seg.air;
    } else if (u < 0.67) {
      // Phase 5: Leaps onto REAL live green block #3!
      const seg = hopSegment(u, 0.56, 0.67, h2.w, h2.d, y2, h3.w, h3.d, y3, 1.45);
      pw = seg.w; pd = seg.d; py = seg.y; yaw = seg.yaw; air = seg.air;
    } else if (u < 0.77) {
      // Phase 6: Playful joyful spin & celebratory bounce on top of the green block!
      pw = h3.w; pd = h3.d;
      const p = (u - 0.67) / 0.10;
      py = y3 + 4 * p * (1 - p) * 0.9;
      air = Math.sin(p * Math.PI);
      yaw = -1.2 + p * Math.PI * 2;
    } else if (u < 0.92) {
      // Phase 7: Big athletic leap back across the middle to the widened laptop bay!
      const midU = clamp((u - 0.77) / 0.15, 0, 1);
      if (midU < 0.5) {
        const s1 = hopSegment(midU, 0, 0.5, h3.w, h3.d, y3, edgeW, edgeD, 0, 1.5);
        pw = s1.w; pd = s1.d; py = s1.y; yaw = s1.yaw; air = s1.air;
      } else {
        const s2 = hopSegment(midU, 0.5, 1.0, edgeW, edgeD, 0, stoolW, stoolD, 0, 1.1);
        pw = s2.w; pd = s2.d; py = s2.y; yaw = s2.yaw; air = s2.air;
      }
    } else {
      // Phase 8: Turns smoothly toward laptop & sits down seamlessly back to u=0!
      pw = stoolW; pd = stoolD; py = 0;
      const k = smoothstep(0.92, 0.98, u);
      yaw = lerp(-2.2, Math.PI, k);
      sit = smoothstep(0.94, 0.99, u);
      typ = smoothstep(0.96, 1.00, u);
    }

    root.position.set(toWorldX(pw), py, toWorldZ(pd));
    root.rotation.y = yaw;

    const ph = t * 9.0;
    const amp = walkSpeed * (1 - sit) * (1 - air * 0.7);
    const s = Math.sin(ph), c = Math.cos(ph), sw = 0.65 * amp;

    // Legs: stride -> sit -> mid-air knee tuck!
    let lHp = lerp(s * sw, -1.5, sit);
    let rHp = lerp(-s * sw, -1.5, sit);
    let lKn = lerp(Math.max(0, -c) * 0.95 * amp, 1.5, sit);
    let rKn = lerp(Math.max(0, c) * 0.95 * amp, 1.5, sit);
    lHp = lerp(lHp, -0.82, air); rHp = lerp(rHp, -0.60, air);
    lKn = lerp(lKn, 1.15, air);  rKn = lerp(rKn, 0.92, air);
    R.L.hp.rotation.x = lHp; R.R.hp.rotation.x = rHp;
    R.L.kn.rotation.x = lKn; R.R.kn.rotation.x = rKn;
    hips.position.y = lerp(0.95 + Math.abs(c) * 0.03 * amp, 0.51, sit);

    // Arms: typing -> stride -> mid-air joyful jump pose
    const k1 = Math.sin(t * 24) * 0.07, k2 = Math.sin(t * 24 + 2.1) * 0.07;
    let a = [0, 0.09, -0.12, 0, -0.09, -0.12];
    const gait = [-s * 0.55, 0.06, -0.35, s * 0.55, -0.06, -0.35];
    a = a.map((v, i) => lerp(v, gait[i], amp));
    const sitA = [-0.2, 0.05, -0.9, -0.2, -0.05, -0.9];
    const typA = [-0.45, -0.18, -1.22 + k1, -0.45, 0.18, -1.22 + k2];
    const jumpA = [-1.5, 0.45, -0.65, -1.5, -0.45, -0.65];
    a = a.map((v, i) => lerp(v, sitA[i], sit));
    a = a.map((v, i) => lerp(v, typA[i], typ));
    a = a.map((v, i) => lerp(v, jumpA[i], air));
    R.L.sh.rotation.set(a[0], 0, a[1]); R.L.el.rotation.x = a[2];
    R.R.sh.rotation.set(a[3], 0, a[4]); R.R.el.rotation.x = a[5];

    spine.rotation.x = lerp(lerp(0, -0.03, sit), 0.1, typ) + air * 0.12;
    head.rotation.set(lerp(lerp(0, 0.1, sit), 0.34, typ), 0, 0);

    const blinkP = t % 4.0;
    const bl = blinkP < 0.16 ? 1 - Math.sin((blinkP / 0.16) * Math.PI) * 0.9 : 1;
    eyes.forEach((e) => { e.scale.y = 1.2 * bl; });

    renderer.render(scene, cam);
  };

  const comp = document.createElement('canvas');
  comp.width = ${OUT_W}; comp.height = ${OUT_H};
  const compCtx = comp.getContext('2d', { alpha: false });
  const bgImg = document.getElementById('bgSvg');

  window.captureFrame = function(t) {
    window.renderAt(t);
    compCtx.fillStyle = '#151515';
    compCtx.fillRect(0, 0, ${OUT_W}, ${OUT_H});
    compCtx.drawImage(bgImg, 0, 0, ${OUT_W}, ${OUT_H});
    compCtx.drawImage(cv, 0, 0, ${OUT_W}, ${OUT_H});
    return comp.toDataURL('image/png').split(',')[1];
  };

  window.renderAt(0);
})();
</script>
</body>
</html>`;

const tmpDir = path.resolve('.github/scripts/.tmp-3d-frames');
fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(tmpDir, { recursive: true });
const htmlFile = path.join(tmpDir, 'scene.html');
fs.writeFileSync(htmlFile, html, 'utf8');

const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: SVG_W, height: SVG_H, deviceScaleFactor: 1 });
  await page.goto('file:///' + htmlFile.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => typeof window.captureFrame === 'function');
  await page.waitForFunction(() => document.getElementById('bgSvg').complete);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = (i / TOTAL_FRAMES) * DURATION;
    const b64 = await page.evaluate((time) => window.captureFrame(time), t);
    fs.writeFileSync(path.join(tmpDir, `f_${String(i).padStart(4, '0')}.png`), Buffer.from(b64, 'base64'));
    if ((i + 1) % 30 === 0) console.log(`Rendered frame ${i + 1}/${TOTAL_FRAMES}`);
  }
} finally {
  await browser.close();
}

try {
  execFileSync(ffmpegBin, [
    '-y',
    '-i', path.join(tmpDir, 'f_0010.png'),
    '-i', path.join(tmpDir, 'f_0046.png'),
    '-i', path.join(tmpDir, 'f_0076.png'),
    '-i', path.join(tmpDir, 'f_0096.png'),
    '-filter_complex', '[0:v][1:v]hstack[top];[2:v][3:v]hstack[bot];[top][bot]vstack,scale=1120:-1',
    'C:\\Users\\ASUS\\.gemini\\antigravity\\brain\\f2caa20c-bfc0-4be2-8cbe-d8bdf84b5e04\\scratch\\architect-keyframes.png',
  ], { stdio: 'ignore' });
} catch {}

const outGif = path.resolve('assets/components/contrib-3d-architect.gif');
const palette = path.join(tmpDir, 'palette.png');

execFileSync(ffmpegBin, [
  '-y', '-framerate', String(FPS), '-i', path.join(tmpDir, 'f_%04d.png'),
  '-vf', 'palettegen=max_colors=80:stats_mode=diff',
  '-update', '1', '-frames:v', '1',
  palette,
], { stdio: 'inherit' });

execFileSync(ffmpegBin, [
  '-y', '-framerate', String(FPS), '-i', path.join(tmpDir, 'f_%04d.png'),
  '-i', palette,
  '-lavfi', 'paletteuse=dither=bayer:bayer_scale=2:diff_mode=rectangle',
  '-loop', '0',
  outGif,
], { stdio: 'inherit' });

const sizeKB = (fs.statSync(outGif).size / 1024).toFixed(1);
fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`Built ${outGif} (${sizeKB} KB, ${TOTAL_FRAMES} frames @ ${FPS}fps)`);
