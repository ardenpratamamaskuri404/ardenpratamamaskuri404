import fs from 'node:fs';
import path from 'node:path';

const marqueePath = path.resolve('assets/components/tech-marquee.svg');
const outPath = path.resolve('assets/components/stack-playground-v3.svg');
const marqueeSvg = fs.readFileSync(marqueePath, 'utf8');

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

// Crisp category SVG icons (replaces all circle dots)
const CATEGORIES = [
  {
    title: 'Languages & Core Web',
    x: 16,
    y: 16,
    w: 438,
    h: 124,
    accent: '#38BDF8',
    icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    items: ['TypeScript', 'JavaScript', 'Go', 'PHP', 'HTML5', 'CSS3'],
  },
  {
    title: 'Backend & APIs',
    x: 466,
    y: 16,
    w: 438,
    h: 124,
    accent: '#34D399',
    icon: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    items: ['Node.js', 'Express.js', 'Hono', 'Laravel'],
  },
  {
    title: 'Frontend & Mobile',
    x: 16,
    y: 152,
    w: 888,
    h: 118,
    accent: '#22D3EE',
    icon: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    items: ['React', 'Next.js', 'Vue.js', 'Astro', 'Tailwind CSS', 'React Native', 'Expo', 'Flutter'],
  },
  {
    title: 'Databases & ORMs',
    x: 16,
    y: 282,
    w: 438,
    h: 130,
    accent: '#60A5FA',
    icon: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    items: ['PostgreSQL', 'MySQL', 'Prisma', 'Supabase'],
  },
  {
    title: 'Cloud, Hosting & Dev Tools',
    x: 466,
    y: 282,
    w: 438,
    h: 130,
    accent: '#FB923C',
    icon: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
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
    placed.push({ ...icon, px: cat.x + padX + cx, py: cat.y + cy, pw: pillW, ph: pillH });
    cx += pillW + gapX;
  }
  return placed;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let boxesSvg = '';
let ghostSvg = '';
let trailsSvg = '';
let roamersSvg = '';

// 15s full cycle: 3.6s roam (0 -> 0.24), then 11.4s cleanly parked at home -> light & readable!
const CYCLE_DUR = 15;

CATEGORIES.forEach((cat, ci) => {
  const perim = Math.round(2 * (cat.w + cat.h) - 20);
  const seg = 110;
  const gap = perim - seg;
  boxesSvg += `<g>
<rect x="${cat.x}" y="${cat.y + 3}" width="${cat.w}" height="${cat.h}" rx="12" fill="#07080B" opacity=".7"/>
<rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="url(#cs)" stroke="#27272A" stroke-width="1.2"/>
<rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="none" stroke="${cat.accent}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${seg} ${gap}" opacity=".18"><animate attributeName="stroke-dashoffset" from="${-ci * 180}" to="${-perim - ci * 180}" dur="${5 + ci * 0.4}s" repeatCount="indefinite"/></rect>
<rect x="${cat.x}" y="${cat.y}" width="${cat.w}" height="${cat.h}" rx="12" fill="none" stroke="${cat.accent}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="${seg} ${gap}" opacity=".9"><animate attributeName="stroke-dashoffset" from="${-ci * 180}" to="${-perim - ci * 180}" dur="${5 + ci * 0.4}s" repeatCount="indefinite"/></rect>
<g transform="translate(${cat.x + 14},${cat.y + 13}) scale(.68)" fill="none" stroke="${cat.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${cat.icon}</g>
<text x="${cat.x + 36}" y="${cat.y + 26}" fill="#FAFAFA" font-size="13" font-weight="700" font-family="'Segoe UI',Ubuntu,sans-serif">${esc(cat.title)}</text>
</g>`;

  const placed = layoutCategory(cat);
  const stepDelay = CYCLE_DUR / Math.max(1, placed.length);

  placed.forEach((p, idx) => {
    ghostSvg += `<rect x="${p.px}" y="${p.py}" width="${p.pw}" height="${p.ph}" rx="8" fill="#101218" stroke="${p.color}" stroke-opacity=".2" stroke-dasharray="3 3"/>`;

    const minX = cat.x + 10 - p.px;
    const maxX = cat.x + cat.w - p.pw - 10 - p.px;
    const minY = cat.y + 36 - p.py;
    const maxY = cat.y + cat.h - p.ph - 8 - p.py;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    const dirX = idx % 2 === 0 ? 1 : -1;
    const dirY = (idx + ci) % 2 === 0 ? 1 : -1;
    const spanX = Math.max(115, Math.min(240, cat.w * 0.42));
    const targetX = clamp(dirX * spanX, minX, maxX);
    const farX = Math.round(Math.abs(targetX) < 55 ? clamp(-dirX * spanX, minX, maxX) : targetX);
    const targetY = clamp(dirY * 44, minY, maxY);
    const midY = Math.round(Math.abs(targetY) < 16 ? clamp(-dirY * 40, minY, maxY) : targetY);

    const pathStr = `M0 0 C${Math.round(farX * 0.55)} 0,${Math.round(farX * 0.7)} ${midY},${farX} ${midY} C${farX} ${Math.round(-midY * 0.35)},${Math.round(farX * 0.3)} ${Math.round(-midY * 0.35)},0 0`;
    const pid = `r${ci}_${idx}`;
    const cx = Math.round(p.px + p.pw / 2);
    const cy = Math.round(p.py + p.ph / 2);
    const begin = (idx * stepDelay + ci * 0.4).toFixed(1);

    // Lightweight dual-stroke neon trail without GPU filter blur or circle dots
    trailsSvg += `<g transform="translate(${cx},${cy})"><path id="${pid}" d="${pathStr}" fill="none"/>
<path d="${pathStr}" fill="none" stroke="${p.color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="46 620" opacity="0"><animate attributeName="stroke-dashoffset" values="46;-620;-620" keyTimes="0;0.24;1" dur="${CYCLE_DUR}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.22;0.22;0;0" keyTimes="0;0.03;0.21;0.25;1" dur="${CYCLE_DUR}s" begin="${begin}s" repeatCount="indefinite"/></path>
<path d="${pathStr}" fill="none" stroke="${p.color}" stroke-width="2" stroke-linecap="round" stroke-dasharray="46 620" opacity="0"><animate attributeName="stroke-dashoffset" values="46;-620;-620" keyTimes="0;0.24;1" dur="${CYCLE_DUR}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.9;0.9;0;0" keyTimes="0;0.03;0.21;0.25;1" dur="${CYCLE_DUR}s" begin="${begin}s" repeatCount="indefinite"/></path></g>`;

    // Zero-filter 3D bevel pill roaming cleanly then parking home
    roamersSvg += `<g transform="translate(${p.px},${p.py})"><g>
<animateMotion dur="${CYCLE_DUR}s" begin="${begin}s" keyPoints="0;1;1" keyTimes="0;0.24;1" calcMode="linear" repeatCount="indefinite"><mpath href="#${pid}"/></animateMotion>
<rect x="0" y="2.5" width="${p.pw}" height="${p.ph}" rx="8" fill="#050609" opacity=".85"/>
<rect x="0" y="0" width="${p.pw}" height="${p.ph}" rx="8" fill="#181B25" stroke="#2F3545" stroke-width="1.1"><animate attributeName="stroke" values="${p.color};${p.color};#2F3545;#2F3545" keyTimes="0;0.24;0.27;1" dur="${CYCLE_DUR}s" begin="${begin}s" repeatCount="indefinite"/></rect>
<rect x="1" y="1" width="${p.pw - 2}" height="1" fill="#FFF" fill-opacity=".14"/>
<g transform="translate(9,7) scale(.66)"><path d="${p.d}" fill="${p.color}"/></g>
<text x="29" y="19.5" fill="#FAFAFA" font-size="11.5" font-weight="600" font-family="'Segoe UI',Ubuntu,sans-serif">${esc(p.label)}</text>
</g></g>`;
  });
});

const outSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 428" width="920" height="428">
<defs>
<linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0B0C10"/><stop offset="100%" stop-color="#11131A"/></linearGradient>
<linearGradient id="cs" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#171922"/><stop offset="100%" stop-color="#111218"/></linearGradient>
<linearGradient id="os1" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#38BDF8" stop-opacity="0"/><stop offset="55%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#34D399"/></linearGradient>
<linearGradient id="os2" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#34D399" stop-opacity="0"/><stop offset="55%" stop-color="#34D399"/><stop offset="100%" stop-color="#FB923C"/></linearGradient>
</defs>
<rect x="2" y="2" width="916" height="424" rx="14" fill="url(#bg)" stroke="#27272A" stroke-width="1.3"/>
<rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#os1)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="220 2440" opacity=".22"><animate attributeName="stroke-dashoffset" from="0" to="-2660" dur="7s" repeatCount="indefinite"/></rect>
<rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#os1)" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="220 2440"><animate attributeName="stroke-dashoffset" from="0" to="-2660" dur="7s" repeatCount="indefinite"/></rect>
<rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#os2)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="220 2440" opacity=".22"><animate attributeName="stroke-dashoffset" from="-1330" to="-3990" dur="7s" repeatCount="indefinite"/></rect>
<rect x="2" y="2" width="916" height="424" rx="14" fill="none" stroke="url(#os2)" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="220 2440"><animate attributeName="stroke-dashoffset" from="-1330" to="-3990" dur="7s" repeatCount="indefinite"/></rect>
${boxesSvg}
${ghostSvg}
${trailsSvg}
${roamersSvg}
</svg>`;

fs.writeFileSync(outPath, outSvg, 'utf8');
console.log(`Built stack-playground-v3.svg (${(Buffer.byteLength(outSvg) / 1024).toFixed(1)} KB, icons=${iconMap.size})`);
