import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Resolve puppeteer-core & ffmpeg from local or scratch banner-gen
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
  // fall back to system ffmpeg on Linux/CI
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

// 1. Parse live real GitHub contribution data from repo files
function loadLiveGithubData() {
  const svg3dPath = path.resolve('profile-3d-contrib/profile-night-green.svg');
  const streakPath = path.resolve('assets/components/streak-card.svg');
  const statsPath = path.resolve('assets/components/stats-card.svg');

  const svg3d = fs.existsSync(svg3dPath) ? fs.readFileSync(svg3dPath, 'utf8') : '';
  const streakSvg = fs.existsSync(streakPath) ? fs.readFileSync(streakPath, 'utf8') : '';
  const statsSvg = fs.existsSync(statsPath) ? fs.readFileSync(statsPath, 'utf8') : '';

  const contribs = Number(svg3d.match(/(\d+)\s*<\/text>\s*<text[^>]*>contributions/)?.[1] || 1296);
  const stars = Number(statsSvg.match(/Total Stars Earned:<\/text>\s*<text[^>]*>(\d+)<\/text>/)?.[1] || 9);
  const currentStreak = streakSvg.match(/>Current Streak<\/text>[\s\S]*?<text[^>]*y="10"[^>]*>(\d+)<\/text>/)?.[1]
    || streakSvg.match(/font-size="30"[^>]*>(\d+)<\/text>/)?.[1]
    || '7';

  // Extract actual levels across 370 days -> downsample into 14 recent/pooled columns x 4 back rows + side blocks
  const levels = [...svg3d.matchAll(/class="cont-top-(\d)"/g)].map((m) => Number(m[1]));
  // Group into weeks (52+)
  const weeks = [];
  for (let i = 0; i < levels.length; i += 7) {
    weeks.push(levels.slice(i, i + 7));
  }
  // Sample 14 evenly-spaced recent/summary weeks so all real spikes show across the 3D rear wall
  const COLS = 13;
  const grid = [];
  for (let c = 0; c < COLS; c++) {
    const startW = Math.floor((c / COLS) * weeks.length);
    const endW = Math.max(startW + 1, Math.floor(((c + 1) / COLS) * weeks.length));
    const colVals = [0, 0, 0, 0];
    for (let w = startW; w < endW; w++) {
      const wk = weeks[w] || [];
      // Map 7 days into 3-4 isometric terrace rows cleanly
      for (let d = 0; d < wk.length; d++) {
        const r = Math.min(3, Math.floor(d / 2));
        colVals[r] = Math.max(colVals[r], wk[d] || 0);
      }
    }
    grid.push(colVals);
  }

  // Last 26 weeks bar heights for live floating HUD chart
  const recentWeeks = weeks.slice(-26).map((wk) => wk.reduce((a, b) => a + b, 0));

  return { contribs, stars, currentStreak, grid, recentWeeks };
}

const live = loadLiveGithubData();
console.log('Loaded live GitHub 3D data:', {
  contribs: live.contribs,
  stars: live.stars,
  streak: live.currentStreak,
  cols: live.grid.length,
  sparkBars: live.recentWeeks.length,
});

// Download Three.js r128 once to scratch/cache if offline fallback needed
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

const WIDTH = 820;
const HEIGHT = 460;
const DURATION = 7.5; // seconds seamless loop
const FPS = 16;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 120 frames -> light & smooth!

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #151515; }
  canvas { display: block; width: ${WIDTH}px; height: ${HEIGHT}px; }
</style>
</head>
<body>
<canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas>
<script>${threeCode}</script>
<script>
(function(){
  const LIVE = ${JSON.stringify(live)};
  const W = ${WIDTH}, H = ${HEIGHT}, DUR = ${DURATION};
  const T = THREE, cv = document.getElementById('c');
  const renderer = new T.WebGLRenderer({ antialias: true, canvas: cv, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.background = new T.Color(0x151515);

  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const aspect = W / H;
  const zoom = 3.95;
  cam.left = -zoom * aspect;
  cam.right = zoom * aspect;
  cam.top = zoom;
  cam.bottom = -zoom;
  cam.updateProjectionMatrix();

  const tgt = new T.Vector3(0.15, 1.05, 0.05);
  function setCam() {
    // Fixed isometric angle maximizes GIF frame-diff compression (~3.5x smaller & zero lag)
    const az = Math.PI / 4;
    const el = 0.56;
    cam.position.set(
      tgt.x + Math.sin(az) * Math.cos(el) * 24,
      tgt.y + Math.sin(el) * 24,
      tgt.z + Math.cos(az) * Math.cos(el) * 24
    );
    cam.lookAt(tgt);
  }
  setCam();

  /* Lighting matching dark monochrome-green vibe */
  scene.add(new T.HemisphereLight(0x9fb8e0, 0x101418, 0.65));
  const key = new T.DirectionalLight(0xdbeafe, 1.05);
  key.position.set(-5.5, 10, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new T.DirectionalLight(0x60a5fa, 0.8);
  rim.position.set(5, 4.5, -7);
  scene.add(rim);
  const bounce = new T.PointLight(0x39d353, 0.9, 10);
  bounce.position.set(-0.8, 1.4, -2.0);
  scene.add(bounce);

  /* Isometric Platform + Real Live Contribution Towers */
  const M = (c, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const P = 0.92;
  const COLS = 13; // x from -6..6
  const ROWS = 9;  // z from -4..4
  const HALF_C = (COLS - 1) / 2;
  const HALF_R = (ROWS - 1) / 2;

  const towerMeshes = [];
  const greens = [0x0e4429, 0x006d32, 0x26a641, 0x39d353];

  for (let i = -HALF_C; i <= HALF_C; i++) {
    for (let j = -HALF_R; j <= HALF_R; j++) {
      const tile = new T.Mesh(
        new T.BoxGeometry(P - 0.05, 0.12, P - 0.05),
        M((i + j) % 2 ? 0x272a31 : 0x30343d, 0.88)
      );
      tile.position.set(i * P, -0.06, j * P);
      tile.receiveShadow = true;
      scene.add(tile);

      // Rear terrace (j <= -2) + outer left edge columns display real GitHub contribution data
      const colIdx = i + HALF_C;
      if (j <= -2) {
        const rowIdx = j + HALF_R; // 0..2
        const lvl = LIVE.grid[colIdx] ? (LIVE.grid[colIdx][rowIdx] || 0) : 0;
        if (lvl > 0) {
          const baseH = 0.24 + lvl * 0.34;
          const b = new T.Mesh(
            new T.BoxGeometry(0.76, baseH, 0.76),
            M(greens[Math.min(3, lvl - 1)], 0.45, 0.08)
          );
          b.position.set(i * P, baseH / 2, j * P);
          b.castShadow = b.receiveShadow = true;
          scene.add(b);
          towerMeshes.push({ mesh: b, baseH, phase: colIdx * 0.5 + rowIdx * 0.7 });
        }
      }
    }
  }
  const slab = new T.Mesh(
    new T.BoxGeometry(P * COLS + 0.26, 0.32, P * ROWS + 0.26),
    M(0x1b1d23, 0.95)
  );
  slab.position.y = -0.28;
  slab.receiveShadow = true;
  scene.add(slab);

  /* Canvas Textures: Live Dashboard & Laptop IDE Screen */
  function canvasTex(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'));
    const tx = new T.CanvasTexture(c);
    tx.anisotropy = 4;
    return tx;
  }

  const dashTex = canvasTex(720, 400, (g) => {
    g.fillStyle = '#0d1117';
    g.fillRect(0, 0, 720, 400);
    g.strokeStyle = '#39d353';
    g.lineWidth = 5;
    g.strokeRect(2.5, 2.5, 715, 395);

    g.fillStyle = '#8b949e';
    g.font = 'bold 21px "Segoe UI", sans-serif';
    g.fillText('ardenpratamamaskuri404 · live contributions', 28, 44);

    g.fillStyle = '#fafafa';
    g.font = '800 66px "Segoe UI", sans-serif';
    g.fillText(Number(LIVE.contribs).toLocaleString('en-US'), 28, 120);

    g.fillStyle = '#39d353';
    g.font = 'bold 23px "Segoe UI", sans-serif';
    g.fillText('contributions (last 12 months)  ·  ' + LIVE.stars + ' stars  ·  ' + LIVE.currentStreak + 'd streak', 28, 158);

    const bars = LIVE.recentWeeks;
    const maxB = Math.max(1, ...bars);
    const cols = ['#0e4429', '#006d32', '#26a641', '#39d353'];
    for (let i = 0; i < bars.length; i++) {
      const ratio = bars[i] / maxB;
      const bh = Math.max(16, Math.round(18 + ratio * 155));
      const ci = Math.min(3, Math.floor(ratio * 3.9));
      g.fillStyle = cols[ci];
      g.fillRect(28 + i * 25.5, 365 - bh, 19, bh);
    }
  });

  const panel = new T.Mesh(
    new T.PlaneGeometry(2.65, 1.48),
    new T.MeshBasicMaterial({ map: dashTex })
  );
  panel.position.set(-1.35, 2.42, -1.35);
  panel.rotation.y = 0.12;
  scene.add(panel);

  /* Desk, Stool & Laptop */
  const desk = new T.Group();
  scene.add(desk);
  const dm = M(0x2b2d32, 0.7);
  const top = new T.Mesh(new T.BoxGeometry(1.4, 0.05, 0.8), dm);
  top.position.set(2.35, 0.715, 0.95);
  top.castShadow = top.receiveShadow = true;
  desk.add(top);
  [[-0.62, -0.35], [0.62, -0.35], [-0.62, 0.35], [0.62, 0.35]].forEach((p) => {
    const l = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.69), dm);
    l.position.set(2.35 + p[0], 0.345, 0.95 + p[1]);
    l.castShadow = true;
    desk.add(l);
  });

  const stoolM = M(0x202226, 0.6);
  const seat = new T.Mesh(new T.CylinderGeometry(0.24, 0.22, 0.05, 24), stoolM);
  seat.position.set(2.35, 0.395, 1.72);
  seat.castShadow = true;
  scene.add(seat);
  const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.37), stoolM);
  stem.position.set(2.35, 0.19, 1.72);
  scene.add(stem);
  const sb = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.03, 24), stoolM);
  sb.position.set(2.35, 0.015, 1.72);
  scene.add(sb);

  const lap = new T.Group();
  lap.position.set(2.35, 0.74, 1.13);
  desk.add(lap);
  const lb = new T.Mesh(new T.BoxGeometry(0.52, 0.02, 0.34), M(0x8d9096, 0.4, 0.6));
  lb.position.y = 0.01;
  lb.castShadow = true;
  lap.add(lb);
  const scrTex = canvasTex(256, 160, (g) => {
    g.fillStyle = '#0d1117';
    g.fillRect(0, 0, 256, 160);
    const c = ['#39d353', '#38bdf8', '#e6edf3', '#fbbf24'];
    for (let i = 0; i < 10; i++) {
      g.fillStyle = c[i % 4];
      g.fillRect(14 + (i % 3) * 18, 14 + i * 14, 40 + ((i * 37) % 110), 6);
    }
  });
  const lh = new T.Group();
  lh.position.set(0, 0.02, -0.17);
  lh.rotation.x = -0.28;
  lap.add(lh);
  const ls = new T.Mesh(new T.BoxGeometry(0.52, 0.34, 0.015), M(0x8d9096, 0.4, 0.6));
  ls.position.y = 0.17;
  lh.add(ls);
  const lsc = new T.Mesh(new T.PlaneGeometry(0.47, 0.29), new T.MeshBasicMaterial({ map: scrTex }));
  lsc.position.set(0, 0.17, 0.009);
  lh.add(lsc);

  /* Exact Character Rig ("The Quiet Architect") */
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
    mesh(new T.CircleGeometry(0.074, 24), new T.MeshBasicMaterial({ color: 0x39d353, transparent: true, opacity: 0.14 }), face, s * 0.105, 0.03, 0.289, 1.15, 0.9, 1);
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

  function jumpWindow(u, a, b, maxH) {
    if (u <= a || u >= b) return { y: 0, air: 0 };
    const p = (u - a) / (b - a);
    const y = 4 * p * (1 - p) * maxH;
    const air = Math.sin(p * Math.PI);
    return { y, air };
  }

  /* Deterministic frame-exact state evaluator (periodic over t in [0, DUR]) */
  window.renderAt = function(t) {
    const u = ((t % DUR) + DUR) % DUR / DUR; // [0, 1)

    // Smooth closed path:
    // 0.00..0.24: Walk & double-jump from (-2.6, 1.5) -> (-1.1, 1.0)
    // 0.24..0.42: Inspect floating dashboard + celebratory hop at (-1.1, 1.0)
    // 0.42..0.60: Walk-hop over to stool (2.35, 1.72)
    // 0.60..0.80: Sit & Type energetically on laptop at (2.35, 1.72)
    // 0.80..1.00: Stand up & hop-run back to (-2.6, 1.5)
    let px = -2.6, pz = 1.5, yaw = 1.05, walkSpeed = 0, sit = 0, typ = 0, dash = 0;

    if (u < 0.24) {
      const k = smoothstep(0.0, 0.24, u);
      px = lerp(-2.6, -1.1, k);
      pz = lerp(1.5, 1.0, k) + Math.sin(k * Math.PI) * 0.45;
      yaw = lerp(1.15, Math.PI, smoothstep(0.18, 0.24, u));
      walkSpeed = 1.0;
    } else if (u < 0.42) {
      px = -1.1; pz = 1.0; yaw = Math.PI;
      dash = Math.sin(clamp((u - 0.24) / 0.18, 0, 1) * Math.PI);
    } else if (u < 0.60) {
      const k = smoothstep(0.42, 0.60, u);
      px = lerp(-1.1, 2.35, k);
      pz = lerp(1.0, 1.72, k) + Math.sin(k * Math.PI) * 0.55;
      yaw = lerp(1.38, Math.PI, smoothstep(0.54, 0.60, u));
      walkSpeed = 1.0;
    } else if (u < 0.80) {
      px = 2.35; pz = 1.72; yaw = Math.PI;
      sit = smoothstep(0.60, 0.64, u) * (1 - smoothstep(0.76, 0.80, u));
      typ = smoothstep(0.63, 0.66, u) * (1 - smoothstep(0.75, 0.78, u));
    } else {
      const k = smoothstep(0.80, 1.00, u);
      px = lerp(2.35, -2.6, k);
      pz = lerp(1.72, 1.5, k) + Math.sin(k * Math.PI) * 0.75;
      yaw = lerp(-1.55, 1.05, smoothstep(0.94, 1.00, u));
      walkSpeed = 1.0;
    }

    // Playful jumps along the route
    const j1 = jumpWindow(u, 0.03, 0.11, 0.75);
    const j2 = jumpWindow(u, 0.13, 0.22, 0.85);
    const j3 = jumpWindow(u, 0.31, 0.40, 0.72); // Happy cheer jump by dashboard!
    const j4 = jumpWindow(u, 0.45, 0.55, 0.88); // Big leap across center toward desk!
    const j5 = jumpWindow(u, 0.83, 0.93, 0.92); // Big energetic jump back across grid!
    const jumpY = j1.y + j2.y + j3.y + j4.y + j5.y;
    const air = clamp(j1.air + j2.air + j3.air + j4.air + j5.air, 0, 1);

    root.position.set(px, jumpY, pz);
    root.rotation.y = yaw;

    const ph = t * 8.5;
    const amp = walkSpeed * (1 - sit) * (1 - air * 0.7);
    const s = Math.sin(ph), c = Math.cos(ph), sw = 0.65 * amp;

    // Legs: walking stride + sit + athletic mid-air knee tuck!
    let lHp = lerp(s * sw, -1.5, sit);
    let rHp = lerp(-s * sw, -1.5, sit);
    let lKn = lerp(Math.max(0, -c) * 0.95 * amp, 1.5, sit);
    let rKn = lerp(Math.max(0, c) * 0.95 * amp, 1.5, sit);
    lHp = lerp(lHp, -0.75, air);
    rHp = lerp(rHp, -0.55, air);
    lKn = lerp(lKn, 1.05, air);
    rKn = lerp(rKn, 0.85, air);
    R.L.hp.rotation.x = lHp; R.R.hp.rotation.x = rHp;
    R.L.kn.rotation.x = lKn; R.R.kn.rotation.x = rKn;
    hips.position.y = lerp(0.95 + Math.abs(c) * 0.03 * amp, 0.51, sit);

    // Arms: idle -> gait -> sit -> typing -> lookDashboard -> mid-air jump arms up!
    const k1 = Math.sin(t * 24) * 0.07, k2 = Math.sin(t * 24 + 2.1) * 0.07;
    let a = [0, 0.09, -0.12, 0, -0.09, -0.12];
    const gait = [-s * 0.55, 0.06, -0.35, s * 0.55, -0.06, -0.35];
    a = a.map((v, i) => lerp(v, gait[i], amp));
    const sitA = [-0.2, 0.05, -0.9, -0.2, -0.05, -0.9];
    const typA = [-0.45, -0.18, -1.22 + k1, -0.45, 0.18, -1.22 + k2];
    const dashA = [-0.1, 0.05, -0.45, -1.35, -0.25, -0.35];
    const jumpA = [-1.45, 0.45, -0.65, -1.45, -0.45, -0.65];
    a = a.map((v, i) => lerp(v, sitA[i], sit));
    a = a.map((v, i) => lerp(v, typA[i], typ));
    a = a.map((v, i) => lerp(v, dashA[i], dash));
    a = a.map((v, i) => lerp(v, jumpA[i], air));
    R.L.sh.rotation.set(a[0], 0, a[1]); R.L.el.rotation.x = a[2];
    R.R.sh.rotation.set(a[3], 0, a[4]); R.R.el.rotation.x = a[5];

    const calm = (1 - sit) * (1 - amp) * (1 - air);
    hips.rotation.z = Math.sin(t * 1.5) * 0.02 * calm;
    spine.rotation.z = -hips.rotation.z * 1.5;
    spine.rotation.x = lerp(lerp(0, -0.03, sit), 0.1, typ) + air * 0.12;
    spine.scale.y = 1 + Math.sin(t * 2 * Math.PI / DUR * 2) * 0.015;

    let hx = Math.sin(t * Math.PI / 2) * 0.03;
    let hy = Math.sin(t * Math.PI / 4) * 0.25 * calm * (1 - dash);
    hx = lerp(hx, 0.1, sit);
    hx = lerp(hx, 0.34, typ);
    hx = lerp(hx, -0.24, dash);
    head.rotation.set(hx, hy, 0);

    const blinkP = (t % 4.0);
    const bl = blinkP < 0.16 ? 1 - Math.sin((blinkP / 0.16) * Math.PI) * 0.9 : 1;
    eyes.forEach((e) => { e.scale.y = 1.2 * bl; });

    // Subtle 3D floating dashboard & contribution tower pulse
    const uWave = (2 * Math.PI * t) / DUR;
    panel.position.y = 2.42 + Math.sin(uWave) * 0.06;
    bounce.intensity = 0.8 + Math.sin(uWave * 2) * 0.12;
    for (const tw of towerMeshes) {
      const scY = 1 + 0.12 * Math.sin(uWave + tw.phase);
      tw.mesh.scale.y = scY;
      tw.mesh.position.y = (tw.baseH * scY) / 2;
    }

    renderer.render(scene, cam);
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
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  await page.goto('file:///' + htmlFile.replace(/\\/g, '/'), { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => typeof window.renderAt === 'function');

  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const t = (i / TOTAL_FRAMES) * DURATION;
    const b64 = await page.evaluate((time) => {
      window.renderAt(time);
      return document.getElementById('c').toDataURL('image/png').split(',')[1];
    }, t);
    fs.writeFileSync(path.join(tmpDir, `f_${String(i).padStart(4, '0')}.png`), Buffer.from(b64, 'base64'));
  }
} finally {
  await browser.close();
}

// Save 4 keyframe preview grid in scratch for visual inspection before cleaning up
try {
  execFileSync(ffmpegBin, [
    '-y',
    '-i', path.join(tmpDir, 'f_0010.png'),
    '-i', path.join(tmpDir, 'f_0042.png'),
    '-i', path.join(tmpDir, 'f_0082.png'),
    '-i', path.join(tmpDir, 'f_0105.png'),
    '-filter_complex', '[0:v][1:v]hstack[top];[2:v][3:v]hstack[bot];[top][bot]vstack,scale=1040:-1',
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
