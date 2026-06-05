#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const svgFile = process.argv[2];
if (!svgFile) { console.error('Usage: node flatten-svg.js <file.svg>'); process.exit(1); }

// github-white theme color values
const VARS = {
  '--bg': '#FFFFFF',
  '--fg': '#1f2328',
  '--line': '#000000',
  '--accent': '#000000',
  '--muted': '#555555',
  '--surface': '#FFFFFF',
  '--border': '#000000',
};

// color-mix(in srgb, var(--fg) P%, var(--bg)) → computed RGB
function mixColor(fgHex, bgHex, pct) {
  const fgR = parseInt(fgHex.slice(1,3), 16);
  const fgG = parseInt(fgHex.slice(3,5), 16);
  const fgB = parseInt(fgHex.slice(5,7), 16);
  const bgR = parseInt(bgHex.slice(1,3), 16);
  const bgG = parseInt(bgHex.slice(3,5), 16);
  const bgB = parseInt(bgHex.slice(5,7), 16);
  const r = Math.round(fgR * pct/100 + bgR * (100-pct)/100);
  const g = Math.round(fgG * pct/100 + bgG * (100-pct)/100);
  const b = Math.round(fgB * pct/100 + bgB * (100-pct)/100);
  return '#' + [r,g,b].map(c => c.toString(16).padStart(2,'0')).join('');
}

// Derived variables. Pattern: var(--X, color-mix(...)) uses --X if defined, else fallback
// Since ALL theme vars (border, accent, surface, line) ARE defined, use them directly
const DERIVED = {
  '--_text': VARS['--fg'],
  '--_text-sec': VARS['--muted'],  // var(--muted) — defined
  '--_text-muted': VARS['--muted'],
  '--_text-faint': mixColor(VARS['--fg'], VARS['--bg'], 25),  // no override var, raw mix
  '--_line': VARS['--line'],
  '--_arrow': VARS['--accent'],  // var(--accent) — defined as #000000
  '--_node-fill': VARS['--surface'],  // var(--surface) — defined as #FFFFFF
  '--_node-stroke': VARS['--border'],  // var(--border) — defined as #000000
  '--_inner-stroke': mixColor(VARS['--fg'], VARS['--bg'], 12),  // raw mix, no override
  '--_group-hdr': mixColor(VARS['--fg'], VARS['--bg'], 5),
};

let svg = fs.readFileSync(svgFile, 'utf-8');

// Remove @import and font CSS (Word ignores these anyway)
svg = svg.replace(/@import[^;]*;/g, '');

// Remove the entire <style> block
svg = svg.replace(/<style>[\s\S]*?<\/style>/g, '<style></style>');

// Replace var(--XXX) references in attributes and style
// First handle color-mix patterns
svg = svg.replace(/color-mix\(in srgb,\s*var\((--[\w-]+)\)\s+(\d+)%,\s*var\((--[\w-]+)\)\)/g,
  (match, fgVar, pct, bgVar) => {
    const fg = VARS[fgVar] || '#000000';
    const bg = VARS[bgVar] || '#FFFFFF';
    return mixColor(fg, bg, parseInt(pct));
  }
);

// Replace simple var(--XXX) references
for (const [varName, value] of Object.entries({...VARS, ...DERIVED})) {
  // In style attributes: var(--XXX)
  const re = new RegExp(`var\\(${varName.replace('--', '--')}\\)`, 'g');
  svg = svg.replace(re, value);
}

// Remove CSS variable definitions from style attributes
svg = svg.replace(/--bg:#[0-9A-Fa-f]+;/g, '');
svg = svg.replace(/--fg:[^;"]*;/g, '');
svg = svg.replace(/--line:[^;"]*;/g, '');
svg = svg.replace(/--accent:[^;"]*;/g, '');
svg = svg.replace(/--muted:[^;"]*;/g, '');
svg = svg.replace(/--surface:[^;"]*;/g, '');
svg = svg.replace(/--border:[^;"]*;/g, '');
svg = svg.replace(/background:var\([^)]*\)/g, 'background:#FFFFFF');

// Remove any remaining unresolved var() references
svg = svg.replace(/var\(--[\w-]+\)/g, '#000000');

// Fix Word arrow direction: Word ignores orient, always renders polygon as-is.
// Split auto-start-reverse markers into -l (left-pointing) and -r (right-pointing).
svg = svg.replace(/<marker\b[^>]*\bid="(seq-arrow|seq-arrow-open|arrowhead-start)"[^>]*>([\s\S]*?)<\/marker>/g,
  (match, id, content) => {
    const mwMatch = match.match(/markerWidth="([\d.]+)"/);
    const w = mwMatch ? parseFloat(mwMatch[1]) : 10;

    // Original polygon: apex at right (x=w), base at left (x=0) → RIGHT-pointing
    // Flipped polygon: apex at left (x=0), base at right (x=w) → LEFT-pointing
    const flipped = content.replace(/points="([\d.,\s]+)"/g, (fm, pts) => {
      const nums = pts.split(/[\s,]+/).filter(n => n !== '').map(Number);
      return `points="${nums.map((n, i) => i % 2 === 0 ? w - n : n).join(' ')}"`;
    });

    const refXm = match.match(/refX="([\d.]+)"/);
    const rx = refXm ? parseFloat(refXm[1]) : w;

    const clean = match.replace(/\s*orient="auto-start-reverse"/, '');
    const rMarker = clean.replace(`id="${id}"`, `id="${id}-r"`);
    const lMarker = clean.replace(`id="${id}"`, `id="${id}-l"`)
      .replace(content, flipped)
      .replace(`refX="${rx}"`, `refX="${w - rx}"`);

    return rMarker + '\n' + lMarker;
  });

// Replace marker-end references: leftward lines (x1 > x2) use -l, rightward use -r
const DIR_MARKERS = ['seq-arrow', 'seq-arrow-open', 'arrowhead-start'];
svg = svg.replace(/(<(?:line|polyline)[^>]*?)marker-end="url\(#(seq-arrow|seq-arrow-open|arrowhead-start)\)"/g,
  (m, rest, mid) => {
    const x1m = rest.match(/x1="([\d.]+)"/);
    const x2m = rest.match(/x2="([\d.]+)"/);
    let isLeft = false;
    if (x1m && x2m) {
      isLeft = parseFloat(x1m[1]) > parseFloat(x2m[1]);
    } else {
      const ptm = rest.match(/points="([\d.,\s]+)"/);
      if (ptm) {
        const nums = ptm[1].split(/[\s,]+/).filter(n => n !== '').map(Number);
        // Use last segment direction: second-to-last point → last point
        const n = nums.length;
        isLeft = nums[n - 4] > nums[n - 2];
      }
    }
    return `${rest}marker-end="url(#${mid}-${isLeft ? 'l' : 'r'})"`;
  });

// Add explicit width/height if missing
if (!svg.includes('width="') && svg.includes('viewBox="')) {
  const vb = svg.match(/viewBox="([^"]+)"/);
  if (vb) {
    const parts = vb[1].split(/\s+/);
    const w = parts[2], h = parts[3];
    svg = svg.replace(/<svg/, `<svg width="${w}" height="${h}"`);
  }
}

const outFile = svgFile.replace('.svg', '-flat.svg');
fs.writeFileSync(outFile, svg);
console.log(`OK  ${path.basename(outFile)}`);
