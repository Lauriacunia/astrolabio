// Writes src/app/astrolabe/data/font-widths.json, the widths of the letters of Archivo.
//   npm run generate:font-widths
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import './register-typescript.mjs';

const root = join(import.meta.dirname, '..');
const { serializeFontWidths } = await import('../src/app/pdf/font-widths.ts');
const read = (weight) =>
  new Uint8Array(readFileSync(join(root, `public/fonts/archivo/Archivo-${weight}.ttf`)));

writeFileSync(
  join(root, 'src/app/astrolabe/data/font-widths.json'),
  serializeFontWidths(read('Regular'), read('SemiBold')),
);
