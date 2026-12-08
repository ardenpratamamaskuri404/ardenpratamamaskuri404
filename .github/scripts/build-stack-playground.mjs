import fs from 'node:fs';
import path from 'node:path';

const marqueePath = path.resolve('assets/components/tech-marquee.svg');
const outPath = path.resolve('assets/components/stack-playground.svg');
const marqueeSvg = fs.readFileSync(marqueePath, 'utf8');

// Extract unique { label, pathD, fill } from tech-marquee.svg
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
    if (dMatch) {
      iconMap.set(label, {
        label,
        d: dMatch[1],
        color: fillMatch ? fillMatch[1] : '#E4E4E7',
      });
    }
  }
}

const CATEGORIES = [
  {
    title: 'Languages & Core Web',
    x: 16,
    y: 16,
    w: 438,
    h: 124,
    accent: '#38BDF8',
    items: ['TypeScript', 'JavaScript', 'Go', 'PHP', 'HTML5', 'CSS3'],
    roamers: [
      { idx: 0, dx: 260, dy: 52, dur: '6.5s', begin: '0s' },
      { idx: 2, dx: -165, dy: 48, dur: '7.2s', begin: '1.2s' },
    ],
  },
  {
    title: 'Backend & APIs',
    x: 466,
    y: 16,
    w: 438,
    h: 124,
    accent: '#34D399',
    items: ['Node.js', 'Express.js', 'Hono', 'Laravel'],
    roamers: [
      { idx: 0, dx: 255, dy: 46, dur: '6.8s', begin: '0.6s' },
      { idx: 3, dx: -190, dy: -42, dur: '7.5s', begin: '2.0s' },
    ],
  },
  {
    title: 'Frontend & Mobile',
    x: 16,
    y: 152,
    w: 888,
    h: 118,
    accent: '#A78BFA',
    items: ['React', 'Next.js', 'Vue.js', 'Astro', 'Tailwind CSS', 'React Native', 'Expo', 'Flutter'],
    roamers: [
      { idx: 0, dx: 480, dy: 38, dur: '8.0s', begin: '0.4s' },
      { idx: 2, dx: 260, dy: -36, dur: '7.4s', begin: '2.2s' },
      { idx: 7, dx: -440, dy: 36, dur: '8.4s', begin: '1.1s' },
    ],
  },
  {
    title: 'Databases & ORMs',
    x: 16,
    y: 282,
    w: 438,
    h: 130,
    accent: '#60A5FA',
    items: ['PostgreSQL', 'MySQL', 'Prisma', 'Supabase'],
    roamers: [
      { idx: 0, dx: 245, dy: 46, dur: '7.0s', begin: '0.8s' },
      { idx: 3, dx: -195, dy: -42, dur: '6.6s', begin: '2.4s' },
    ],
  },
  {
    title: 'Cloud, Hosting & Dev Tools',
    x: 466,
    y: 282,
    w: 438,
    h: 130,
    accent: '#FB923C',
    items: ['Vercel', 'Netlify', 'Cloudflare', 'Docker', 'Git', 'GitHub', 'Figma', 'VS Code'],
    roamers: [
      { idx: 3, dx: 210, dy: -48, dur: '7.6s', begin: '0.3s' },
      { idx: 6, dx: -225, dy: -46, dur: '7.0s', begin: '1.7s' },
    ],
  },
];

// Compute pill layout inside each category box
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
let pillsSvg = '';
let trailsSvg = '';
let roamerSvg = '';

CATEGORIES.forEach((cat, ci) => {
  const perim = Math.round(2 * (cat.w + cat.h) - 20);
  const seg = 110;
  const gap = perim - seg;
  boxesSvg += `
  <!-- Category Card: ${esc(cat.title)} -->
  <g>
    <rect x="${cat.x}" y="${cat.y + 3}" width="${cat.w}" height="${cat.h}" rx="12" fill="#07080B" opacity="0.7" />
    <rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="url(#cardSurf)" stroke="#27272A" stroke-width="1.2" />
    <rect x="${cat.x + 1}" y="${cat.y + 1}" width="${cat.w - 2}" height="${cat.h - 2}" rx="11" fill="none" stroke="#FFFFFF" stroke-opacity="0.05" />
    <!-- Animated corner/border neon light -->
    <rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="none" stroke="${cat.accent}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="${seg} ${gap}" opacity="0.85" filter="url(#spGlow)">
      <animate attributeName="stroke-dashoffset" from="${-ci * 180}" to="${-perim - ci * 180}" dur="${4.5 + ci * 0.4}s" repeatCount="indefinite" />
    </rect>
    <!-- Pulsing status LED + Category Title -->
    <circle cx="${cat.x + 18}" cy="${cat.y + 22}" r="3.2" fill="${cat.accent}" filter="url(#spGlow)">
      <animate attributeName="opacity" values="0.45;1;0.45" dur="2.2s" begin="${ci * 0.35}s" repeatCount="indefinite" />
    </circle>
    <text x="${cat.x + 28}" y="${cat.y + 26}" fill="#FAFAFA" font-size="13" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">${esc(cat.title)}</text>
  </g>`;

  const placed = layoutCategory(cat);
  const roamerIndices = new Set(cat.roamers.map((r) => r.idx));

  placed.forEach((p, idx) => {
    const rMeta = cat.roamers.find((r) => r.idx === idx);
    if (!rMeta) {
      // Stationary 3D pill with subtle breathing highlight
      pillsSvg += `
    <g transform="translate(${p.px}, ${p.py})">
      <rect x="0" y="2" width="${p.pw}" height="${p.ph}" rx="8" fill="#07080C" opacity="0.65" />
      <rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#171923" stroke="#2D3140" stroke-width="1" />
      <rect x="1" y="1" width="${p.pw - 2}" height="1" fill="#FFFFFF" fill-opacity="0.08" />
      <g transform="translate(9, 7) scale(0.66)">
        <path d="${p.d}" fill="${p.color}" />
      </g>
      <text x="29" y="19.5" fill="#E4E4E7" font-size="11.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">${esc(p.label)}</text>
    </g>`;
    } else {
      // Ghost home slot placeholder so user clearly sees where the roaming logo leaves & returns!
      pillsSvg += `
    <g transform="translate(${p.px}, ${p.py})">
      <rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#101218" stroke="${p.color}" stroke-opacity="0.28" stroke-dasharray="3 3" stroke-width="1" />
    </g>`;

      // Smooth closed-loop excursion path inside category box (starts at 0,0 -> cruises around -> returns cleanly to 0,0)
      const minX = cat.x + 12 - p.px;
      const maxX = cat.x + cat.w - p.pw - 12 - p.px;
      const minY = cat.y + 36 - p.py;
      const maxY = cat.y + cat.h - p.ph - 10 - p.py;
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

      const x1 = clamp(rMeta.dx * 0.65, minX, maxX);
      const y1 = clamp(rMeta.dy, minY, maxY);
      const x2 = clamp(rMeta.dx, minX, maxX);
      const y2 = clamp(-rMeta.dy * 0.45, minY, maxY);

      const pathStr = `M 0 0 C ${x1.toFixed(1)} 0, ${x1.toFixed(1)} ${y1.toFixed(1)}, ${x2.toFixed(1)} ${y1.toFixed(1)} C ${x2.toFixed(1)} ${y2.toFixed(1)}, ${(x1 * 0.3).toFixed(1)} ${y2.toFixed(1)}, 0 0`;
      const pathId = `roam_${ci}_${idx}`;
      const cx = (p.px + p.pw / 2).toFixed(1);
      const cy = (p.py + p.ph / 2).toFixed(1);

      // Glowing trail path anchored at home center + animated light pulse tracing the path!
      trailsSvg += `
    <g transform="translate(${cx}, ${cy})">
      <path id="${pathId}" d="${pathStr}" fill="none" stroke="${p.color}" stroke-opacity="0.16" stroke-width="2" stroke-dasharray="4 4" />
      <!-- Chasing glowing trail head -->
      <path d="${pathStr}" fill="none" stroke="${p.color}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="42 600" opacity="0.85" filter="url(#spGlow)">
        <animate attributeName="stroke-dashoffset" from="42" to="-600" dur="${rMeta.dur}" begin="${rMeta.begin}" repeatCount="indefinite" />
      </path>
    </g>`;

      // 3D Roaming Pill + trailing ghost spark orbs
      roamerSvg += `
    <g transform="translate(${p.px}, ${p.py})">
      <!-- Trailing neon orb 2 -->
      <circle cx="${p.pw / 2}" cy="${p.ph / 2}" r="3.5" fill="${p.color}" opacity="0.35" filter="url(#spGlow)">
        <animateMotion dur="${rMeta.dur}" begin="${(parseFloat(rMeta.begin) + 0.18).toFixed(2)}s" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
      </circle>
      <!-- Trailing neon orb 1 -->
      <circle cx="${p.pw / 2}" cy="${p.ph / 2}" r="5" fill="${p.color}" opacity="0.55" filter="url(#spGlow)">
        <animateMotion dur="${rMeta.dur}" begin="${(parseFloat(rMeta.begin) + 0.09).toFixed(2)}s" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
      </circle>
      <!-- Actual 3D Floating Logo Pill roaming & returning home -->
      <g filter="url(#pill3D)">
        <animateMotion dur="${rMeta.dur}" begin="${rMeta.begin}" repeatCount="indefinite">
          <mpath href="#${pathId}" />
        </animateMotion>
        <rect x="0" y="2" width="${p.pw}" height="${p.ph}" rx="8" fill="#050609" opacity="0.85" />
        <rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#1D202C" stroke="${p.color}" stroke-width="1.3" />
        <rect x="1" y="1" width="${p.pw - 2}" height="1" fill="#FFFFFF" fill-opacity="0.16" />
        <g transform="translate(9, 7) scale(0.66)">
          <path d="${p.d}" fill="${p.color}" />
        </g>
        <text x="29" y="19.5" fill="#FAFAFA" font-size="11.5" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">${esc(p.label)}</text>
      </g>
    </g>`;
    }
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
      <stop offset="100%" stop-color="#A78BFA" stop-opacity="1" />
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

  <!-- Outer 3D Board Frame + Chasing Lights -->
  <rect x="2" y="2" width="916" height="424" rx="14" fill="url(#boardBg)" stroke="#27272A" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#outerSnake1)" stroke-width="2" stroke-linecap="round" stroke-dasharray="220 2440" filter="url(#spGlow)">
    <animate attributeName="stroke-dashoffset" from="0" to="-2660" dur="7s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#outerSnake2)" stroke-width="2" stroke-linecap="round" stroke-dasharray="220 2440" filter="url(#spGlow)">
    <animate attributeName="stroke-dashoffset" from="-1330" to="-3990" dur="7s" repeatCount="indefinite" />
  </rect>

  ${boxesSvg}
  ${trailsSvg}
  ${pillsSvg}
  ${roamerSvg}
</svg>`;

fs.writeFileSync(outPath, outSvg, 'utf8');
console.log(`Built stack-playground.svg (${(Buffer.byteLength(outSvg) / 1024).toFixed(1)} KB, icons=${iconMap.size})`);
