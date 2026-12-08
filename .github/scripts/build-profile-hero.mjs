import fs from 'node:fs';
import path from 'node:path';

const AVATAR_URL = 'https://avatars.githubusercontent.com/u/179373020?v=4&s=256';
const OUT_PATH = path.resolve('assets/banners/profile-hero.svg');

const res = await fetch(AVATAR_URL);
if (!res.ok) throw new Error(`Failed to fetch avatar: ${res.status}`);
const buf = Buffer.from(await res.arrayBuffer());
const mime = res.headers.get('content-type') || 'image/jpeg';
const avatarDataUri = `data:${mime};base64,${buf.toString('base64')}`;

// Perimeter of 916x226 rx=16 -> ~ 2*(916+226) - 2*16*(4-pi) = 2256
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 230" width="920" height="230">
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
      <stop offset="55%" stop-color="#22D3EE" stop-opacity="1" />
      <stop offset="100%" stop-color="#10B981" stop-opacity="1" />
    </linearGradient>
    <clipPath id="avatarClip">
      <circle cx="98" cy="115" r="64" />
    </clipPath>
    <filter id="hGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="b" />
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Outer Card + Ambient Emerald Aura + Chasing Border Lights (No purple, no dots) -->
  <rect x="2" y="2" width="916" height="226" rx="16" fill="url(#heroBg)" stroke="#1E293B" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="226" rx="16" fill="url(#emeraldGlow)" />
  <rect x="2" y="2" width="916" height="226" rx="16" fill="none" stroke="url(#heroSnake1)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="220 2036" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="0" to="-2256" dur="6.5s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="226" rx="16" fill="none" stroke="url(#heroSnake2)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="220 2036" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="-1128" to="-3384" dur="6.5s" repeatCount="indefinite" />
  </rect>

  <!-- Left Circular Profile Avatar with Animated Rotating Ring -->
  <g>
    <circle cx="98" cy="115" r="71" fill="none" stroke="#10B981" stroke-opacity="0.22" stroke-width="2" />
    <circle cx="98" cy="115" r="71" fill="none" stroke="url(#nameGrad)" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="130 320" filter="url(#hGlow)">
      <animateTransform attributeName="transform" type="rotate" values="0 98 115;360 98 115" dur="10s" repeatCount="indefinite" />
    </circle>
    <circle cx="98" cy="115" r="64" fill="#0F172A" />
    <image href="${avatarDataUri}" x="34" y="51" width="128" height="128" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
    <circle cx="98" cy="115" r="64" fill="none" stroke="#34D399" stroke-opacity="0.55" stroke-width="1.5" />
  </g>

  <!-- Center Identity & Visitor Greeting -->
  <g transform="translate(194, 34)">
    <!-- Visitor Greeting Pill (with real terminal/code icon, no dot) -->
    <g>
      <rect x="0" y="0" width="248" height="24" rx="12" fill="#0F1D1A" stroke="#10B981" stroke-opacity="0.45" stroke-width="1" />
      <g transform="translate(11, 5) scale(0.58)" fill="none" stroke="#34D399" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </g>
      <text x="30" y="16" fill="#34D399" font-size="11" font-weight="700" letter-spacing="0.6" font-family="'Segoe UI', Ubuntu, sans-serif">WELCOME TO MY GITHUB PROFILE</text>
    </g>

    <text x="0" y="56" fill="#FAFAFA" font-size="25" font-weight="800" font-family="'Segoe UI', Ubuntu, sans-serif">
      Hi, I'm <tspan fill="url(#nameGrad)">Arden Pratama Maskuri</tspan>
    </text>
    <text x="0" y="83" fill="#E4E4E7" font-size="13.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">
      Software Engineer  ·  Web &amp; Mobile Developer  ·  Depok, Indonesia
    </text>
    <text x="0" y="112" fill="#94A3B8" font-size="12.5" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      Thanks for stopping by! Feel free to explore my repositories,
    </text>
    <text x="0" y="131" fill="#94A3B8" font-size="12.5" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      check out my work below, and connect with me anytime.
    </text>
  </g>

  <!-- Right Floating Terminal Mantra Card (No purple) -->
  <g transform="translate(722, 41)">
    <rect x="0" y="3" width="166" height="148" rx="12" fill="#05080B" opacity="0.7" />
    <rect x="0" y="0" width="166" height="148" rx="12" fill="#0B1216" stroke="#1E3A34" stroke-width="1.3" />
    <g transform="translate(14, 13)" fill="none" stroke="#34D399" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 9 7 5 3 1" />
      <line x1="9" y1="9" x2="14" y2="9" />
    </g>

    <g font-family="'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace" font-size="14" font-weight="700">
      <text x="18" y="48" fill="#34D399">&gt; Build</text>
      <text x="18" y="74" fill="#38BDF8">&gt; Ship</text>
      <text x="18" y="100" fill="#FBBF24">&gt; Scale</text>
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
