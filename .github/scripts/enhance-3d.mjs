import fs from 'node:fs';
import path from 'node:path';

const INPUT = path.resolve('profile-3d-contrib/profile-night-green.svg');
const OUTPUT = path.resolve('assets/components/contrib-3d-octocat.svg');

let svg = fs.readFileSync(INPUT, 'utf8');

// 1. Match dark card palette (#151515 background, #27272A border)
svg = svg
  .replace(/\.fill-bg\s*\{\s*fill:\s*#00000f;\s*\}/, '.fill-bg { fill: #151515; }')
  .replace(/\.stroke-bg\s*\{\s*stroke:\s*#00000f;\s*\}/, '.stroke-bg { stroke: #151515; }')
  .replace(
    '<rect x="0" y="0" width="1280" height="850" class="fill-bg"></rect>',
    '<rect x="2" y="2" width="1276" height="846" rx="16" class="fill-bg" stroke="#27272A" stroke-width="2.5"></rect>'
  );

// 2. Make 3D isometric contribution towers animate continuously in a calm wave loop
let barIdx = 0;
svg = svg.replace(
  /<g transform="translate\(([\d.]+) ([\d.]+)\)"><animateTransform attributeName="transform" type="translate" values="([^;]+);([^"]+)" dur="3s" repeatCount="1"><\/animateTransform>/g,
  (_m, x, y, vFrom, vTo) => {
    const delay = ((barIdx++ % 16) * 0.18).toFixed(2);
    return `<g transform="translate(${x} ${y})"><animateTransform attributeName="transform" type="translate" values="${vFrom};${vTo};${vTo};${vFrom}" keyTimes="0;0.25;0.78;1" dur="5.5s" begin="${delay}s" repeatCount="indefinite"></animateTransform>`;
  }
);

let hIdx = 0;
svg = svg.replace(
  /<animate attributeName="height" values="([^;]+);([^"]+)" dur="3s" repeatCount="1"><\/animate>/g,
  (_m, hFrom, hTo) => {
    const delay = ((Math.floor(hIdx++ / 2) % 16) * 0.18).toFixed(2);
    return `<animate attributeName="height" values="${hFrom};${hTo};${hTo};${hFrom}" keyTimes="0;0.25;0.78;1" dur="5.5s" begin="${delay}s" repeatCount="indefinite"></animate>`;
  }
);

// 3. Make the radar polygon gently breathe indefinitely
svg = svg.replace(
  /<animate attributeName="points" values="([^;]+);([^"]+)" dur="3s" repeatCount="1"><\/animate>/,
  '<animate attributeName="points" values="$1;$2;$2;$1" keyTimes="0;0.25;0.78;1" dur="5.5s" repeatCount="indefinite"></animate>'
);

// 4. Build exact discrete typing steps (monospace advance = 0.6 * font-size)
const TYPE_DUR = 7; // seconds full loop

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

const mainText = 'github'; // 6 chars @ 38px -> charW = 22.8
const mainSteps = buildDiscreteSteps(mainText, 0.03, 0.026, 22.8, 0.96, 1);

const subText = '> 3D Contribution Activity'; // 26 chars @ 15px -> charW = 9.0
const subSteps = buildDiscreteSteps(subText, 0.17, 0.013, 9.0, 0.96, 0);

// Caret visibility toggles seamlessly between line 1 and line 2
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
  <!-- Animated Classic Octocat Mascot (left) -->
  <g transform="translate(0, 0) scale(1.06)">
    <!-- Subtle halo so black hoodie & ears contrast cleanly on #151515 -->
    <circle cx="74" cy="64" r="64" fill="url(#octocatGlow)" />

    <!-- Water puddle + reflections -->
    <g transform="translate(74, 112)">
      <ellipse cx="0" cy="0" rx="44" ry="12.5" fill="#8AE0FF">
        <animate attributeName="rx" values="42;48;42" dur="2.2s" repeatCount="indefinite" />
      </ellipse>
      <ellipse cx="-14" cy="-1" rx="8" ry="3.2" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="-2" cy="1" rx="7" ry="3.5" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="10" cy="1" rx="7" ry="3.5" fill="#52C5F4" opacity="0.7" />
      <ellipse cx="22" cy="-1" rx="8" ry="3.2" fill="#52C5F4" opacity="0.7" />
    </g>

    <!-- Animated Waving Left Tentacle + Drip -->
    <g>
      <animateTransform attributeName="transform" type="rotate" values="-14 53 84; 18 53 84; -14 53 84" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="1.6s" repeatCount="indefinite" />
      <path d="M55 83 C41 85, 31 79, 24 67 C22 64, 18 65, 19 69 C25 83, 38 91, 55 90 Z" fill="#1F2328" stroke="#52525B" stroke-width="1.2" />
      <circle cx="24" cy="70" r="1.4" fill="#67D4FC" />
      <circle cx="29" cy="76" r="1.5" fill="#67D4FC" />
      <circle cx="36" cy="81" r="1.5" fill="#67D4FC" />
      <!-- Little water drop at tentacle tip -->
      <path d="M18 74 C16 78, 16 80, 18 81 C20 80, 20 78, 18 74 Z" fill="#67D4FC">
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 5; 0 0" dur="1.3s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.4;1" dur="1.3s" repeatCount="indefinite" />
      </path>
    </g>

    <!-- Four Grounded Tentacles -->
    <g fill="#1F2328" stroke="#52525B" stroke-width="1.1">
      <path d="M58 85 C54 96, 51 107, 57 112 C60 113, 62 110, 61 105 C60 98, 62 91, 65 86 Z" />
      <path d="M68 86 C67 98, 66 108, 70 113 C73 114, 74 111, 74 106 C74 98, 74 91, 74 86 Z" />
      <path d="M77 86 C77 98, 77 107, 81 113 C84 114, 86 111, 85 106 C84 98, 83 91, 82 86 Z" />
      <path d="M84 85 C88 96, 92 106, 96 111 C99 112, 100 109, 98 104 C95 97, 92 90, 89 83 Z" />
      <rect x="57" y="72" width="34" height="18" rx="8" stroke="none" />
    </g>

    <!-- Gently Bobbing Head + Hoodie + Blinking Face -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0; 0 -5.5; 0 0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="2.2s" repeatCount="indefinite" />
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-4 74 56; 4 74 56; -4 74 56" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" dur="2.8s" repeatCount="indefinite" />

        <!-- Whiskers Left & Right -->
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

        <!-- Cat Hoodie + Pointed Ears -->
        <path d="M41 34 C40 23, 44 17, 46 16 C49 16, 56 21, 61 25 C69 23, 79 23, 87 25 C92 21, 99 16, 102 16 C104 17, 108 23, 107 34 C112 41, 114 49, 113 57 C112 69, 101 77, 74 77 C47 77, 36 69, 35 57 C34 49, 36 41, 41 34 Z" fill="#1F2328" stroke="#52525B" stroke-width="1.5" />

        <!-- Peach Face Mask -->
        <rect x="46" y="40" width="56" height="33" rx="16" fill="#F5CCB4" />

        <!-- Eyes with natural blink -->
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

        <!-- Nose & Cute Smile -->
        <circle cx="74" cy="61.5" r="1.9" fill="#9D5B4B" />
        <path d="M70.5 64.5 Q74 68.5 77.5 64.5" stroke="#9D5B4B" stroke-width="1.6" stroke-linecap="round" fill="none" />
      </g>
    </g>
  </g>

  <!-- Animated Typing Text ("github" + subtitle) -->
  <g transform="translate(170, 34)">
    <!-- Line 1: bold white "github" typed letter-by-letter -->
    <g clip-path="url(#typeClipMain)">
      <text x="0" y="34" fill="#FAFAFA" font-size="38" font-weight="700" font-family="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">github</text>
    </g>
    <!-- Caret on Line 1 while typing main word -->
    <rect x="0" y="7" width="3" height="32" rx="1.5" fill="#FAFAFA">
      <animate attributeName="x" calcMode="discrete" values="${mainSteps.xs}" keyTimes="${mainSteps.keyTimes}" dur="${TYPE_DUR}s" repeatCount="indefinite" />
      <animate attributeName="opacity" calcMode="discrete" values="1;0;1;0;0" keyTimes="0;0.04;0.08;0.16;0.97" dur="${TYPE_DUR}s" repeatCount="indefinite" />
    </rect>

    <!-- Line 2: silver "> 3D Contribution Activity" typed letter-by-letter right beneath -->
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

svg = svg.replace('</svg>', `${octocatAnimatedHeader}</svg>`);

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, svg, 'utf8');
console.log(`Enhanced 3D SVG written to ${OUTPUT} (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB, animated bars=${barIdx})`);
