import fs from 'node:fs';
import path from 'node:path';

const marqueePath = path.resolve('assets/components/tech-marquee.svg');
const outPath = path.resolve('assets/components/stack-playground-v2.svg');
const marqueeSvg = fs.readFileSync(marqueePath, 'utf8');

// Extract unique { label, pathD, fill } from tech-marquee.svg (strip purple -> crisp cyan)
const iconMap = new Map();
const pillRegex =
  /<g class="pill"[^>]*>[\s\S]*?<g transform="translate\(13, 11\) scale\(0\.75\)">\s*([\s\S]*?)\s*<\/g>\s*<text[^>]*>([^<]+)<\/text>/g;
let m;
while ((m = pillRegex.exec(marqueeSvg)) !== null) {
  const inner = m[1].trim();
  const label = m[2].trim();
  if (!iconMap.has(label)) {
    const dMatch = inner.match(/d="([^"]+)"/);
    const fillMatch = inner.match(/fill="([^"]+)"/);
    let color = fillMatch ? fillMatch[1] : '#E4E4E7';
    if (color.toUpperCase() === '#A78BFA') color = '#38BDF8';
    if (dMatch) {
      iconMap.set(label, { label, d: dMatch[1], color });
    }
  }
}

// No purple anywhere; all items participate in staggered roam -> pause-at-home cycles
const CATEGORIES = [
  {
    title: 'Languages & Core Web',
    x: 16,
    y: 16,
    w: 438,
    h: 124,
    accent: '#38BDF8',
    items: ['TypeScript', 'JavaScript', 'Go', 'PHP', 'HTML5', 'CSS3'],
  },
  {
    title: 'Backend & APIs',
    x: 466,
    y: 16,
    w: 438,
    h: 124,
    accent: '#34D399',
    items: ['Node.js', 'Express.js', 'Hono', 'Laravel'],
  },
  {
    title: 'Frontend & Mobile',
    x: 16,
    y: 152,
    w: 888,
    h: 118,
    accent: '#22D3EE',
    items: ['React', 'Next.js', 'Vue.js', 'Astro', 'Tailwind CSS', 'React Native', 'Expo', 'Flutter'],
  },
  {
    title: 'Databases & ORMs',
    x: 16,
    y: 282,
    w: 438,
    h: 130,
    accent: '#60A5FA',
    items: ['PostgreSQL', 'MySQL', 'Prisma', 'Supabase'],
  },
  {
    title: 'Cloud, Hosting & Dev Tools',
    x: 466,
    y: 282,
    w: 438,
    h: 130,
    accent: '#FB923C',
    items: ['Vercel', 'Netlify', 'Cloudflare', 'Docker', 'Git', 'GitHub', 'Figma', 'VS Code'],
  },
];

function layoutCategory(cat) {
  const padX = 16;
  const startY = 44;
  const pillH = 30;
  const gapX = 8;
  const gapY = 8;
  const maxW = cat.w - padX * 2;
  let cx = 0;
  let cy = startY;
  const placed = [];

  for (const name of cat.items) {
    const icon = iconMap.get(name) || { label: name, d: '', color: '#E4E4E7' };
    const pillW = Math.max(66, Math.round(34 + name.length * 7.2));
    if (cx > 0 && cx + pillW > maxW) {
      cx = 0;
      cy += pillH + gapY;
    }
    placed.push({
      ...icon,
      px: cat.x + padX + cx,
      py: cat.y + cy,
      pw: pillW,
      ph: pillH,
    });
    cx += pillW + gapX;
  }
  return placed;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let boxesSvg = '';
let ghostSvg = '';
let trailsSvg = '';
let roamersSvg = '';

// Cycle: 12s total -> 4.3s roaming (0 -> 0.36), then 7.7s cleanly parked & resting at home (0.36 -> 1)
const CYCLE_DUR = 12;

CATEGORIES.forEach((cat, ci) => {
  const perim = Math.round(2 * (cat.w + cat.h) - 20);
  const seg = 110;
  const gap = perim - seg;
  boxesSvg += `
  <g>
    <rect x="${cat.x}" y="${cat.y + 3}" width="${cat.w}" height="${cat.h}" rx="12" fill="#07080B" opacity="0.7" />
    <rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="url(#cardSurf)" stroke="#27272A" stroke-width="1.2" />
    <rect x="${cat.x + 1}" y="${cat.y + 1}" width="${cat.w - 2}" height="${cat.h - 2}" rx="11" fill="none" stroke="#FFFFFF" stroke-opacity="0.05" />
    <rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="none" stroke="${cat.accent}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="${seg} ${gap}" opacity="0.85" filter="url(#spGlow)">
      <animate attributeName="stroke-dashoffset" from="${-ci * 180}" to="${-perim - ci * 180}" dur="${4.5 + ci * 0.4}s" repeatCount="indefinite" />
    </rect>
    <circle cx="${cat.x + 18}" cy="${cat.y + 22}" r="3.2" fill="${cat.accent}" filter="url(#spGlow)">
      <animate attributeName="opacity" values="0.45;1;0.45" dur="2.2s" begin="${ci * 0.35}s" repeatCount="indefinite" />
    </circle>
    <text x="${cat.x + 28}" y="${cat.y + 26}" fill="#FAFAFA" font-size="13" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">${esc(cat.title)}</text>
  </g>`;

  const placed = layoutCategory(cat);
  const stepDelay = CYCLE_DUR / Math.max(1, placed.length);

  placed.forEach((p, idx) => {
    // Subtle dashed home slot underneath every logo
    ghostSvg += `
    <g transform="translate(${p.px}, ${p.py})">
      <rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#101218" stroke="${p.color}" stroke-opacity="0.22" stroke-dasharray="3 3" stroke-width="1" />
    </g>`;

    const minX = cat.x + 10 - p.px;
    const maxX = cat.x + cat.w - p.pw - 10 - p.px;
    const minY = cat.y + 36 - p.py;
    const maxY = cat.y + cat.h - p.ph - 8 - p.py;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    // Vary excursion direction so neighboring pills cruise smoothly across their box cleanly
    const dirX = idx % 2 === 0 ? 1 : -1;
    const dirY = (idx + ci) % 2 === 0 ? 1 : -1;
    const spanX = Math.max(120, Math.min(260, cat.w * 0.45));
    const targetX = clamp(dirX * spanX, minX, maxX);
    const farX = Math.abs(targetX) < 55 ? clamp(-dirX * spanX, minX, maxX) : targetX;
    const targetY = clamp(dirY * 46, minY, maxY);
    const midY = Math.abs(targetY) < 16 ? clamp(-dirY * 42, minY, maxY) : targetY;

    const pathStr = `M 0 0 C ${(farX * 0.55).toFixed(1)} 0, ${(farX * 0.7).toFixed(1)} ${midY.toFixed(1)}, ${farX.toFixed(1)} ${midY.toFixed(1)} C ${farX.toFixed(1)} ${(-midY * 0.35).toFixed(1)}, ${(farX * 0.3).toFixed(1)} ${(-midY * 0.35).toFixed(1)}, 0 0`;
    const pathId = `roam_${ci}_${idx}`;
    const cx = (p.px + p.pw / 2).toFixed(1);
    const cy = (p.py + p.ph / 2).toFixed(1);
    const beginSec = (idx * stepDelay + ci * 0.35).toFixed(2);
    const durStr = `${CYCLE_DUR}s`;

    // Trail & sparks only glow while this pill is roaming (0 -> 0.36 of cycle), invisible when parked (0.36 -> 1)
    trailsSvg += `
    <g transform="translate(${cx}, ${cy})">
      <path id="${pathId}" d="${pathStr}" fill="none" stroke="none" />
      <path d="${pathStr}" fill="none" stroke="${p.color}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="48 620" opacity="0" filter="url(#spGlow)">
        <animate attributeName="stroke-dashoffset" values="48;-620;-620" keyTimes="0;0.36;1" dur="${durStr}" begin="${beginSec}s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0.85;0.85;0;0" keyTimes="0;0.04;0.32;0.37;1" dur="${durStr}" begin="${beginSec}s" repeatCount="indefinite" />
      </path>
    </g>`;

    roamersSvg += `
    <g transform="translate(${p.px}, ${p.py})">
      <!-- Trailing orb 2 (only visible while moving) -->
      <circle cx="${p.pw / 2}" cy="${p.ph / 2}" r="3.2" fill="${p.color}" opacity="0" filter="url(#spGlow)">
        <animateMotion dur="${durStr}" begin="${beginSec}s" keyPoints="0;0;1;1" keyTimes="0;0.02;0.38;1" calcMode="linear" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
        <animate attributeName="opacity" values="0;0.45;0.45;0;0" keyTimes="0;0.05;0.34;0.39;1" dur="${durStr}" begin="${beginSec}s" repeatCount="indefinite" />
      </circle>
      <!-- Trailing orb 1 (only visible while moving) -->
      <circle cx="${p.pw / 2}" cy="${p.ph / 2}" r="4.6" fill="${p.color}" opacity="0" filter="url(#spGlow)">
        <animateMotion dur="${durStr}" begin="${beginSec}s" keyPoints="0;0;1;1" keyTimes="0;0.01;0.37;1" calcMode="linear" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
        <animate attributeName="opacity" values="0;0.65;0.65;0;0" keyTimes="0;0.04;0.33;0.38;1" dur="${durStr}" begin="${beginSec}s" repeatCount="indefinite" />
      </circle>
      <!-- Actual 3D Logo Pill: roams cleanly then rests parked at home! -->
      <g filter="url(#pill3D)">
        <animateMotion dur="${durStr}" begin="${beginSec}s" keyPoints="0;1;1" keyTimes="0;0.36;1" calcMode="linear" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
        <rect x="0" y="2" width="${p.pw}" height="${p.ph}" rx="8" fill="#050609" opacity="0.82" />
        <rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#181B25" stroke="#2F3545" stroke-width="1.15">
          <animate attributeName="stroke" values="${p.color};${p.color};#2F3545;#2F3545" keyTimes="0;0.36;0.40;1" dur="${durStr}" begin="${beginSec}s" repeatCount="indefinite" />
        </rect>
        <rect x="1" y="1" width="${p.pw - 2}" height="1" fill="#FFFFFF" fill-opacity="0.14" />
        <g transform="translate(9, 7) scale(0.66)">
          <path d="${p.d}" fill="${p.color}" />
        </g>
        <text x="29" y="19.5" fill="#FAFAFA" font-size="11.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">${esc(p.label)}</text>
      </g>
    </g>`;
  });
});

const outSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 428" width="920" height="428">
  <defs>
    <linearGradient id="boardBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0C10" />
      <stop offset="100%" stop-color="#11131A" />
    </linearGradient>
    <linearGradient id="cardSurf" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#171922" />
      <stop offset="100%" stop-color="#111218" />
    </linearGradient>
    <linearGradient id="outerSnake1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0" />
      <stop offset="55%" stop-color="#38BDF8" stop-opacity="1" />
      <stop offset="100%" stop-color="#34D399" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="outerSnake2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34D399" stop-opacity="0" />
      <stop offset="55%" stop-color="#34D399" stop-opacity="1" />
      <stop offset="100%" stop-color="#FB923C" stop-opacity="1" />
    </linearGradient>
    <filter id="spGlow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="2.4" result="b" />
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="pill3D" x="-20%" y="-25%" width="140%" height="160%">
      <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.7" />
    </filter>
  </defs>

  <rect x="2" y="2" width="916" height="424" rx="14" fill="url(#boardBg)" stroke="#27272A" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#outerSnake1)" stroke-width="2" stroke-linecap="round" stroke-dasharray="220 2440" filter="url(#spGlow)">
    <animate attributeName="stroke-dashoffset" from="0" to="-2660" dur="7s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#outerSnake2)" stroke-width="2" stroke-linecap="round" stroke-dasharray="220 2440" filter="url(#spGlow)">
    <animate attributeName="stroke-dashoffset" from="-1330" to="-3990" dur="7s" repeatCount="indefinite" />
  </rect>

  ${boxesSvg}
  ${ghostSvg}
  ${trailsSvg}
  ${roamersSvg}
</svg>`;

fs.writeFileSync(outPath, outSvg, 'utf8');
console.log(`Built stack-playground-v2.svg (${(Buffer.byteLength(outSvg) / 1024).toFixed(1)} KB, icons=${iconMap.size})`);
