import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const candidates = [
  path.join(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
  path.join(root, 'apps/web/node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
];

const source = candidates.find((p) => fs.existsSync(p));
if (!source) {
  console.error('Could not find pdfjs-dist/build/pdf.worker.min.mjs');
  process.exit(1);
}

const destDir = path.join(root, 'apps/web/public');
fs.mkdirSync(destDir, { recursive: true });
const dest = path.join(destDir, 'pdf.worker.min.mjs');
fs.copyFileSync(source, dest);
console.log(`Copied PDF.js worker to ${path.relative(root, dest)}`);
