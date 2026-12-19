import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const force = process.argv.includes('--force');
const isVercel = Boolean(process.env.VERCEL) || force;

if (!isVercel) {
  process.exit(0);
}

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const outputDir = path.join(rootDir, '.vercel', 'output');
const staticDir = path.join(outputDir, 'static');
const funcDir = path.join(outputDir, 'functions', 'api', 'index.func');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory not found. Run vite build first.');
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(staticDir, { recursive: true });
fs.mkdirSync(funcDir, { recursive: true });

// 1. Copy static Vite frontend build
fs.cpSync(distDir, staticDir, { recursive: true });

// 2. Bundle Express API server into a single self-contained CommonJS file
await build({
  entryPoints: [path.join(rootDir, 'server.ts')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['vite'],
  outfile: path.join(funcDir, 'server.cjs'),
  logLevel: 'info',
});

// 3. Export raw Express app handler cleanly for Vercel Nodejs launcher
fs.writeFileSync(
  path.join(funcDir, 'index.cjs'),
  "const mod = require('./server.cjs');\nmodule.exports = mod.default || mod.app || mod;\n",
  'utf8'
);

// Ensure CommonJS resolution inside root "type": "module" repo
fs.writeFileSync(
  path.join(funcDir, 'package.json'),
  JSON.stringify({ type: 'commonjs' }, null, 2),
  'utf8'
);

// 4. Bundle official Mekarsari CSV directly inside the function directory
const csvRelative = path.join(
  'public',
  'assets',
  'aistudio',
  'maungsari_mekarsari_lengkap_2026-12-16_e4d94e61.csv'
);
const csvSrc = path.join(rootDir, csvRelative);
if (fs.existsSync(csvSrc)) {
  const csvDest = path.join(funcDir, csvRelative);
  fs.mkdirSync(path.dirname(csvDest), { recursive: true });
  fs.copyFileSync(csvSrc, csvDest);
}

// 5. Write Vercel Build Output API v3 configs
fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.cjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: false,
      maxDuration: 30,
    },
    null,
    2
  ),
  'utf8'
);

fs.writeFileSync(
  path.join(outputDir, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api(?:/.*)?$', dest: '/api/index' },
        { handle: 'filesystem' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2
  ),
  'utf8'
);

console.log('Vercel Build Output API v3 ready at .vercel/output');
