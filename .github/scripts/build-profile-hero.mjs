import fs from 'node:fs';
import path from 'node:path';

const AVATAR_URL = 'https://avatars.githubusercontent.com/u/179373020?v=4&s=256';
const OUT_PATH = path.resolve('assets/banners/profile-banner.svg');

const res = await fetch(AVATAR_URL);
if (!res.ok) throw new Error(`Failed to fetch avatar: ${res.status}`);
const buf = Buffer.from(await res.arrayBuffer());
const mime = res.headers.get('content-type') || 'image/jpeg';
const avatarDataUri = `data:${mime};base64,${buf.toString('base64')}`;

// Build discrete letter-by-letter typing steps for the warm visitor greeting
const greetText = 'Hey there, welcome to my GitHub!'; // 32 chars @ 13px mono -> charW = 7.8
const CHAR_W = 7.8;
const DUR = 7;
const vals = [CHAR_W];
const times = [0];
for (let i = 2; i <= greetText.length; i++) {
  vals.push(Number((i * CHAR_W).toFixed(1)));
  times.push(Number((0.02 + (i - 2) * 0.014).toFixed(4)));
}
vals.push(Number((greetText.length * CHAR_W).toFixed(1)));
times.push(0.95);
vals.push(CHAR_W);
times.push(1);

const clipWidths = vals.join(';');
const caretXs = vals.map((w) => Number((w + 2).toFixed(1))).join(';');
const keyTimesStr = times.join(';');

// Perimeter of 916x296 rx=18 -> ~ 2*(916+296) - 2*18*(4-pi) = 2424 - 30.9 = 2393
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 300" width="920" height="300">
  <defs>
    <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090D11" />
      <stop offset="55%" stop-color="#0E141B" />
      <stop offset="100%" stop-color="#091213" />
    </linearGradient>
    <radialGradient id="emeraldGlow" cx="13%" cy="50%" r="44%">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.24" />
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
      <circle cx="108" cy="150" r="74" />
    </clipPath>
    <clipPath id="greetClip">
      <rect x="0" y="0" width="0" height="24">
        <animate attributeName="width" calcMode="discrete" values="${clipWidths}" keyTimes="${keyTimesStr}" dur="${DUR}s" repeatCount="indefinite" />
      </rect>
    </clipPath>
    <filter id="hGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="b" />
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Outer Spacious Card (920x300) + Chasing Border Lights -->
  <rect x="2" y="2" width="916" height="296" rx="18" fill="url(#heroBg)" stroke="#1E293B" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="296" rx="18" fill="url(#emeraldGlow)" />
  <rect x="2" y="2" width="916" height="296" rx="18" fill="none" stroke="url(#heroSnake1)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="230 2163" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="0" to="-2393" dur="6.5s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="296" rx="18" fill="none" stroke="url(#heroSnake2)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="230 2163" filter="url(#hGlow)">
    <animate attributeName="stroke-dashoffset" from="-1196.5" to="-3589.5" dur="6.5s" repeatCount="indefinite" />
  </rect>

  <!-- Left Large Circular Profile Avatar with Animated Rotating Ring -->
  <g>
    <circle cx="108" cy="150" r="82" fill="none" stroke="#10B981" stroke-opacity="0.22" stroke-width="2" />
    <circle cx="108" cy="150" r="82" fill="none" stroke="url(#nameGrad)" stroke-width="3" stroke-linecap="round" stroke-dasharray="150 370" filter="url(#hGlow)">
      <animateTransform attributeName="transform" type="rotate" values="0 108 150;360 108 150" dur="10s" repeatCount="indefinite" />
    </circle>
    <circle cx="108" cy="150" r="74" fill="#0F172A" />
    <image href="${avatarDataUri}" x="34" y="76" width="148" height="148" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
    <circle cx="108" cy="150" r="74" fill="none" stroke="#34D399" stroke-opacity="0.55" stroke-width="1.5" />
  </g>

  <!-- Center Identity & Spacious Animated Greeting -->
  <g transform="translate(216, 46)">
    <!-- Friendly Animated Typing Greeting (no boxy welcome label) -->
    <g>
      <g transform="translate(0, 2)" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="2 12 7 7 2 2" />
      </g>
      <g transform="translate(15, 0)">
        <g clip-path="url(#greetClip)">
          <text x="0" y="15" fill="#34D399" font-size="13" font-weight="700" font-family="'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace">${greetText}</text>
        </g>
        <rect x="0" y="2" width="2.5" height="16" rx="1" fill="#34D399">
          <animate attributeName="x" calcMode="discrete" values="${caretXs}" keyTimes="${keyTimesStr}" dur="${DUR}s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite" />
        </rect>
      </g>
    </g>

    <!-- Main Name with Generous Top/Bottom Spacing -->
    <text x="0" y="62" fill="#FAFAFA" font-size="28" font-weight="800" font-family="'Segoe UI', Ubuntu, sans-serif">
      Hi, I'm <tspan fill="url(#nameGrad)">Arden Pratama Maskuri</tspan>
    </text>

    <!-- Role & Location -->
    <text x="0" y="96" fill="#E4E4E7" font-size="14.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">
      Software Engineer  ·  Web &amp; Mobile Developer  ·  Depok, Indonesia
    </text>

    <!-- Clean Accent Rule -->
    <rect x="0" y="114" width="160" height="2" rx="1" fill="url(#nameGrad)" opacity="0.55" />

    <!-- Warm English Visitor Invitation -->
    <text x="0" y="146" fill="#94A3B8" font-size="13" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      Glad you stopped by my GitHub! Feel free to explore my repositories,
    </text>
    <text x="0" y="168" fill="#94A3B8" font-size="13" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      try out my open-source tools below, and reach out anytime.
    </text>

    <!-- Floating Animated Subtle Status Pill -->
    <g transform="translate(0, 190)">
      <rect x="0" y="0" width="218" height="24" rx="8" fill="#0E1B18" stroke="#1E3A34" stroke-width="1" />
      <text x="12" y="16" fill="#34D399" font-size="11" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">Open for Collaboration &amp; Projects</text>
    </g>
  </g>

  <!-- Right Floating Terminal Mantra Card (Larger + Animated Pulse) -->
  <g transform="translate(716, 56)">
    <rect x="0" y="4" width="174" height="184" rx="14" fill="#05080B" opacity="0.75" />
    <rect x="0" y="0" width="174" height="184" rx="14" fill="#0B1216" stroke="#1E3A34" stroke-width="1.3" />
    <g transform="translate(16, 15)" fill="none" stroke="#34D399" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 9 7 5 3 1" />
      <line x1="9" y1="9" x2="14" y2="9" />
    </g>

    <g font-family="'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace" font-size="15" font-weight="700">
      <text x="20" y="58" fill="#34D399" opacity="0.75">&gt; Build<animate attributeName="opacity" values="0.65;1;0.65" dur="2.8s" begin="0s" repeatCount="indefinite" /></text>
      <text x="20" y="88" fill="#38BDF8" opacity="0.75">&gt; Ship<animate attributeName="opacity" values="0.65;1;0.65" dur="2.8s" begin="0.7s" repeatCount="indefinite" /></text>
      <text x="20" y="118" fill="#FBBF24" opacity="0.75">&gt; Scale<animate attributeName="opacity" values="0.65;1;0.65" dur="2.8s" begin="1.4s" repeatCount="indefinite" /></text>
      <text x="20" y="148" fill="#FAFAFA">&gt; Repeat</text>
      <rect x="100" y="135" width="8.5" height="15" rx="1.5" fill="#34D399">
        <animate attributeName="opacity" values="1;0;1" dur="1.1s" repeatCount="indefinite" />
      </rect>
    </g>
  </g>
</svg>`;

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, svg, 'utf8');
console.log(`Built profile-hero.svg (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB)`);
