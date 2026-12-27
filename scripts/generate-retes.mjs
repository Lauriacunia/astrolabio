// Writes src/app/astrolabe/data/retes.json, the precalculated film and paper retes.
//   npm run generate:retes
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import './register-typescript.mjs';

const astrolabe = join(import.meta.dirname, '../src/app/astrolabe');
const { buildRetes, serializeRetes } = await import('../src/app/astrolabe/retes.ts');
const catalogue = JSON.parse(readFileSync(join(astrolabe, 'data/stars.json'), 'utf8'));

writeFileSync(join(astrolabe, 'data/retes.json'), serializeRetes(buildRetes(catalogue)));
