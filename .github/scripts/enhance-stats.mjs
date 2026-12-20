import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'ardenpratamamaskuri404';
const STATS_URLS = [
  `https://github-readme-stats.shion.dev/api?username=${USERNAME}&show_icons=true&count_private=true&show=prs_merged,prs_merged_percentage&cache_seconds=1800`,
  `https://github-readme-stats.vercel.app/api?username=${USERNAME}&show_icons=true&count_private=true&show=prs_merged,prs_merged_percentage&cache_seconds=1800`,
];
const STREAK_URL = `https://streak-stats.demolab.com/?user=${USERNAME}`;

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

async function fetchTextWithTimeout(url, ms = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

function parseStatsSvg(svg) {
  const texts = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1].trim());
  const valAfter = (prefix, fallback = '0') => {
    const idx = texts.findIndex((t) => t.startsWith(prefix));
    return idx >= 0 && idx + 1 < texts.length ? texts[idx + 1] : fallback;
  };
  const rank = texts.find((t) => /^[A-S][+-]?$/.test(t)) || 'B';
  return {
    title: texts[0] || "Arden Pratama Maskuri's GitHub Stats",
    rank,
    stars: valAfter('Total Stars Earned'),
    commits: valAfter('Total Commits'),
    prs: valAfter('Total PRs:'),
    prsMerged: valAfter('Total PRs Merged'),
    mergedPct: valAfter('Merged PRs Percentage'),
    issues: valAfter('Total Issues'),
    contributed: valAfter('Contributed to'),
  };
}

async function fetchStatsViaGitHubGraphQL() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('No GITHUB_TOKEN available for GraphQL fallback');
  const query = `query($login:String!){
    user(login:$login){
      name
      repositories(first:100, ownerAffiliations:OWNER, isFork:false){ nodes{ stargazerCount } }
      contributionsCollection{
        totalCommitContributions
        restrictedContributionsCount
        totalIssueContributions
      }
      allPRs: pullRequests{ totalCount }
      mergedPRs: pullRequests(states:MERGED){ totalCount }
      repositoriesContributedTo(contributionTypes:[COMMIT,ISSUE,PULL_REQUEST,REPOSITORY]){ totalCount }
    }
  }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-3d-contrib-script',
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });
  if (!res.ok) throw new Error(`GraphQL stats failed: ${res.status}`);
  const json = await res.json();
  const u = json?.data?.user;
  if (!u) throw new Error('GraphQL user missing');
  const stars = u.repositories.nodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);
  const commitsRaw =
    (u.contributionsCollection?.totalCommitContributions || 0) +
    (u.contributionsCollection?.restrictedContributionsCount || 0);
  const commits = commitsRaw >= 1000 ? `${(commitsRaw / 1000).toFixed(1)}k` : String(commitsRaw);
  const prs = u.allPRs?.totalCount || 0;
  const prsMerged = u.mergedPRs?.totalCount || 0;
  const mergedPct = prs > 0 ? `${((prsMerged / prs) * 100).toFixed(2)} %` : '0.00 %';
  const issues = u.contributionsCollection?.totalIssueContributions || 0;
  const contributed = u.repositoriesContributedTo?.totalCount || 0;
  return {
    title: `${u.name || USERNAME}'s GitHub Stats`,
    rank: commitsRaw >= 1000 ? 'B' : 'C',
    stars: String(stars),
    commits,
    prs: String(prs),
    prsMerged: String(prsMerged),
    mergedPct,
    issues: String(issues),
    contributed: String(contributed),
  };
}

async function fetchStatsData() {
  for (const url of STATS_URLS) {
    try {
      const { ok, status, text } = await fetchTextWithTimeout(url);
      if (ok && !text.includes('Something went wrong') && text.includes('Total Stars Earned')) {
        return parseStatsSvg(text);
      }
      console.warn(`Stats mirror ${url} returned ${status}`);
    } catch (err) {
      console.warn(`Stats mirror ${url} error:`, err.message);
    }
  }
  try {
    console.log('Falling back to direct GitHub GraphQL API for stats...');
    return await fetchStatsViaGitHubGraphQL();
  } catch (err) {
    console.warn('GraphQL stats fallback failed:', err.message);
  }
  const existingPath = path.resolve('assets/components/stats-card.svg');
  if (fs.existsSync(existingPath)) {
    console.warn('Using cached stats-card.svg values as resilience fallback');
    return parseStatsSvg(fs.readFileSync(existingPath, 'utf8'));
  }
  throw new Error('All stats sources failed and no cached SVG found');
}

function parseStreakSvg(svg) {
  const texts = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1].trim());
  const totalIdx = texts.indexOf('Total Contributions');
  const currIdx = texts.indexOf('Current Streak');
  const longIdx = texts.indexOf('Longest Streak');
  return {
    total: totalIdx > 0 ? texts[totalIdx - 1] : '0',
    totalDate: totalIdx >= 0 ? texts[totalIdx + 1] : '',
    current: currIdx >= 0 ? texts[currIdx + 2] : '0',
    currentDate: currIdx >= 0 ? texts[currIdx + 1] : '',
    longest: longIdx > 0 ? texts[longIdx - 1] : '0',
    longestDate: longIdx >= 0 ? texts[longIdx + 1] : '',
  };
}

async function fetchStreakData() {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const { ok, status, text } = await fetchTextWithTimeout(STREAK_URL);
      if (ok && text.includes('Total Contributions')) {
        return parseStreakSvg(text);
      }
      console.warn(`Streak attempt ${attempt} returned ${status}`);
    } catch (err) {
      console.warn(`Streak attempt ${attempt} error:`, err.message);
    }
  }
  const existingPath = path.resolve('assets/components/streak-card.svg');
  if (fs.existsSync(existingPath)) {
    console.warn('Using cached streak-card.svg values as resilience fallback');
    return parseStreakSvg(fs.readFileSync(existingPath, 'utf8'));
  }
  throw new Error('Streak fetch failed and no cached SVG found');
}

function fieryBorderDefsAndFrame(idPrefix) {
  // Inset rounded rect (10,10) 430x225 rx=13 gives 10px headroom on all 4 sides so flames & fireballs never clip!
  const firePath =
    'M 23 10 L 427 10 A 13 13 0 0 1 440 23 L 440 222 A 13 13 0 0 1 427 235 L 23 235 A 13 13 0 0 1 10 222 L 10 23 A 13 13 0 0 1 23 10 Z';
  const perim = 1287.7;

  // 4 Orbiting mini fireballs racing around the perimeter while burning with sparks
  const orbDelays = [0, -1.15, -2.3, -3.45];
  const orbsSvg = orbDelays
    .map((begin, idx) => {
      const rScale = idx % 2 === 0 ? '1' : '0.86';
      const fDur = idx % 2 === 0 ? '0.36s' : '0.44s';
      return `
  <g>
    <animateMotion path="${firePath}" dur="4.6s" begin="${begin}s" rotate="auto" repeatCount="indefinite" />
    <g transform="scale(${rScale})">
      <!-- Blazing flame tail streaming behind moving fireball -->
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1; 1.18 0.85; 0.92 1.14; 1 1" dur="${fDur}" repeatCount="indefinite" />
        <path d="M 3 0 C -2 -6, -12 -4.8, -24 0 C -12 4.8, -2 6, 3 0 Z" fill="#DC2626" opacity="0.78" />
        <path d="M 2 0 C -1.5 -3.8, -8.5 -3, -16 0 C -8.5 3, -1.5 3.8, 2 0 Z" fill="#F97316" opacity="0.94" />
        <path d="M 1.5 0 C -1 -2.1, -5 -1.6, -9.5 0 C -5 1.6, -1 2.1, 1.5 0 Z" fill="#FEF08A" />
      </g>
      <!-- Flying sparks trailing behind -->
      <circle cx="-18" cy="-2.2" r="1.3" fill="#FDE047" opacity="0.9">
        <animate attributeName="cx" values="-12;-28" dur="0.44s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.95;0" dur="0.44s" repeatCount="indefinite" />
      </circle>
      <circle cx="-15" cy="2.2" r="1.0" fill="#FB923C" opacity="0.85">
        <animate attributeName="cx" values="-10;-24" dur="0.52s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.9;0" dur="0.52s" repeatCount="indefinite" />
      </circle>
      <!-- Burning Fireball Core -->
      <circle cx="0" cy="0" r="8.2" fill="url(#${idPrefix}OrbAura)" />
      <circle cx="0" cy="0" r="3.6" fill="#F97316" />
      <circle cx="0.6" cy="0" r="2.2" fill="#FEF08A" />
      <circle cx="1.0" cy="0" r="1.1" fill="#FFFFFF" />
    </g>
  </g>`;
    })
    .join('');

  // Continuous overlapping organic flame waves licking along all 4 edges (inspired by blazing spade silhouette)
  const buildEdgeFlames = (pts) =>
    pts
      .map(
        (f, i) => `
  <g transform="translate(${f.x}, ${f.y}) rotate(${f.rot}) scale(${f.s})">
    <g>
      <animateTransform attributeName="transform" type="scale" values="0.94 0.78; 1.06 1.08; 0.96 0.88; 1.04 1.02; 0.94 0.78" dur="${f.dur}" begin="${(i * 0.13).toFixed(2)}s" repeatCount="indefinite" />
      <path d="M -20 1 C -15 -3, -9 -7.5, -3 -9 C -1 -9.5, 2 -7, 4 -8.2 C 9 -6.2, 15 -2.5, 20 1 Z" fill="#DC2626" opacity="0.52" />
      <path d="M -14 1 C -10 -2.2, -6 -5.6, -2 -6.8 C 0 -7.2, 2 -5, 4 -6 C 8 -4.5, 11 -1.8, 14 1 Z" fill="#F97316" opacity="0.82" />
      <path d="M -8 1 C -5 -1.4, -3 -3.6, -0.8 -4.4 C 1 -4.6, 2.5 -3, 4 -3.6 C 6 -2.6, 7 -1, 8 1 Z" fill="#FEF08A" opacity="0.92" />
    </g>
  </g>`
      )
      .join('');

  const flameAnchors = [
    // Top edge continuous overlapping flame ribbon
    { x: 56, y: 10, rot: -6, s: 1.0, dur: '0.72s' },
    { x: 102, y: 10, rot: 4, s: 1.08, dur: '0.64s' },
    { x: 152, y: 10, rot: -5, s: 0.96, dur: '0.78s' },
    { x: 202, y: 10, rot: 5, s: 1.05, dur: '0.60s' },
    { x: 252, y: 10, rot: -4, s: 1.08, dur: '0.68s' },
    { x: 302, y: 10, rot: 6, s: 0.98, dur: '0.74s' },
    { x: 350, y: 10, rot: -5, s: 1.04, dur: '0.62s' },
    { x: 396, y: 10, rot: 5, s: 0.95, dur: '0.70s' },
    // Right edge
    { x: 440, y: 58, rot: 86, s: 0.95, dur: '0.66s' },
    { x: 440, y: 104, rot: 94, s: 1.04, dur: '0.58s' },
    { x: 440, y: 150, rot: 88, s: 1.02, dur: '0.72s' },
    { x: 440, y: 194, rot: 95, s: 0.94, dur: '0.64s' },
    // Bottom edge
    { x: 394, y: 235, rot: 175, s: 0.96, dur: '0.70s' },
    { x: 348, y: 235, rot: 185, s: 1.05, dur: '0.62s' },
    { x: 298, y: 235, rot: 176, s: 1.02, dur: '0.74s' },
    { x: 248, y: 235, rot: 184, s: 1.08, dur: '0.60s' },
    { x: 198, y: 235, rot: 174, s: 1.04, dur: '0.68s' },
    { x: 148, y: 235, rot: 186, s: 0.96, dur: '0.76s' },
    { x: 100, y: 235, rot: 176, s: 1.06, dur: '0.64s' },
    { x: 54, y: 235, rot: 185, s: 0.95, dur: '0.72s' },
    // Left edge
    { x: 10, y: 192, rot: -94, s: 0.95, dur: '0.66s' },
    { x: 10, y: 148, rot: -86, s: 1.04, dur: '0.60s' },
    { x: 10, y: 102, rot: -93, s: 1.02, dur: '0.72s' },
    { x: 10, y: 58, rot: -86, s: 0.94, dur: '0.64s' },
  ];
  const flameWisps = buildEdgeFlames(flameAnchors);

  return {
    defs: `
    <linearGradient id="${idPrefix}Bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#191315" />
      <stop offset="55%" stop-color="#141317" />
      <stop offset="100%" stop-color="#0F0F13" />
    </linearGradient>
    <linearGradient id="${idPrefix}Fire1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#DC2626" stop-opacity="0" />
      <stop offset="35%" stop-color="#EA580C" stop-opacity="0.92" />
      <stop offset="75%" stop-color="#F97316" stop-opacity="1" />
      <stop offset="100%" stop-color="#FEF08A" stop-opacity="1" />
    </linearGradient>
    <linearGradient id="${idPrefix}Fire2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#EF4444" stop-opacity="0" />
      <stop offset="45%" stop-color="#F97316" stop-opacity="0.95" />
      <stop offset="85%" stop-color="#FACC15" stop-opacity="1" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.95" />
    </linearGradient>
    <radialGradient id="${idPrefix}OrbAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.95" />
      <stop offset="45%" stop-color="#F97316" stop-opacity="0.60" />
      <stop offset="100%" stop-color="#DC2626" stop-opacity="0" />
    </radialGradient>
    <filter id="${idPrefix}Glow" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="2.0" result="b" />
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>`,
    frame: `
  <rect x="10" y="10" width="430" height="225" rx="13" fill="url(#${idPrefix}Bg)" stroke="#451A10" stroke-width="1.4" />
  <rect x="11" y="11" width="428" height="223" rx="12" fill="none" stroke="#F97316" stroke-opacity="0.14" stroke-width="1" />
  <!-- Warm continuous ember glow border -->
  <path d="${firePath}" fill="none" stroke="#EA580C" stroke-opacity="0.26" stroke-width="6" />
  <!-- Chasing blazing flame streaks -->
  <path d="${firePath}" fill="none" stroke="url(#${idPrefix}Fire1)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="235 ${(perim - 235).toFixed(1)}">
    <animate attributeName="stroke-dashoffset" from="0" to="-${perim}" dur="4.6s" repeatCount="indefinite" />
  </path>
  <path d="${firePath}" fill="none" stroke="url(#${idPrefix}Fire2)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="190 ${(perim - 190).toFixed(1)}">
    <animate attributeName="stroke-dashoffset" from="-${(perim / 2).toFixed(1)}" to="-${(perim * 1.5).toFixed(1)}" dur="4.6s" repeatCount="indefinite" />
  </path>
  <!-- Flickering border flame tongues -->
  ${flameWisps}
  <!-- Orbiting flaming fireballs with sparks -->
  ${orbsSvg}`,
  };
}

function buildStatsSvg(d) {
  const { defs, frame } = fieryBorderDefsAndFrame('st');
  const rows = [
    {
      label: 'Total Stars Earned:',
      val: d.stars,
      color: '#FACC15',
      icon: '<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>',
    },
    {
      label: 'Total Commits (last year):',
      val: d.commits,
      color: '#38BDF8',
      icon: '<path d="M1.643 3.143.427 1.927A.25.25 0 0 0 0 2.104V5.75c0 .138.112.25.25.25h3.646a.25.25 0 0 0 .177-.427L2.715 4.215a6.5 6.5 0 1 1-1.18 4.458.75.75 0 1 0-1.493.154 8.001 8.001 0 1 0 1.6-5.684ZM7.75 4a.75.75 0 0 1 .75.75v2.992l2.028.812a.75.75 0 0 1-.557 1.392l-2.5-1A.751.751 0 0 1 7 8.25v-3.5A.75.75 0 0 1 7.75 4Z"/>',
    },
    {
      label: 'Total PRs:',
      val: d.prs,
      color: '#34D399',
      icon: '<path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/>',
    },
    {
      label: 'Total PRs Merged:',
      val: d.prsMerged,
      color: '#A78BFA',
      icon: '<path d="M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z"/>',
    },
    {
      label: 'Merged PRs Percentage:',
      val: d.mergedPct,
      color: '#22D3EE',
      icon: '<path d="M13.442 2.558a.625.625 0 0 1 0 .884l-10 10a.625.625 0 1 1-.884-.884l10-10a.625.625 0 0 1 .884 0ZM4.5 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm7 6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/>',
    },
    {
      label: 'Total Issues:',
      val: d.issues,
      color: '#FB7185',
      icon: '<path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"/><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"/>',
    },
    {
      label: 'Contributed to (last year):',
      val: d.contributed,
      color: '#FBBF24',
      icon: '<path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/>',
    },
  ];

  const rowsSvg = rows
    .map((r, i) => {
      const y = 66 + i * 24;
      return `
  <g transform="translate(26, ${y})">
    <g transform="translate(0, -12)" fill="${r.color}">${r.icon}</g>
    <text x="24" y="0" fill="#A1A1AA" font-size="12.5" font-weight="600" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(r.label)}</text>
    <text x="200" y="0" fill="#FAFAFA" font-size="12.5" font-weight="700" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(r.val)}</text>
  </g>`;
    })
    .join('');

  // Circumference r=41 -> 257.6
  const dash = d.rank.startsWith('A') ? 215 : d.rank.startsWith('S') ? 240 : 178;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="450" height="245" viewBox="0 0 450 245">
  <defs>${defs}
    <linearGradient id="stTitleBar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FACC15" />
      <stop offset="50%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#DC2626" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="stRankGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="50%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#DC2626" />
    </linearGradient>
  </defs>
  ${frame}
  <text x="26" y="34" fill="#FAFAFA" font-size="15.5" font-weight="700" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.title)}</text>
  <rect x="26" y="42" width="180" height="2" rx="1" fill="url(#stTitleBar)" />
  ${rowsSvg}
  <!-- 3D Glowing Rank Gauge -->
  <g transform="translate(366, 134)">
    <circle cx="0" cy="4" r="45" fill="#09090D" opacity="0.7" />
    <circle cx="0" cy="0" r="41" fill="#111218" stroke="#27272A" stroke-width="6" />
    <circle cx="0" cy="0" r="41" fill="none" stroke="url(#stRankGrad)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${dash} 260" transform="rotate(-90)" filter="url(#stGlow)">
      <animateTransform attributeName="transform" type="rotate" values="-90;270" dur="14s" repeatCount="indefinite" />
    </circle>
    <text x="0" y="9" text-anchor="middle" fill="#FAFAFA" font-size="26" font-weight="800" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.rank)}</text>
  </g>
</svg>`;
}

function buildStreakSvg(d) {
  const { defs, frame } = fieryBorderDefsAndFrame('sk');
  const streakNum = Math.max(0, parseInt(String(d.current).replace(/,/g, ''), 10) || 0);
  // Flame embers scale dynamically with streak count (4 to 10 particles)
  const sparkCount = Math.min(10, Math.max(4, streakNum + 1));
  const sparks = Array.from({ length: sparkCount }, (_, i) => {
    const dx = ((i % 5) - 2) * 5.2;
    const dur = (1.3 + (i % 3) * 0.35).toFixed(2);
    const begin = (i * 0.24).toFixed(2);
    const col = i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FB923C' : '#EF4444';
    return `<circle cx="${dx}" cy="0" r="${i % 2 === 0 ? 1.8 : 1.3}" fill="${col}" opacity="0">
        <animate attributeName="cy" values="2;-18;-30" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;0.95;0" keyTimes="0;0.35;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" />
      </circle>`;
  }).join('\n      ');

  // Scale flame slightly by streak (1.0x up to 1.25x for big streaks)
  const flameScale = Math.min(1.25, 1 + Math.min(streakNum, 30) * 0.008).toFixed(3);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="450" height="245" viewBox="0 0 450 245">
  <defs>${defs}
    <linearGradient id="skRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FACC15" />
      <stop offset="50%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#EF4444" />
    </linearGradient>
    <radialGradient id="skFireAura" cx="50%" cy="55%" r="55%">
      <stop offset="0%" stop-color="#F97316" stop-opacity="0.38" />
      <stop offset="65%" stop-color="#EF4444" stop-opacity="0.10" />
      <stop offset="100%" stop-color="#141419" stop-opacity="0" />
    </radialGradient>
  </defs>
  ${frame}

  <!-- Subtle column dividers -->
  <line x1="152" y1="42" x2="152" y2="204" stroke="#27272A" stroke-width="1" />
  <line x1="298" y1="42" x2="298" y2="204" stroke="#27272A" stroke-width="1" />

  <!-- Column 1: Total Contributions -->
  <g transform="translate(79, 108)">
    <text x="0" y="0" text-anchor="middle" fill="#38BDF8" font-size="28" font-weight="800" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.total)}</text>
    <text x="0" y="30" text-anchor="middle" fill="#E4E4E7" font-size="13" font-weight="600" font-family="'Segoe UI', Ubuntu, Sans-Serif">Total Contributions</text>
    <text x="0" y="54" text-anchor="middle" fill="#71717A" font-size="11.5" font-weight="500" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.totalDate)}</text>
  </g>

  <!-- Column 2: Current Streak (Open-top Fire Ring + Clean Animated Flame) -->
  <g transform="translate(225, 102)">
    <circle cx="0" cy="-2" r="50" fill="url(#skFireAura)" />
    <!-- Open-top ring (r=42 -> circumference=263.9; 218 visible + 46 gap cleanly centered at top) -->
    <circle cx="0" cy="0" r="42" fill="#121318" stroke="#27272A" stroke-width="4.5" stroke-dasharray="218 46" transform="rotate(-58.6)" />
    <circle cx="0" cy="0" r="42" fill="none" stroke="url(#skRingGrad)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="218 46" transform="rotate(-58.6)" filter="url(#skGlow)" />

    <!-- Clean dark seat so flame never collides with ring -->
    <circle cx="0" cy="-42" r="15" fill="#141419" />

    <!-- Dynamic rising embers scaled by current streak -->
    <g transform="translate(0, -48)">
      ${sparks}
    </g>

    <!-- Multi-layer flickering 3D Flame cleanly inside top gap -->
    <g transform="translate(0, -42) scale(${flameScale})">
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1; 1.06 1.12; 0.96 0.98; 1.04 1.08; 1 1" dur="1.3s" repeatCount="indefinite" />
        <!-- Outer Crimson Flame -->
        <path d="M0 -13 C4 -8, 9 -3, 9 3 C9 8.5, 5 12, 0 12 C-5 12, -9 8.5, -9 3 C-9 -3, -4 -7, -1 -11 C-0.5 -12, 0 -13, 0 -13 Z" fill="#EF4444" />
        <!-- Mid Orange Flame -->
        <path d="M0 -8.5 C3 -4.5, 6.2 -1, 6.2 3.5 C6.2 7, 3.5 10, 0 10 C-3.5 10, -6.2 7, -6.2 3.5 C-6.2 -1, -2.5 -4.5, 0 -8.5 Z" fill="#F97316" />
        <!-- Inner Bright Gold Core -->
        <path d="M0 -3 C2 0, 3.2 2, 3.2 4.8 C3.2 7, 1.8 8.5, 0 8.5 C-1.8 8.5, -3.2 7, -3.2 4.8 C-3.2 2, -1.5 0, 0 -3 Z" fill="#FDE047" />
      </g>
    </g>

    <text x="0" y="10" text-anchor="middle" fill="#FAFAFA" font-size="30" font-weight="800" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.current)}</text>
    <text x="0" y="66" text-anchor="middle" fill="#FB923C" font-size="13.5" font-weight="700" font-family="'Segoe UI', Ubuntu, Sans-Serif">Current Streak</text>
    <text x="0" y="90" text-anchor="middle" fill="#71717A" font-size="11.5" font-weight="500" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.currentDate)}</text>
  </g>

  <!-- Column 3: Longest Streak -->
  <g transform="translate(371, 108)">
    <text x="0" y="0" text-anchor="middle" fill="#34D399" font-size="28" font-weight="800" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.longest)}</text>
    <text x="0" y="30" text-anchor="middle" fill="#E4E4E7" font-size="13" font-weight="600" font-family="'Segoe UI', Ubuntu, Sans-Serif">Longest Streak</text>
    <text x="0" y="54" text-anchor="middle" fill="#71717A" font-size="11.5" font-weight="500" font-family="'Segoe UI', Ubuntu, Sans-Serif">${esc(d.longestDate)}</text>
  </g>
</svg>`;
}

const [stats, streak] = await Promise.all([fetchStatsData(), fetchStreakData()]);
const outDir = path.resolve('assets/components');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'stats-card.svg'), buildStatsSvg(stats), 'utf8');
fs.writeFileSync(path.join(outDir, 'streak-card.svg'), buildStreakSvg(streak), 'utf8');
console.log('Generated stats-card.svg & streak-card.svg with live data:', { stats, streak });
