// Vercel's build step: copies public/ into site/ (the Output Directory) without public/dev/, the designer's fixture
// server and screenshot script, so no fixture data or dev tool is ever served from the deployed page.
//   node scripts/build-site.mjs [outDir=site]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const from = path.join(here, '..', 'public');
const to = path.resolve(here, '..', process.argv[2] ?? 'site');
const skip = (rel) => rel === 'dev' || rel.startsWith(`dev${path.sep}`);

fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true, filter: (src) => !skip(path.relative(from, src)) });
const files = fs.readdirSync(to, { recursive: true }).filter((f) => fs.statSync(path.join(to, f)).isFile());
console.log(`site: ${files.length} files from public/, public/dev/ left out`);
