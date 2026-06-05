#!/usr/bin/env node
import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, writeFileSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const skillRoot = join(__dirname, '..');

async function loadBeautifulMermaid() {
  // Try importing from global node_modules or current directory
  try { return await import('beautiful-mermaid'); } catch {}
  // Fallback: try local node_modules
  try { return await import(join(__dirname, 'node_modules', 'beautiful-mermaid', 'dist', 'index.js')); } catch {}
  // Last resort: auto-install
  execSync('npm install --no-fund --no-audit', { cwd: __dirname, stdio: 'pipe', timeout: 120000 });
  return await import(join(__dirname, 'node_modules', 'beautiful-mermaid', 'dist', 'index.js'));
}

// Custom themes with pure white bg + black lines
const CUSTOM_THEMES = {
  "github-white": {
    bg: "#FFFFFF",
    fg: "#1f2328",
    line: "#000000",
    accent: "#000000",
    muted: "#555555",
    surface: "#FFFFFF",
    border: "#000000",
  },
};

const args = process.argv.slice(2);
let input, output, theme;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--input' || args[i] === '-i') { input = args[++i]; }
  else if (args[i] === '--output' || args[i] === '-o') { output = args[++i]; }
  else if (args[i] === '--theme' || args[i] === '-t') { theme = args[++i]; }
}

if (!input || !output) { console.error('Usage: render-custom.mjs -i <in> -o <out> -t <theme>'); process.exit(1); }

const { renderMermaid, THEMES } = await loadBeautifulMermaid();
const merged = { ...THEMES, ...CUSTOM_THEMES };
const colors = merged[theme];
if (!colors) { console.error(`Unknown theme: ${theme}. Available: ${Object.keys(merged).sort().join(', ')}`); process.exit(1); }

const src = readFileSync(input, 'utf8');
const svg = await renderMermaid(src, { ...colors });
writeFileSync(output, svg);
console.log(`SVG saved to ${output} [theme: ${theme}]`);
