import fs from 'node:fs';
import path from 'node:path';

const USER = 'ardenpratamamaskuri404';
const AVATAR_URL = 'https://avatars.githubusercontent.com/u/179373020?v=4&s=256';
const OUT_PATH = path.resolve('assets/banners/profile-banner-v4.svg');

const res = await fetch(AVATAR_URL);
if (!res.ok) throw new Error(`Failed to fetch avatar: ${res.status}`);
const buf = Buffer.from(await res.arrayBuffer());
const mime = res.headers.get('content-type') || 'image/jpeg';
const avatarDataUri = `data:${mime};base64,${buf.toString('base64')}`;

// Live GitHub metadata (authenticated via GITHUB_TOKEN when available to avoid rate limits)
const existingBanner = fs.existsSync(OUT_PATH) ? fs.readFileSync(OUT_PATH, 'utf8') : '';
const prevRepoMatch = existingBanner.match(/(\d+)\s+Public Repos/);
const prevStarMatch = existingBanner.match(/(\d+)\s+GitHub Stars/);
let repoCount = prevRepoMatch ? Number(prevRepoMatch[1]) : 24;
let starCount = prevStarMatch ? Number(prevStarMatch[1]) : 9;

const apiHeaders = { 'User-Agent': 'arden-profile-hero-builder' };
if (process.env.GITHUB_TOKEN) {
  apiHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

try {
  const uRes = await fetch(`https://api.github.com/users/${USER}`, { headers: apiHeaders });
  if (uRes.ok) {
    const u = await uRes.json();
    if (typeof u.public_repos === 'number') repoCount = u.public_repos;
  }
  // Paginate all public owner repos to sum stars accurately even when >100 repos
  let page = 1;
  let totalStars = 0;
  let fetchedAny = false;
  while (page <= 5) {
    const rRes = await fetch(`https://api.github.com/users/${USER}/repos?type=owner&per_page=100&page=${page}`, {
      headers: apiHeaders,
    });
    if (!rRes.ok) break;
    const repos = await rRes.json();
    if (!Array.isArray(repos)) break;
    fetchedAny = true;
    totalStars += repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    if (repos.length < 100) break;
    page++;
  }
  if (fetchedAny) starCount = totalStars;
} catch {}

// Build discrete letter-by-letter typing steps for the warm visitor greeting
const greetText = 'Hey there, welcome to my GitHub!';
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

// Perimeter of 916x336 rx=18 -> ~ 2*(916+336) - 2*18*(4-pi) = 2473
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 340" width="920" height="340">
  <defs>
    <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#090D12" />
      <stop offset="52%" stop-color="#0D131B" />
      <stop offset="100%" stop-color="#091116" />
    </linearGradient>
    <!-- Dual Fire & Ice Ambient Aura behind Avatar -->
    <radialGradient id="fireGlow" cx="10%" cy="34%" r="28%">
      <stop offset="0%" stop-color="#F97316" stop-opacity="0.26" />
      <stop offset="55%" stop-color="#EF4444" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#090D12" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="iceGlow" cx="18%" cy="66%" r="28%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.26" />
      <stop offset="55%" stop-color="#0284C7" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#090D12" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="nameGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#38BDF8" />
    </linearGradient>
    <!-- 3D Fire & Ice Ring Gradients -->
    <linearGradient id="fireRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FEF08A" />
      <stop offset="45%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#DC2626" />
    </linearGradient>
    <linearGradient id="iceRingGrad" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F0F9FF" />
      <stop offset="45%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0369A1" />
    </linearGradient>
    <!-- Fire vs Ice Border Snakes -->
    <linearGradient id="heroSnakeFire" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#EF4444" stop-opacity="0" />
      <stop offset="55%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#FDE047" />
    </linearGradient>
    <linearGradient id="heroSnakeIce" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0284C7" stop-opacity="0" />
      <stop offset="55%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#E0F2FE" />
    </linearGradient>
    <linearGradient id="panelSurf" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#131924" />
      <stop offset="100%" stop-color="#0B1018" />
    </linearGradient>
    <clipPath id="avatarClip">
      <circle cx="122" cy="170" r="74" />
    </clipPath>
    <clipPath id="greetClip">
      <rect x="0" y="0" width="0" height="24">
        <animate attributeName="width" calcMode="discrete" values="${clipWidths}" keyTimes="${keyTimesStr}" dur="${DUR}s" repeatCount="indefinite" />
      </rect>
    </clipPath>
  </defs>

  <!-- Outer Card (920x340) + Dual Fire/Ice Glow + Counter-Chasing Lights -->
  <rect x="2" y="2" width="916" height="336" rx="18" fill="url(#heroBg)" stroke="#1E293B" stroke-width="1.3" />
  <rect x="2" y="2" width="916" height="336" rx="18" fill="url(#fireGlow)" />
  <rect x="2" y="2" width="916" height="336" rx="18" fill="url(#iceGlow)" />

  <!-- Subtle architectural vertical dividers -->
  <g stroke="#1E293B" stroke-opacity="0.35" stroke-width="1">
    <line x1="224" y1="2" x2="224" y2="338" stroke-dasharray="4 6" />
    <line x1="658" y1="2" x2="658" y2="338" stroke-dasharray="4 6" />
  </g>

  <!-- Outer Border Fire Snake (Clockwise) & Ice Snake (Counter-Clockwise) -->
  <rect x="2" y="2" width="916" height="336" rx="18" fill="none" stroke="url(#heroSnakeFire)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="210 2263" opacity="0.22">
    <animate attributeName="stroke-dashoffset" from="0" to="-2473" dur="7s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="336" rx="18" fill="none" stroke="url(#heroSnakeFire)" stroke-width="2" stroke-linecap="round" stroke-dasharray="210 2263">
    <animate attributeName="stroke-dashoffset" from="0" to="-2473" dur="7s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="336" rx="18" fill="none" stroke="url(#heroSnakeIce)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="210 2263" opacity="0.22">
    <animate attributeName="stroke-dashoffset" from="-1236" to="1237" dur="7s" repeatCount="indefinite" />
  </rect>
  <rect x="2" y="2" width="916" height="336" rx="18" fill="none" stroke="url(#heroSnakeIce)" stroke-width="2" stroke-linecap="round" stroke-dasharray="210 2263">
    <animate attributeName="stroke-dashoffset" from="-1236" to="1237" dur="7s" repeatCount="indefinite" />
  </rect>

  <!-- LEFT: 3D Avatar with Counter-Rotating FIRE & ICE Orbital Rings -->
  <g>
    <!-- 3D Cast Shadow Ring -->
    <ellipse cx="122" cy="264" rx="58" ry="8" fill="#000000" opacity="0.5" />

    <!-- OUTER FIRE RING (Rotates CLOCKWISE 0 -> 360) -->
    <g>
      <animateTransform attributeName="transform" type="rotate" values="0 122 170;360 122 170" dur="5.2s" repeatCount="indefinite" />
      <!-- Fire Aura Halo -->
      <circle cx="122" cy="170" r="89" fill="none" stroke="#F97316" stroke-width="7" stroke-linecap="round" stroke-dasharray="155 405" opacity="0.22" />
      <!-- Crisp 3D Fire Arcs (2 opposite arcs) -->
      <circle cx="122" cy="170" r="89" fill="none" stroke="url(#fireRingGrad)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="155 125 155 125" />
      <!-- Sculpted Flame Tongues orbiting along Fire Ring -->
      <path d="M122 72 C128 79, 130 85, 122 88 C115 85, 117 79, 122 72 Z" fill="#F97316" />
      <path d="M122 76 C125 80, 126 84, 122 86 C118 84, 119 80, 122 76 Z" fill="#FEF08A" />
      <path d="M122 268 C116 261, 114 255, 122 252 C129 255, 127 261, 122 268 Z" fill="#EF4444" />
      <path d="M122 264 C119 260, 118 256, 122 254 C126 256, 125 260, 122 264 Z" fill="#FDE047" />
      <!-- Trailing Flame Wisps on sides -->
      <path d="M214 170 L205 164 L208 170 L205 176 Z" fill="#FB923C" />
      <path d="M30 170 L39 164 L36 170 L39 176 Z" fill="#F97316" />
    </g>

    <!-- INNER ICE RING (Rotates COUNTER-CLOCKWISE 360 -> 0) -->
    <g>
      <animateTransform attributeName="transform" type="rotate" values="360 122 170;0 122 170" dur="6.2s" repeatCount="indefinite" />
      <!-- Frost Aura Halo -->
      <circle cx="122" cy="170" r="81" fill="none" stroke="#38BDF8" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="135 375" opacity="0.24" />
      <!-- Crisp 3D Ice Crystal Arcs -->
      <circle cx="122" cy="170" r="81" fill="none" stroke="url(#iceRingGrad)" stroke-width="3" stroke-linecap="round" stroke-dasharray="135 120 135 120" />
      <!-- Sharp Faceted Ice Crystal Shards orbiting in opposite direction -->
      <polygon points="122,82 127,90 122,95 117,90" fill="#E0F2FE" stroke="#38BDF8" stroke-width="0.9" />
      <polygon points="122,258 127,250 122,245 117,250" fill="#E0F2FE" stroke="#38BDF8" stroke-width="0.9" />
      <polygon points="209,170 201,175 197,170 201,165" fill="#7DD3FC" stroke="#E0F2FE" stroke-width="0.8" />
      <polygon points="35,170 43,175 47,170 43,165" fill="#7DD3FC" stroke="#E0F2FE" stroke-width="0.8" />
    </g>

    <!-- Circular Portrait + 3D Glass Bevel -->
    <circle cx="122" cy="170" r="74" fill="#0F172A" />
    <image href="${avatarDataUri}" x="48" y="96" width="148" height="148" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice" />
    <circle cx="122" cy="170" r="74" fill="none" stroke="#E2E8F0" stroke-opacity="0.32" stroke-width="1.4" />
  </g>

  <!-- CENTER: Greeting, Identity, Bio & Quick Highlights -->
  <g transform="translate(238, 42)">
    <!-- Animated Typing Greeting -->
    <g>
      <g transform="translate(0, 2)" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="2 12 7 7 2 2" />
      </g>
      <g transform="translate(15, 0)">
        <g clip-path="url(#greetClip)">
          <text x="0" y="15" fill="#34D399" font-size="13.5" font-weight="700" font-family="'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace">${greetText}</text>
        </g>
        <rect x="0" y="2" width="2.5" height="16" rx="1" fill="#34D399">
          <animate attributeName="x" calcMode="discrete" values="${caretXs}" keyTimes="${keyTimesStr}" dur="${DUR}s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite" />
        </rect>
      </g>
    </g>

    <!-- Name -->
    <text x="0" y="64" fill="#FAFAFA" font-size="24.5" font-weight="800" font-family="'Segoe UI', Ubuntu, sans-serif">
      Hi, I'm <tspan fill="url(#nameGrad)">Arden Pratama Maskuri</tspan>
    </text>

    <!-- Subtitle -->
    <text x="0" y="95" fill="#E4E4E7" font-size="13.5" font-weight="600" font-family="'Segoe UI', Ubuntu, sans-serif">
      Software Engineer  ·  Web &amp; Mobile Developer  ·  Depok, ID
    </text>

    <rect x="0" y="113" width="180" height="2.2" rx="1" fill="url(#nameGrad)" opacity="0.6" />

    <!-- Warm English Visitor Message -->
    <text x="0" y="145" fill="#94A3B8" font-size="13" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      Glad you stopped by my GitHub! Explore my open-source projects,
    </text>
    <text x="0" y="166" fill="#94A3B8" font-size="13" font-weight="500" font-family="'Segoe UI', Ubuntu, sans-serif">
      full-stack architecture work, and developer CLI tools below.
    </text>

    <!-- Live Highlight Metrics Chips (spacious padding) -->
    <g transform="translate(0, 196)">
      <!-- Chip 1: Public Repos -->
      <rect x="0" y="0" width="132" height="30" rx="8" fill="#121822" stroke="#253244" stroke-width="1.1" />
      <g transform="translate(10, 8) scale(0.6)" fill="none" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </g>
      <text x="30" y="19.5" fill="#E2E8F0" font-size="11.5" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">${repoCount} Public Repos</text>

      <!-- Chip 2: Total Stars -->
      <g transform="translate(142, 0)">
        <rect x="0" y="0" width="124" height="30" rx="8" fill="#121822" stroke="#253244" stroke-width="1.1" />
        <g transform="translate(10, 8) scale(0.6)" fill="#FACC15">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </g>
        <text x="30" y="19.5" fill="#E2E8F0" font-size="11.5" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">${starCount} GitHub Stars</text>
      </g>

      <!-- Chip 3: Availability -->
      <g transform="translate(276, 0)">
        <rect x="0" y="0" width="126" height="30" rx="8" fill="#0E1D19" stroke="#1E3A34" stroke-width="1.1" />
        <g transform="translate(10, 8) scale(0.6)" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </g>
        <text x="30" y="19.5" fill="#34D399" font-size="11.5" font-weight="700" font-family="'Segoe UI', Ubuntu, sans-serif">Open to Build</text>
      </g>
    </g>

    <!-- Subtle Bottom Personal Site Hint -->
    <text x="0" y="256" fill="#64748B" font-size="11.5" font-weight="600" font-family="'JetBrains Mono', ui-monospace, monospace">
      ardenpratamamaskuri.my.id  ·  denvora.my.id
    </text>
  </g>

  <!-- RIGHT: Daily Motivation Card (Keep Always Learning · Always Building footer) -->
  <g transform="translate(668, 32)">
    <rect x="0" y="4" width="226" height="276" rx="14" fill="#05080C" opacity="0.82" />
    <rect x="0" y="0" width="226" height="276" rx="14" fill="url(#panelSurf)" stroke="#233042" stroke-width="1.3" />
    <rect x="1" y="1" width="224" height="1" fill="#FFFFFF" fill-opacity="0.08" />

    <!-- Card Header -->
    <g transform="translate(16, 15)">
      <g transform="translate(0, 0) scale(0.66)" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </g>
      <text x="23" y="13" fill="#FAFAFA" font-size="11.8" font-weight="800" letter-spacing="0.8" font-family="'Segoe UI', Ubuntu, sans-serif">DAILY MOTIVATION</text>
    </g>
    <rect x="16" y="38" width="194" height="1.5" fill="url(#nameGrad)" opacity="0.45" />

    <!-- Daily Motivation Passage (cleanly wrapped) -->
    <g transform="translate(16, 59)" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="10.8" font-weight="500" fill="#CBD5E1">
      <text x="0" y="0">You don't have to have</text>
      <text x="0" y="16">everything figured out today.</text>
      <text x="0" y="32">Just take a deep breath, focus</text>
      <text x="0" y="48">on the small things you can</text>
      <text x="0" y="64">control, and take it one step at</text>
      <text x="0" y="80">a time. Even the slowest progress</text>
      <text x="0" y="96">is still moving you forward, and</text>
      <text x="0" y="112">you're doing much better than</text>
      <text x="0" y="128">you give yourself credit for.</text>
      <text x="0" y="148" fill="#34D399" font-weight="700">Keep going—better days are</text>
      <text x="0" y="164" fill="#38BDF8" font-weight="700">quietly on their way.</text>
    </g>

    <!-- Bottom Animated Status Bar + Preserved Mantra Footer -->
    <g transform="translate(16, 244)">
      <rect x="0" y="0" width="194" height="2" rx="1" fill="#1E293B" />
      <rect x="0" y="0" width="72" height="2" rx="1" fill="url(#nameGrad)">
        <animate attributeName="x" values="0;122;0" dur="3.6s" repeatCount="indefinite" />
      </rect>
      <text x="0" y="16" fill="#64748B" font-size="10" font-weight="600" font-family="'JetBrains Mono', ui-monospace, monospace">Always Learning · Always Building</text>
    </g>
  </g>
</svg>`;

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, svg, 'utf8');
console.log(`Built profile-banner-v4.svg (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB, repos=${repoCount}, stars=${starCount})`);
