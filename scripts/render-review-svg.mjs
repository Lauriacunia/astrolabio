// Development only: writes review drawings for Porto as SVG files.
//   node scripts/render-review-svg.mjs <output folder>
// Node strips the TypeScript types itself; the hook below adds the missing ".ts" extensions.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';

registerHooks({
  resolve: (specifier, context, next) => {
    const bare = /^\.{1,2}\/(?!.*\.[a-z]+$)/.test(specifier);
    const result = next(bare ? `${specifier}.ts` : specifier, context);
    return result.url.endsWith('.ts') ? { ...result, format: 'module-typescript' } : result;
  },
});

const astrolabe = '../src/app/astrolabe';
const load = (name) => import(`${astrolabe}/${name}.ts`);
const { buildFront } = await load('front');
const { buildFilmRete, starPoint } = await load('film-rete');
const { renderSvg } = await load('svg');
const { clockToUtc, siderealAngle } = await load('clock-time');
const { altitudeAt } = await load('projection');
const { toDegrees, toRadians } = await load('constants');

const json = (name) =>
  JSON.parse(readFileSync(join(import.meta.dirname, astrolabe, 'data', name), 'utf8'));
const porto = json('municipalities.json').find((m) => m.slug === 'porto');
const catalogue = json('stars.json');

const output = process.argv[2];
if (!output) throw new Error('Give an output folder');
mkdirSync(output, { recursive: true });

const latitude = toRadians(porto.latitude);
const front = buildFront({
  latitude,
  labels: {
    place: porto.name,
    latitude: `${porto.latitude.toFixed(2)}° N`,
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'W',
  },
});
const rete = buildFilmRete(catalogue);

const instant = clockToUtc({ year: 2027, month: 1, day: 15 }, 21, porto.timeZone);
const turn = siderealAngle(instant, toRadians(porto.longitude));
const turned = { ...rete, rotation: -turn };

const violet = Object.fromEntries(
  [
    'edge',
    'equator',
    'ecliptic',
    'ecliptic-band',
    'ecliptic-tick',
    'zodiac',
    'constellation',
    'star',
    'label',
  ].map((name) => [`rete-${name}`, '#3D2BE0']),
);
const write = (name, elements, colours) =>
  writeFileSync(join(output, name), renderSvg(elements, { size: 192, colours }));

write('porto-front.svg', [front]);
write('porto-film-rete.svg', [rete]);
write('porto-overlay-2027-01-15-21h.svg', [front, turned], violet);

console.log(
  `UTC ${instant.toISOString()}, local sidereal time ${(toDegrees(turn) / 15).toFixed(4)} h`,
);
for (const name of [
  'Sirius',
  'Capella',
  'Rigel',
  'Procyon',
  'Vega',
  'Betelgeuse',
  'Aldebaran',
  'Polaris',
]) {
  const star = catalogue.stars.find((s) => s.name === name);
  const { x, y } = starPoint(star);
  const point = {
    x: x * Math.cos(-turn) - y * Math.sin(-turn),
    y: x * Math.sin(-turn) + y * Math.cos(-turn),
  };
  console.log(
    `${name.padEnd(11)} x=${point.x.toFixed(2)} y=${point.y.toFixed(2)} altitude read from drawing ${toDegrees(altitudeAt(point, latitude)).toFixed(3)}°`,
  );
}
