import fs from 'node:fs';
import path from 'node:path';

const INPUT = path.resolve('profile-3d-contrib/profile-night-green.svg');
const OUTPUT = path.resolve('assets/components/contrib-3d-animated.svg');

let svg = fs.readFileSync(INPUT, 'utf8');

// 1. Match dark card palette (#151515 background, crisp silver/green contrast)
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
    // Pair left+right faces on the same bar (2 height animations per bar)
    const delay = ((Math.floor(hIdx++ / 2) % 16) * 0.18).toFixed(2);
    return `<animate attributeName="height" values="${hFrom};${hTo};${hTo};${hFrom}" keyTimes="0;0.25;0.78;1" dur="5.5s" begin="${delay}s" repeatCount="indefinite"></animate>`;
  }
);

// 3. Make the radar polygon gently breathe indefinitely
svg = svg.replace(
  /<animate attributeName="points" values="([^;]+);([^"]+)" dur="3s" repeatCount="1"><\/animate>/,
  '<animate attributeName="points" values="$1;$2;$2;$1" keyTimes="0;0.25;0.78;1" dur="5.5s" repeatCount="indefinite"></animate>'
);

// 4. Add official GitHub Octocat logo + title cleanly in top-left corner
const octocatHeader = `
<g transform="translate(36, 26)">
  <path fill="#FAFAFA" fill-rule="evenodd" clip-rule="evenodd" d="M16 0C7.16 0 0 7.16 0 16c0 7.08 4.58 13.06 10.94 15.18.8.14 1.1-.34 1.1-.76 0-.38-.02-1.64-.02-2.98-4.02.74-5.06-.98-5.38-1.88-.18-.46-.96-1.88-1.64-2.26-.56-.3-1.36-1.04-.02-1.06 1.26-.02 2.16 1.16 2.46 1.64 1.44 2.42 3.74 1.74 4.66 1.32.14-1.04.56-1.74 1.02-2.14-3.56-.4-7.28-1.78-7.28-7.9 0-1.74.62-3.18 1.64-4.3-.16-.4-.72-2.04.16-4.24 0 0 1.34-.42 4.4 1.64a15.2 15.2 0 0 1 8 0c3.06-2.08 4.4-1.64 4.4-1.64.88 2.2.32 3.84.16 4.24 1.02 1.12 1.64 2.54 1.64 4.3 0 6.14-3.74 7.5-7.3 7.9.58.5 1.08 1.46 1.08 2.96 0 2.14-.02 3.86-.02 4.4 0 .42.3.92 1.1.76A16.02 16.02 0 0 0 32 16C32 7.16 24.84 0 16 0Z" />
  <text x="44" y="22" fill="#FAFAFA" font-size="20" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif">3D Contribution Activity</text>
</g>
`;

svg = svg.replace('</svg>', `${octocatHeader}</svg>`);

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, svg, 'utf8');
console.log(`Enhanced 3D SVG written to ${OUTPUT} (${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB, animated bars=${barIdx})`);
