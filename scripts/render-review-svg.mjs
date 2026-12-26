// Development only: writes review drawings for Porto as SVG files.
//   node scripts/render-review-svg.mjs <output folder> [pt-PT|es|en]
// Node strips the TypeScript types itself; the hook below adds the missing ".ts" extensions.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';

import { Body, DefineStar, Equator, Horizon, Observer } from 'astronomy-engine';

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
const { STROKES } = await load('primitives');
const { BRIGHT_STARS_J2000, rotate } = await load('testing');
const { toDegrees, toRadians } = await load('constants');
const { formatLatitude } = await load('format');

const json = (name) =>
  JSON.parse(readFileSync(join(import.meta.dirname, astrolabe, 'data', name), 'utf8'));
const porto = json('municipalities.json').find((m) => m.slug === 'porto');
const catalogue = json('stars.json');

// Sample labels for the review drawings. The app takes its own from the translations.
const SAMPLE_LABELS = {
  'pt-PT': {
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'O',
    twilight: 'crepúsculo',
    equator: 'equador',
    tropicOfCancer: 'trópico de Câncer',
    tropicOfCapricorn: 'trópico de Capricórnio',
  },
  es: {
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'O',
    twilight: 'crepúsculo',
    equator: 'ecuador',
    tropicOfCancer: 'trópico de Cáncer',
    tropicOfCapricorn: 'trópico de Capricornio',
  },
  en: {
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'W',
    twilight: 'twilight',
    equator: 'equator',
    tropicOfCancer: 'Tropic of Cancer',
    tropicOfCapricorn: 'Tropic of Capricorn',
  },
};

const [output, locale = 'pt-PT'] = process.argv.slice(2);
if (!output) throw new Error('Give an output folder');
const sample = SAMPLE_LABELS[locale];
if (!sample) throw new Error(`Unknown locale: ${locale}`);
mkdirSync(output, { recursive: true });

const latitude = toRadians(porto.latitude);
const front = buildFront({
  latitude,
  labels: {
    place: porto.name,
    latitude: formatLatitude(porto.latitude, locale),
    ...sample,
  },
});
const rete = buildFilmRete(catalogue);

const instant = clockToUtc({ year: 2027, month: 1, day: 15 }, 21, porto.timeZone);
const turn = siderealAngle(instant, toRadians(porto.longitude));
const turned = { ...rete, rotation: -turn };

// Altitudes of five bright stars: read from the drawing, and calculated with astronomy-engine
// from catalogue positions that are not the ones the drawing uses.
const observer = new Observer(porto.latitude, porto.longitude, 0);
const rows = BRIGHT_STARS_J2000.filter((s) => s.name !== 'Vega').map((reference) => {
  DefineStar(Body.Star1, reference.hours, reference.degrees, 1000);
  const equator = Equator(Body.Star1, instant, observer, true, true);
  const calculated = Horizon(instant, observer, equator.ra, equator.dec).altitude;
  const star = catalogue.stars.find((s) => s.name === reference.name);
  const read = toDegrees(altitudeAt(rotate(starPoint(star), -turn), latitude));
  return `${reference.name}: ${read.toFixed(2)}° / ${calculated.toFixed(2)}°`;
});
console.log(`UTC ${instant.toISOString()}, sidereal time ${(toDegrees(turn) / 15).toFixed(4)} h`);
console.log(`Altitude, drawing / calculated:\n${rows.join('\n')}`);

const table = ['Altitude: drawing / calculated', ...rows].map((text, i) => ({
  kind: 'text',
  text,
  position: { x: -95, y: 94 - i * 3.2 },
  size: 2.3,
  anchor: 'start',
  rotation: 0,
  style: 'rete-label',
}));

const reteStyles = Object.keys(STROKES).filter((name) => name.startsWith('rete-'));
const violet = Object.fromEntries(reteStyles.map((name) => [name, '#3D2BE0']));
const write = (name, elements, colours) =>
  writeFileSync(join(output, name), renderSvg(elements, { size: 192, colours }));

write('porto-front.svg', [front]);
write('porto-film-rete.svg', [rete]);
write('porto-overlay-2027-01-15-21h.svg', [front, turned, ...table], violet);
