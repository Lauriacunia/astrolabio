// Angular fails the build when a translation unit is missing, but silently falls back to the
// English text when a unit has no <target>. This check covers that second case.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = join(import.meta.dirname, '../src/locale');
const problems = [];

for (const file of readdirSync(folder).filter((name) => /^messages\..+\.xlf$/.test(name))) {
  const content = readFileSync(join(folder, file), 'utf8');
  for (const [, id, unit] of content.matchAll(
    /<trans-unit id="([^"]+)"[\s\S]*?>([\s\S]*?)<\/trans-unit>/g,
  )) {
    if (!/<target[^>]*>[\s\S]*?\S[\s\S]*?<\/target>/.test(unit)) {
      problems.push(`${file}: unit "${id}" has no translation`);
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
