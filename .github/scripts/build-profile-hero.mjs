import fs from 'node:fs';
import path from 'node:path';

const AVATAR_URL = 'https://avatars.githubusercontent.com/u/179373020?v=4&s=256';
const OUT_PATH = path.resolve('assets/banners/profile-hero.svg');

const res = await fetch(AVATAR_URL);
if (!res.ok) throw new Error(`Failed to fetch avatar: ${res.status}`);
const buf = Buffer.from(await res.arrayBuffer());
const mime = res.headers.get('content-type') || 'image/jpeg';
const avatarDataUri = `data:${mime};base64,${buf.toString('base64')}`;

const socialsRow1 = [
  { label: 'GitHub', accent: '#10B981', primary: true, w: 86 },
  { label: 'Portfolio · ardenpratamamaskuri.my.id', accent: '#38BDF8', w: 238 },
  { label: 'denvora.my.id', accent: '#A78BFA', w: 112 },
];

const socialsRow2 = [
  { label: 'LinkedIn', accent: '#0A66C2', w: 88 },
  { label: 'Instagram · @altaireforone_', accent: '#E4405F', w: 174 },
  { label: 'YouTube', accent: '#FF0000', w: 86 },
  { label: 'Email', accent: '#FBBF24', w: 74 },
];

function renderSocialRow(items, startX, y) {
  let x = startX;
  return items
    .map((item) => {
      const fill = item.primary ? '#10B981' : '#141922';
      const stroke = item.primary ? '#34D399' : '#27303F';
      const textFill = item.primary ? '#052E16' : '#E4E4E7';
      const dotFill = item.primary ? '#052E16' : item.accent;
      const g = `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="${item.w}" height="28" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.1" />
      <circle cx="14" cy="14" r="3.5" fill="${dotFill}" />
      <text x="24" y="18" fill="${textFill}" font-size="11.5" font-weight="${item.primary ? '700' : '600'}" font-family="'Segoe UI', Ubuntu, sans-serif">${item.label}</text>
    </g>`;
      x += item.w + 8;
      return g;
    })
    .join('');
}

// Perimeter of 916x246 rx=16 -> ~ 2*(916+246) - 2*16*(4-pi) = 2296
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 250" width="920" height="250">
  <defs>
    <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090D11" />
      <stop offset="55%" stop-color="#0E141B" />
      <stop offset="100%" stop-color="#091213" />
    </linearGradient>
    <radialGradient id="emeraldGlow" cx="14%" cy="50%" r="42%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.22" />
      <stop offset="65%" stop-color="#38BDF8" stop-opacity="0.06" />
      <stop offset="100%" stop-color="#090D11" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="nameGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#38BDF8" />
    </linearGradient>
    <linearGradient id="heroSnake1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0" />
      <stop offset="55%" stop-color="#34D399" stop-opacity="1" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="heroSnake2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0" />
      <stop offset="55%" stop-color="#A78BFA" stop-opacity="1" />
      <stop offset="100%" stop-color="#34D399" stop-opacity="1" />
    </linearGradient>
    <clipPath id="avatarClip">
      <circle cx="98" cy="125" r="64" />
    </clipPath>
    <filter id="hGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="b" />
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Outer Card + Ambient Emerald Aura + Chasing Border Lights -->
  <rect x="2" y="2" width="916" height="246" rx="16" fill="url(#heroBg)" stroke="#1E293B" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="246" rx="16" fill="url(#emeraldGlow)" />
  <rect x="2" y="2" width="916" height="246" rx="16" fill="none" stroke="url(#heroSnake1)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="220 2076" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="0" to="-2296" dur="6.5s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="246" rx="16" fill="none" stroke="url(#heroSnake2)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="220 2076" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="-1148" to="-3444" dur="6.5s" repeatCount="indefinite" />
  </rect>

  <!-- Subtle Grid Dots Background -->
  <g fill="#334155" opacity="0.28">
    <circle cx="720" cy="34" r="1.2"/><circle cx="745" cy="34" r="1.2"/><circle cx="770" cy="34" r="1.2"/><circle cx="795" cy="34" r="1.2"/>
    <circle cx="820" cy="34" r="1.2"/><circle cx="845" cy="34" r="1.2"/><circle cx="870" cy="34" r="1.2"/><circle cx="895" cy="34" r="1.2"/>
  </g>

  <!-- Left Circular Profile Avatar with Animated Rotating Ring -->
  <g>
    <circle cx="98" cy="125" r="71" fill="none" stroke="#10B981" stroke-opacity="0.22" stroke-width="2" />
    <circle cx="98" cy="125" r="71" fill="none" stroke="url(#nameGrad)" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="130 320" filter="url(#hGlow)">
      <animateTransform attributeName="transform" type="rotate" values="0 98 125;360 98 125" dur="10s" repeatCount="indefinite" />
    </circle>
    <circle cx="98" cy="125" r="64" fill="#0F172A" />
    <image href="${avatarDataUri}" x="34" y="61" width="128" height="128" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
    <circle cx="98" cy="125" r="64" fill="none" stroke="#34D399" stroke-opacity="0.55" stroke-width="1.5" />
  </g>

  <!-- Center Identity & Social Media Pills -->
  <g transform="translate(194, 42)">
    <text x="0" y="24" fill="#FAFAFA" font-size="25" font-weight="800" font-family="'Segoe UI', Ubuntu, sans-serif">
      Hi, I'm <tspan fill="url(#nameGrad)">Arden Pratama Maskuri</tspan>
    </text>
    <text x="0" y="52" fill="#E4E4E7" font-size="13.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">
      Software Engineer  ·  Web &amp; Mobile Developer  ·  Depok, Indonesia
    </text>
    <text x="0" y="75" fill="#94A3B8" font-size="12" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      Building scalable web platforms, cross-platform mobile apps, and reliable backend systems.
    </text>

    <!-- Social Media Pills inside Banner -->
    ${renderSocialRow(socialsRow1, 0, 96)}
    ${renderSocialRow(socialsRow2, 0, 134)}
  </g>

  <!-- Right Floating Terminal Mantra Card -->
  <g transform="translate(722, 50)">
    <rect x="0" y="3" width="166" height="148" rx="12" fill="#05080B" opacity="0.7" />
    <rect x="0" y="0" width="166" height="148" rx="12" fill="#0B1216" stroke="#1E3A34" stroke-width="1.3" />
    <circle cx="16" cy="16" r="3" fill="#EF4444" opacity="0.8" />
    <circle cx="27" cy="16" r="3" fill="#F59E0B" opacity="0.8" />
    <circle cx="38" cy="16" r="3" fill="#10B981" opacity="0.8" />

    <g font-family="'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace" font-size="14" font-weight="700">
      <text x="18" y="48" fill="#34D399">&gt; Build</text>
      <text x="18" y="74" fill="#38BDF8">&gt; Ship</text>
      <text x="18" y="100" fill="#A78BFA">&gt; Scale</text>
      <text x="18" y="126" fill="#FAFAFA">&gt; Repeat</text>
      <rect x="92" y="114" width="8" height="14" rx="1.5" fill="#34D399">
        <animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite" />
      </rect>
    </g>
  </g>
</svg>`;

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, svg, 'utf8');
console.log(`Built profile-hero.svg (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB)`);
