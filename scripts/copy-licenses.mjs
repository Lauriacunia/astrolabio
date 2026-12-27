// Part of `npm run build`: Angular writes the licences of the bundled packages outside the folder
// that is published.
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

const output = join(import.meta.dirname, '..', 'dist', 'astrolabio');
const file = '3rdpartylicenses.txt';
copyFileSync(join(output, file), join(output, 'browser', file));
