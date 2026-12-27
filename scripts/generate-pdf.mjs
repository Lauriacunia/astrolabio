// Writes the PDF of a municipality with the code that the page runs.
//   npm run generate:pdf -- <slug> <output folder>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import './register-typescript.mjs';

const [slug = 'porto', output = 'tmp/porto'] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const read = (path, encoding) => readFileSync(join(root, path), encoding);

const municipalities = JSON.parse(read('src/app/astrolabe/data/municipalities.json', 'utf8'));
const municipality = municipalities.find((m) => m.slug === slug);
if (!municipality) throw new Error(`No municipality with the slug "${slug}"`);

const fonts = {
  regular: read('public/fonts/archivo/Archivo-Regular.ttf', 'base64'),
  semiBold: read('public/fonts/archivo/Archivo-SemiBold.ttf', 'base64'),
};

// Timed from before the PDF code is loaded, as on the first download of the page.
const start = performance.now();
const { createPdf } = await import('../src/app/pdf/create-pdf.ts');
const data = await createPdf(municipality, fonts);
const first = performance.now() - start;
await createPdf(municipality, fonts);
const second = performance.now() - start - first;

mkdirSync(output, { recursive: true });
const file = join(output, `astrolabio-${slug}.pdf`);
writeFileSync(file, Buffer.from(data));
console.log(`${file}: ${data.byteLength} bytes`);
console.log(`Generation: ${first.toFixed(0)} ms first time, ${second.toFixed(0)} ms again`);
