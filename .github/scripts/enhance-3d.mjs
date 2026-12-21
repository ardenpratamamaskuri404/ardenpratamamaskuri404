import fs from 'node:fs';
import path from 'node:path';

const INPUT = path.resolve('profile-3d-contrib/profile-night-green.svg');
const OUTPUT = path.resolve('assets/components/contrib-3d-octocat.svg');

let svg = fs.readFileSync(INPUT, 'utf8');

// 1. Parse exact 370 live tiles from profile-night-green.svg before mutating
const tileRe =
  /<g transform="translate\(([\d.]+) ([\d.]+)\)">(?:<animateTransform[^>]*values="([^;]+);([^"]+)"[^>]*><\/animateTransform>)?<rect[^>]*class="cont-top-(\d)"[^>]*><\/rect><rect[^>]*height="([\d.]+)"/g;

const tiles = [];
let m;
while ((m = tileRe.exec(svg)) !== null) {
  const x = +m[1];
  const y = +m[2];
  const yBase = m[3] ? +m[3].split(' ')[1] : y;
  const lvl = +m[5];
  const h = +m[6];
  const w = Math.round(((x - 140) / 20 + (yBase - 154.18) / 11.547) / 2);
  let d = Math.round(((yBase - 154.18) / 11.547 - (x - 140) / 20) / 2);
  if (Object.is(d, -0)) d = 0;
  const dh = Math.max(0, yBase - y);
  tiles.push({ w, d, x, yBase, yTop: y, lvl, h, dh });
}

// Top-center SVG pixel coordinate for any isometric grid cell (w, d) at elevation dhPx
const tileCenter = (w, d, dhPx = 0) => ({
  x: Number((158 + (w - d) * 20).toFixed(1)),
  y: Number((154.18 + (w + d) * 11.547 - dhPx).toFixed(1)),
});

// Pick ALL real live active green blocks sorted strictly from SHORTEST to TALLEST!
const posOrTile = (t) => (t.x !== undefined ? { x: t.x + 18, y: t.yTop } : tileCenter(t.w, t.d, t.dh || 0));
const activeTiles = tiles.filter((t) => t.d >= 0 && t.lvl > 0);

function buildShortestToTallestRoute(cands, startPt) {
  if (cands.length === 0) return [{ w: 25, d: 2, dh: 0 }];
  // Group tiles by rounded 1.5px height tier so exact/near-identical heights are chained by nearest neighbor
  const sortedByH = [...cands].sort((a, b) => a.dh - b.dh);
  const ordered = [];
  let prev = startPt;
  let i = 0;
  while (i < sortedByH.length) {
    const baseDh = sortedByH[i].dh;
    const tier = [];
    while (i < sortedByH.length && sortedByH[i].dh - baseDh <= 1.5) {
      tier.push(sortedByH[i]);
      i++;
    }
    while (tier.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let j = 0; j < tier.length; j++) {
        const pt = posOrTile(tier[j]);
        const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = j;
        }
      }
      const chosen = tier.splice(bestIdx, 1)[0];
      ordered.push(chosen);
      prev = posOrTile(chosen);
    }
  }
  // If >65 active tiles in peak months, keep all tall towers and evenly subsample flat tiles
  if (ordered.length <= 65) return ordered;
  const kept = [];
  const step = ordered.length / 65;
  for (let k = 0; k < 64; k++) kept.push(ordered[Math.floor(k * step)]);
  kept.push(ordered[ordered.length - 1]); // Always end on the absolute tallest tower
  return kept;
}

const pStoolPre = tileCenter(21.5, 8.5, 0);
const pBayOutPre = tileCenter(23.0, 6.2, 0);
const hopRoute = buildShortestToTallestRoute(activeTiles, pBayOutPre);

console.log(
  `Real-time 3D jump route: ${hopRoute.length}/${activeTiles.length} green blocks (min=${hopRoute[0]?.dh?.toFixed(1)}px -> max=${hopRoute[hopRoute.length - 1]?.dh?.toFixed(1)}px)`
);

// 2. Match dark card palette (#151515 background, #27272A border)
svg = svg
  .replace(/\.fill-bg\s*\{\s*fill:\s*#00000f;\s*\}/, '.fill-bg { fill: #151515; }')
  .replace(/\.stroke-bg\s*\{\s*stroke:\s*#00000f;\s*\}/, '.stroke-bg { stroke: #151515; }')
  .replace(
    '<rect x="0" y="0" width="1280" height="850" class="fill-bg"></rect>',
    '<rect x="2" y="2" width="1276" height="846" rx="16" class="fill-bg" stroke="#27272A" stroke-width="2.5"></rect>'
  );

// 3. Keep 3D contribution towers steady at peak live heights with a subtle breathing glow,
//    so the character lands accurately on top of each real green pillar without hovering!
let barIdx = 0;
svg = svg.replace(
  /<g transform="translate\(([\d.]+) ([\d.]+)\)"><animateTransform attributeName="transform" type="translate" values="[^"]+" dur="3s" repeatCount="1"><\/animateTransform>/g,
  (_m, x, y) => {
    barIdx++;
    return `<g transform="translate(${x} ${y})">`;
  }
);
svg = svg.replace(/<animate attributeName="height" values="[^;]+;([^"]+)" dur="3s" repeatCount="1"><\/animate>/g, '');

// 3b. Gradually fade out oldest left-side weeks (w=0..6) to visualize rolling real-time history shifting forward
svg = svg.replace(
  /<g transform="translate\(([\d.]+) ([\d.]+)\)">(?=<rect stroke="none")/g,
  (m, xs, ys) => {
    const x = +xs;
    const y = +ys;
    const tile = tiles.find(
      (t) => Math.abs(t.x - x) < 0.2 && (Math.abs(t.yTop - y) < 0.2 || Math.abs(t.yBase - y) < 0.2)
    );
    const w = tile ? tile.w : Math.round(((x - 140) / 20 + (y - 154.18) / 11.547) / 2);
    if (w >= 0 && w <= 6) {
      const op = [0.16, 0.28, 0.42, 0.56, 0.7, 0.84, 0.93][w];
      const dur = (4.2 + w * 0.4).toFixed(1);
      const minOp = Math.max(0.04, op - 0.14).toFixed(2);
      const anim =
        w <= 3 ? `<animate attributeName="opacity" values="${op};${minOp};${op}" dur="${dur}s" repeatCount="indefinite" />` : '';
      return `<g transform="translate(${xs} ${ys})" opacity="${op}">${anim}`;
    }
    return m;
  }
);

// Radar polygon breathes smoothly in continuous loop
svg = svg.replace(
  /<animate attributeName="points" values="([^;]+);([^"]+)" dur="3s" repeatCount="1"><\/animate>/,
  '<animate attributeName="points" values="$1;$2;$2;$1" keyTimes="0;0.25;0.78;1" dur="5.5s" repeatCount="indefinite"></animate>'
);

// 4. Widen the middle isometric walkway sideways (w=19..25, d=7..10 -> 7x4 slate terrace for desk & laptop!)
const bayTiles = [];
for (let w = 19; w <= 25; w++) {
  for (let d = 7; d <= 10; d++) {
    const tx = (140 + (w - d) * 20).toFixed(2).replace(/\.00$/, '');
    const ty = (154.18 + (w + d) * 11.547).toFixed(2);
    bayTiles.push(
      `<g transform="translate(${tx} ${ty})"><rect stroke="none" x="0" y="0" width="18" height="18" transform="skewY(-30) skewX(40.89) scale(1 1.15)" class="cont-top-0"></rect><rect stroke="none" x="0" y="0" width="18" height="2.6" transform="skewY(30) scale(1 1.15)" class="cont-left-0"></rect><rect stroke="none" x="0" y="0" width="18" height="2.6" transform="translate(18 10.39) skewY(-30) scale(1 1.15)" class="cont-right-0"></rect></g>`
    );
  }
}

// Insert widened side terrace inside isometric grid <g> right before radar
svg = svg.replace('</g></g><g transform="translate(980', `</g>${bayTiles.join('')}</g><g transform="translate(980`);

// 5. Build exact SMIL parabolic jump path & pose animations for The Quiet Architect on ALL green blocks (shortest -> tallest)
const pStool = pStoolPre;
const pDesk = tileCenter(22.4, 7.6, 0);
const pBayOut = pBayOutPre;
const hopPoints = hopRoute.map(posOrTile);

const LOOP_DUR = 28; // seconds for smooth climb across all 54+ blocks & return

// Build synchronized timeline keyframes for body position, surface shadow, facing, legs, arms & sit offset
const archVals = [];
const shadVals = [];
const archTimes = [];

const flipVals = [];
const flipTimes = [];

const sitVals = [];
const sitTimes = [];

const legF = [];
const legB = [];
const legT = [];

const armF = [];
const armB = [];
const armT = [];

const headR = [];
const headT = [];

const shadRx = [];
const shadOp = [];
const shadT = [];

function pushPoint(pt, shadPt, t) {
  archVals.push(`${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  shadVals.push(`${shadPt.x.toFixed(1)} ${shadPt.y.toFixed(1)}`);
  archTimes.push(t.toFixed(4));
}

function addSitSegment(pt, t0, t1, strokes = 4) {
  pushPoint(pt, pt, t0);
  pushPoint(pt, pt, t1);

  flipVals.push('1 1', '1 1');
  flipTimes.push(t0.toFixed(4), t1.toFixed(4));

  sitVals.push('0 11', '0 11');
  sitTimes.push(t0.toFixed(4), t1.toFixed(4));

  legF.push('-54 0 0', '-54 0 0');
  legB.push('-48 0 0', '-48 0 0');
  legT.push(t0.toFixed(4), t1.toFixed(4));

  headR.push('8 0 8', '6 0 8', '9 0 8', '8 0 8');
  headT.push(
    t0.toFixed(4),
    (t0 + (t1 - t0) * 0.35).toFixed(4),
    (t0 + (t1 - t0) * 0.7).toFixed(4),
    t1.toFixed(4)
  );

  for (let i = 0; i <= strokes; i++) {
    const tf = (t0 + ((t1 - t0) * i) / strokes).toFixed(4);
    armF.push(i % 2 === 0 ? '-66 0 0' : '-54 0 0');
    armB.push(i % 2 === 0 ? '-56 0 0' : '-68 0 0');
    armT.push(tf);
  }

  shadRx.push('13', '13');
  shadOp.push('0.45', '0.45');
  shadT.push(t0.toFixed(4), t1.toFixed(4));
}

function addMoveSegment(a, b, mode, arcPx, t0, t1, steps = 4) {
  const dir = b.x >= a.x - 1 ? 1 : -1;
  flipVals.push(`${dir} 1`, `${dir} 1`);
  flipTimes.push(t0.toFixed(4), (t1 - 0.002).toFixed(4));

  const sitStart = mode === 'walk-out' ? '0 11' : '0 0';
  const sitEnd = mode === 'walk-in' ? '0 11' : '0 0';
  sitVals.push(sitStart, sitEnd);
  sitTimes.push(t0.toFixed(4), t1.toFixed(4));

  for (let i = 1; i <= steps; i++) {
    const p = i / steps;
    const tf = t0 + (t1 - t0) * p;
    const isHop = mode === 'hop';
    const bob = isHop ? 4 * p * (1 - p) * arcPx : Math.abs(Math.sin(p * Math.PI * 2)) * 4;
    const x = a.x + (b.x - a.x) * p;
    const ySurf = a.y + (b.y - a.y) * p;
    pushPoint({ x, y: ySurf - bob }, { x, y: ySurf }, tf);
  }

  const tMid = (t0 + t1) / 2;
  if (mode === 'hop') {
    legF.push('-18 0 0', '28 0 0', '-20 0 0');
    legB.push('18 0 0', '-34 0 0', '16 0 0');
    legT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    armF.push('-24 0 0', '-142 0 0', '18 0 0');
    armB.push('20 0 0', '-132 0 0', '-22 0 0');
    armT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    headR.push('-4 0 8', '-10 0 8', '6 0 8');
    headT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    shadRx.push('14', '8', '14');
    shadOp.push('0.45', '0.18', '0.45');
    shadT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));
  } else {
    // Normal playful walk / skip
    legF.push('-24 0 0', '22 0 0', '-20 0 0');
    legB.push('22 0 0', '-24 0 0', '18 0 0');
    legT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    armF.push('22 0 0', '-24 0 0', '18 0 0');
    armB.push('-22 0 0', '24 0 0', '-18 0 0');
    armT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    headR.push('2 0 8', '-3 0 8', '2 0 8');
    headT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));

    shadRx.push('13', '11', '13');
    shadOp.push('0.45', '0.35', '0.45');
    shadT.push(t0.toFixed(4), tMid.toFixed(4), t1.toFixed(4));
  }
}

function addLandHold(pt, t0, t1, dir = 1) {
  pushPoint(pt, pt, t0);
  pushPoint(pt, pt, t1);

  flipVals.push(`${dir} 1`, `${dir} 1`);
  flipTimes.push(t0.toFixed(4), t1.toFixed(4));

  sitVals.push('0 3', '0 0');
  sitTimes.push(t0.toFixed(4), t1.toFixed(4));

  legF.push('-12 0 0', '0 0 0');
  legB.push('12 0 0', '0 0 0');
  legT.push(t0.toFixed(4), t1.toFixed(4));

  armF.push('-24 0 0', '-10 0 0');
  armB.push('18 0 0', '10 0 0');
  armT.push(t0.toFixed(4), t1.toFixed(4));

  headR.push('6 0 8', '0 0 8');
  headT.push(t0.toFixed(4), t1.toFixed(4));

  shadRx.push('15', '13');
  shadOp.push('0.48', '0.45');
  shadT.push(t0.toFixed(4), t1.toFixed(4));
}

addSitSegment(pStool, 0.0, 0.055, 4);
addMoveSegment(pStool, pBayOut, 'walk-out', 10, 0.055, 0.085, 3);

// Continuous shortest -> tallest staircase hops across every green contribution block
const hopStart = 0.085;
const hopEnd = 0.885;
const hopSpan = (hopEnd - hopStart) / hopPoints.length;
let currPt = pBayOut;
for (let k = 0; k < hopPoints.length; k++) {
  const nextPt = hopPoints[k];
  const t0 = hopStart + k * hopSpan;
  const t1 = hopStart + (k + 1) * hopSpan;
  const dist = Math.hypot(nextPt.x - currPt.x, nextPt.y - currPt.y);
  const arcPx = Math.min(48, Math.max(20, 18 + dist * 0.07));
  addMoveSegment(currPt, nextPt, 'hop', arcPx, t0, t1, 3);
  currPt = nextPt;
}

// Celebratory victory bounce on top of the tallest block, then return to desk!
const pPeak = hopPoints[hopPoints.length - 1];
addLandHold(pPeak, 0.885, 0.898, 1);
addMoveSegment(pPeak, pPeak, 'hop', 38, 0.898, 0.922, 3);
addMoveSegment(pPeak, pBayOut, 'hop', 60, 0.922, 0.96, 5);
addMoveSegment(pBayOut, pStool, 'walk-in', 10, 0.96, 0.98, 3);
addSitSegment(pStool, 0.98, 1.0, 2);

function sanitizeSMIL(vals, times) {
  const outV = [];
  const outT = [];
  let prevT = -1;
  for (let i = 0; i < vals.length; i++) {
    let t = Math.max(0, Math.min(1, parseFloat(times[i])));
    if (i === 0) t = 0;
    if (i === vals.length - 1) t = 1;
    if (t <= prevT) {
      if (outV[outV.length - 1] === vals[i] && i < vals.length - 1) continue;
      t = Math.min(1, prevT + 0.0005);
    }
    outV.push(vals[i]);
    outT.push(Number(t.toFixed(4)));
    prevT = t;
  }
  outT[outT.length - 1] = 1;
  return { values: outV.join(';'), keyTimes: outT.join(';') };
}

const smilPos = sanitizeSMIL(archVals, archTimes);
const smilShad = sanitizeSMIL(shadVals, archTimes);
const smilFlip = sanitizeSMIL(flipVals, flipTimes);
const smilSit = sanitizeSMIL(sitVals, sitTimes);
const smilLegB = sanitizeSMIL(legB, legT);
const smilLegF = sanitizeSMIL(legF, legT);
const smilArmB = sanitizeSMIL(armB, armT);
const smilArmF = sanitizeSMIL(armF, armT);
const smilHead = sanitizeSMIL(headR, headT);
const smilShadRx = sanitizeSMIL(shadRx, shadT);
const smilShadOp = sanitizeSMIL(shadOp, shadT);

// Desk & Stool isometric SVG anchored at pDesk (right of pStool, facing seated architect!) & pStool
const stagePropsSvg = `
<!-- Widened Side Terrace: Desk, Stool & Glowing Laptop -->
<g transform="translate(${pDesk.x}, ${pDesk.y})">
  <!-- Floor cast shadow under desk -->
  <polygon points="-24,6 6,-11 32,4 2,21" fill="#090A0D" opacity="0.55" />
  <!-- Desk legs -->
  <line x1="-18" y1="2" x2="-18" y2="-18" stroke="#2D313B" stroke-width="2.6" />
  <line x1="26" y1="2" x2="26" y2="-18" stroke="#2D313B" stroke-width="2.6" />
  <line x1="4" y1="14" x2="4" y2="-6" stroke="#3B404D" stroke-width="2.8" />
  <line x1="4" y1="-10" x2="4" y2="-30" stroke="#272B33" stroke-width="2.4" />
  <!-- Isometric Desk Surface -->
  <polygon points="-22,-18 4,-32 30,-17 4,-3" fill="#323642" stroke="#4B5263" stroke-width="1" />
  <polygon points="-22,-18 4,-3 4,1 -22,-14" fill="#23262F" />
  <polygon points="4,-3 30,-17 30,-13 4,1" fill="#1B1E26" />
  <!-- Brushed Silver Laptop facing left-down toward seated developer -->
  <g transform="translate(-1, -19)">
    <polygon points="-10,2 2,-5 12,1 0,8" fill="#9CA3AF" stroke="#6B7280" stroke-width="0.6" />
    <!-- Tilted Glowing Screen along back-right edge facing the developer on stool -->
    <polygon points="2,-5 2,-23 12,-17 12,1" fill="#111827" stroke="#9CA3AF" stroke-width="1.2" />
    <line x1="4" y1="-17" x2="10" y2="-13.5" stroke="#39D353" stroke-width="1.6" />
    <line x1="4" y1="-13" x2="9" y2="-10" stroke="#38BDF8" stroke-width="1.5" />
    <line x1="4" y1="-9" x2="11" y2="-5" stroke="#FACC15" stroke-width="1.4" />
  </g>
</g>
<!-- Stool directly in front-left of desk -->
<g transform="translate(${pStool.x}, ${pStool.y})">
  <ellipse cx="0" cy="2" rx="11" ry="6" fill="#090A0D" opacity="0.55" />
  <ellipse cx="0" cy="0" rx="8" ry="4.5" fill="#262A33" stroke="#3E4452" stroke-width="0.8" />
  <line x1="0" y1="0" x2="0" y2="-14" stroke="#2F3440" stroke-width="3" />
  <ellipse cx="0" cy="-15" rx="10" ry="5.5" fill="#2E323D" stroke="#4B5263" stroke-width="1" />
</g>

<!-- Real-time Dynamic Surface Shadow for The Quiet Architect -->
<g>
  <animateTransform attributeName="transform" type="translate" values="${smilShad.values}" keyTimes="${smilShad.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
  <ellipse cx="0" cy="1" rx="13" ry="7" fill="#050608" opacity="0.45">
    <animate attributeName="rx" values="${smilShadRx.values}" keyTimes="${smilShadRx.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
    <animate attributeName="opacity" values="${smilShadOp.values}" keyTimes="${smilShadOp.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
  </ellipse>
</g>

<!-- Articulated Vector Rig: The Quiet Architect (exact outfit, glasses & playful hop/walk/typing animations) -->
<g>
  <animateTransform attributeName="transform" type="translate" values="${smilPos.values}" keyTimes="${smilPos.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />

  <g>
    <animateTransform attributeName="transform" type="scale" calcMode="discrete" values="${smilFlip.values}" keyTimes="${smilFlip.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />

    <g>
      <animateTransform attributeName="transform" type="translate" values="${smilSit.values}" keyTimes="${smilSit.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />

      <!-- Back Leg + Shoe -->
      <g transform="translate(3, -32)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="${smilLegB.values}" keyTimes="${smilLegB.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
          <rect x="-4" y="0" width="8" height="26" rx="3.5" fill="#2D3036" />
          <rect x="-4.2" y="22" width="8.4" height="3.5" rx="1.5" fill="#4B4E55" />
          <ellipse cx="1.5" cy="29" rx="6.5" ry="3.2" fill="#0B0B0D" />
        </g>
      </g>

      <!-- Front Leg + Rolled Cuff + Loafer -->
      <g transform="translate(-3, -32)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="${smilLegF.values}" keyTimes="${smilLegF.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
          <rect x="-4.2" y="0" width="8.5" height="26" rx="3.5" fill="#3A3D42" />
          <rect x="-4.4" y="22" width="8.8" height="3.6" rx="1.5" fill="#4B4E55" />
          <ellipse cx="2" cy="29" rx="6.8" ry="3.4" fill="#0C0C0D" />
        </g>
      </g>

      <!-- Back Arm -->
      <g transform="translate(5, -57)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="${smilArmB.values}" keyTimes="${smilArmB.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
          <rect x="-3.5" y="0" width="7" height="12" rx="3" fill="#1D1D21" stroke="#32363E" stroke-width="0.6" />
          <rect x="-2.8" y="10" width="5.6" height="12" rx="2.5" fill="#D2A07E" />
          <circle cx="0" cy="23" r="3" fill="#D2A07E" />
        </g>
      </g>

      <!-- Torso: Black Knit Polo with V-Neck Detail -->
      <g transform="translate(0, -47)">
        <path d="M-11 -14 C-11 -16, 11 -16, 11 -14 L9 15 C9 17, -9 17, -9 15 Z" fill="#1D1D21" stroke="#343842" stroke-width="0.9" />
        <polygon points="-4,-15 4,-15 0,-7" fill="#D2A07E" />
        <path d="M-6 -15 L0 -8 L6 -15" fill="none" stroke="#2D313B" stroke-width="1.5" />
      </g>

      <!-- Head, Hair Quiff, Green-Tinted Glasses & Smile -->
      <g transform="translate(0, -72)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="${smilHead.values}" keyTimes="${smilHead.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
          <rect x="-3.2" y="4" width="6.4" height="7" rx="2" fill="#C48F6E" />
          <ellipse cx="0" cy="-2" rx="10.5" ry="11.5" fill="#D2A07E" />
          <path d="M-11 -3 C-12 -14, -4 -18, 4 -16 C10 -14, 12 -9, 11 -2 C9 -8, 4 -10, -2 -9 C-7 -8, -9 -6, -11 -3 Z" fill="#0B0B0C" />
          <ellipse cx="3" cy="-13" rx="6.5" ry="3.8" fill="#0B0B0C" />
          <g transform="translate(3.5, -2.5)">
            <rect x="-7.5" y="-3" width="6.5" height="5" rx="1.5" fill="#39D353" fill-opacity="0.32" stroke="#09090B" stroke-width="1.3" />
            <rect x="0.5" y="-3" width="6.5" height="5" rx="1.5" fill="#39D353" fill-opacity="0.32" stroke="#09090B" stroke-width="1.3" />
            <line x1="-1" y1="-0.8" x2="0.5" y2="-0.8" stroke="#09090B" stroke-width="1.2" />
            <line x1="-11" y1="-1" x2="-7.5" y2="-1" stroke="#09090B" stroke-width="1" />
          </g>
          <path d="M2 4.5 Q4.5 6.2 7 4.5" stroke="#8A4F43" stroke-width="1.1" stroke-linecap="round" fill="none" />
        </g>
      </g>

      <!-- Front Arm -->
      <g transform="translate(-5, -57)">
        <g>
          <animateTransform attributeName="transform" type="rotate" values="${smilArmF.values}" keyTimes="${smilArmF.keyTimes}" dur="${LOOP_DUR}s" repeatCount="indefinite" />
          <rect x="-3.8" y="0" width="7.6" height="12.5" rx="3.2" fill="#1D1D21" stroke="#343842" stroke-width="0.7" />
          <rect x="-2.8" y="10.5" width="5.6" height="12" rx="2.5" fill="#D2A07E" />
          <circle cx="0" cy="23.5" r="3" fill="#D2A07E" />
        </g>
      </g>
    </g>
  </g>
</g>
`;

// 6. Build crisp discrete typing steps for Octocat header (monospace advance = 0.6 * font-size)
const TYPE_DUR = 7;

function buildDiscreteSteps(text, startFrac, stepFrac, charW, endPauseFrac, initialChars = 0) {
  const vals = [];
  const times = [];
  if (startFrac > 0) {
    vals.push(Number((initialChars * charW).toFixed(1)));
    times.push(0);
  }
  for (let i = Math.max(1, initialChars + 1); i <= text.length; i++) {
    vals.push(Number((i * charW).toFixed(1)));
    times.push(Number((startFrac + (i - (initialChars + 1)) * stepFrac).toFixed(4)));
  }
  vals.push(Number((text.length * charW).toFixed(1)));
  times.push(Number(endPauseFrac.toFixed(4)));
  vals.push(Number((initialChars * charW).toFixed(1)));
  times.push(1);
  return {
    widths: vals.join(';'),
    xs: vals.map((w) => Number((w + 2).toFixed(1))).join(';'),
    keyTimes: times.join(';'),
  };
}

const mainText = 'github';
const mainSteps = buildDiscreteSteps(mainText, 0.03, 0.026, 22.8, 0.96, 1);

const subText = '> 3D Contribution Activity';
const subSteps = buildDiscreteSteps(subText, 0.17, 0.013, 9.0, 0.96, 0);

const octocatAnimatedHeader = `
<defs>
  <radialGradient id="octocatGlow" cx="50%" cy="52%" r="50%">
    <stop offset="0%" stop-color="#7DD3FC" stop-opacity="0.20" />
    <stop offset="68%" stop-color="#3F3F46" stop-opacity="0.08" />
    <stop offset="100%" stop-color="#151515" stop-opacity="0" />
  </radialGradient>
  <clipPath id="typeClipMain">
    <rect x="0" y="0" width="0" height="46">
      <animate attributeName="width" calcMode="discrete" values="${mainSteps.widths}" keyTimes="${mainSteps.keyTimes}" dur="${TYPE_DUR}s" repeatCount="indefinite" />
    </rect>
  </clipPath>
  <clipPath id="typeClipSub">
    <rect x="0" y="0" width="0" height="24">
      <animate attributeName="width" calcMode="discrete" values="${subSteps.widths}" keyTimes="${subSteps.keyTimes}" dur="${TYPE_DUR}s" repeatCount="indefinite" />
    </rect>
  </clipPath>
</defs>

<g transform="translate(28, 16)">
  <g transform="translate(0, 0) scale(1.06)">
    <circle cx="74" cy="64" r="64" fill="url(#octocatGlow)" />
    <g transform="translate(74, 112)">
      <ellipse cx="0" cy="0" rx="44" ry="12.5" fill="#8AE0FF">
        <animate attributeName="rx" values="42;48;42" dur="2.2s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="-14" cy="-1" rx="8" ry="3.2" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="-2" cy="1" rx="7" ry="3.5" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="10" cy="1" rx="7" ry="3.5" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="22" cy="-1" rx="8" ry="3.2" fill="#52C5F4" opacity="0.7" />
    </g>
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-14 53 84; 18 53 84; -14 53 84" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="1.6s" repeatCount="indefinite" />
      <path d="M55 83 C41 85, 31 79, 24 67 C22 64, 18 65, 19 69 C25 83, 38 91, 55 90 Z" fill="#1F2328" stroke="#52525B" stroke-width="1.2" />
      <circle cx="24" cy="70" r="1.4" fill="#67D4FC" />
      <circle cx="29" cy="76" r="1.5" fill="#67D4FC" />
      <circle cx="36" cy="81" r="1.5" fill="#67D4FC" />
      <path d="M18 74 C16 78, 16 80, 18 81 C20 80, 20 78, 18 74 Z" fill="#67D4FC">
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 5; 0 0" dur="1.3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.4;1" dur="1.3s" repeatCount="indefinite" />
      </path>
    </g>
    <g fill="#1F2328" stroke="#52525B" stroke-width="1.1">
      <path d="M58 85 C54 96, 51 107, 57 112 C60 113, 62 110, 61 105 C60 98, 62 91, 65 86 Z" />
      <path d="M68 86 C67 98, 66 108, 70 113 C73 114, 74 111, 74 106 C74 98, 74 91, 74 86 Z" />
      <path d="M77 86 C77 98, 77 107, 81 113 C84 114, 86 111, 85 106 C84 98, 83 91, 82 86 Z" />
      <path d="M84 85 C88 96, 92 106, 96 111 C99 112, 100 109, 98 104 C95 97, 92 90, 89 83 Z" />
      <rect x="57" y="72" width="34" height="18" rx="8" stroke="none" />
    </g>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0; 0 -5.5; 0 0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="2.2s" repeatCount="indefinite" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4 74 56; 4 74 56; -4 74 56" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="2.8s" repeatCount="indefinite" />
        <g stroke="#A1A1AA" stroke-width="1.2" stroke-linecap="round" fill="none">
          <path d="M38 56 Q24 55 11 58">
            <animate attributeName="d" values="M38 56 Q24 55 11 58; M38 56 Q24 53 11 55; M38 56 Q24 55 11 58" dur="2.8s" repeatCount="indefinite" />
          </path>
          <path d="M38 61 Q24 61 11 65">
            <animate attributeName="d" values="M38 61 Q24 61 11 65; M38 61 Q24 60 11 62; M38 61 Q24 61 11 65" dur="2.8s" repeatCount="indefinite" />
          </path>
          <path d="M110 56 Q124 55 137 58">
            <animate attributeName="d" values="M110 56 Q124 55 137 58; M110 56 Q124 53 137 55; M110 56 Q124 55 137 58" dur="2.8s" repeatCount="indefinite" />
          </path>
          <path d="M110 61 Q124 61 137 65">
            <animate attributeName="d" values="M110 61 Q124 61 137 65; M110 61 Q124 60 137 62; M110 61 Q124 61 137 65" dur="2.8s" repeatCount="indefinite" />
          </path>
        </g>
        <path d="M41 34 C40 23, 44 17, 46 16 C49 16, 56 21, 61 25 C69 23, 79 23, 87 25 C92 21, 99 16, 102 16 C104 17, 108 23, 107 34 C112 41, 114 49, 113 57 C112 69, 101 77, 74 77 C47 77, 36 69, 35 57 C34 49, 36 41, 41 34 Z" fill="#1F2328" stroke="#52525B" stroke-width="1.5" />
        <rect x="46" y="40" width="56" height="33" rx="16" fill="#F5CCB4" />
        <g transform="translate(61, 54)">
          <g>
            <animateTransform attributeName="transform" type="scale" values="1 1; 1 1; 1 0.08; 1 1; 1 1" keyTimes="0;0.88;0.92;0.96;1" dur="4s" repeatCount="indefinite" />
            <ellipse cx="0" cy="0" rx="6.2" ry="8.2" fill="#FFFFFF" />
            <ellipse cx="0" cy="0" rx="4.0" ry="5.6" fill="#9D5B4B" />
            <circle cx="-1.3" cy="-2" r="1.2" fill="#FFFFFF" opacity="0.85" />
          </g>
        </g>
        <g transform="translate(87, 54)">
          <g>
            <animateTransform attributeName="transform" type="scale" values="1 1; 1 1; 1 0.08; 1 1; 1 1" keyTimes="0;0.88;0.92;0.96;1" dur="4s" repeatCount="indefinite" />
            <ellipse cx="0" cy="0" rx="6.2" ry="8.2" fill="#FFFFFF" />
            <ellipse cx="0" cy="0" rx="4.0" ry="5.6" fill="#9D5B4B" />
            <circle cx="-1.3" cy="-2" r="1.2" fill="#FFFFFF" opacity="0.85" />
          </g>
        </g>
        <circle cx="74" cy="61.5" r="1.9" fill="#9D5B4B" />
        <path d="M70.5 64.5 Q74 68.5 77.5 64.5" stroke="#9D5B4B" stroke-width="1.6" stroke-linecap="round" fill="none" />
      </g>
    </g>
  </g>
  <g transform="translate(170, 34)">
    <g clip-path="url(#typeClipMain)">
      <text x="0" y="34" fill="#FAFAFA" font-size="38" font-weight="700" font-family="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">github</text>
    </g>
    <rect x="0" y="7" width="3" height="32" rx="1.5" fill="#FAFAFA">
      <animate attributeName="x" calcMode="discrete" values="${mainSteps.xs}" keyTimes="${mainSteps.keyTimes}" dur="${TYPE_DUR}s" repeatCount="indefinite" />
      <animate attributeName="opacity" calcMode="discrete" values="1;0;1;0;0" keyTimes="0;0.04;0.08;0.16;0.97" dur="${TYPE_DUR}s" repeatCount="indefinite" />
    </rect>
    <g transform="translate(0, 50)">
      <g clip-path="url(#typeClipSub)">
        <text x="0" y="17" fill="#A1A1AA" font-size="15" font-weight="600" font-family="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">&gt; 3D Contribution Activity</text>
      </g>
      <rect x="0" y="3" width="2.2" height="17" rx="1" fill="#E4E4E7" opacity="0">
        <animate attributeName="x" calcMode="discrete" values="${subSteps.xs}" keyTimes="${subSteps.keyTimes}" dur="${TYPE_DUR}s" repeatCount="indefinite" />
        <animate attributeName="opacity" calcMode="discrete" values="0;1;1;0;1;0;1;0;1;0;0" keyTimes="0;0.16;0.52;0.58;0.64;0.70;0.76;0.82;0.88;0.94;0.97" dur="${TYPE_DUR}s" repeatCount="indefinite" />
      </rect>
    </g>
  </g>
</g>
`;

svg = svg.replace('</svg>', `${stagePropsSvg}\n${octocatAnimatedHeader}\n</svg>`);

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, svg, 'utf8');
console.log(`Enhanced real-time 3D SVG written to ${OUTPUT} (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB, bars=${barIdx})`);
