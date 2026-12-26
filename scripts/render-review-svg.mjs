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
const { buildBack } = await load('back');
const { buildFront } = await load('front');
const { buildFilmRete, starPoint } = await load('film-rete');
const { buildPaperRete } = await load('paper-rete');
const { buildDiscPage, buildPartsPage } = await load('page');
const { renderSvg } = await load('svg');
const { clockToUtc, siderealAngle } = await load('clock-time');
const { altitudeAt } = await load('projection');
const { STROKES } = await load('primitives');
const { BRIGHT_STARS_J2000, SAMPLE_PAGE_TEXT, SAMPLE_SUN_WARNINGS, rotate } = await load('testing');
const { MONTH_NAMES, PART_NAMES, SIGN_NAMES, STAR_NAMES } = await load('data/names');
const { toDegrees, toRadians } = await load('constants');
const { formatLatitude } = await load('format');

const json = (name) =>
  JSON.parse(readFileSync(join(import.meta.dirname, astrolabe, 'data', name), 'utf8'));
const porto = json('municipalities.json').find((m) => m.slug === 'porto');
const catalogue = json('stars.json');

// Cardinal points for the review drawings. The app takes its own from the translations.
const CARDINALS = {
  'pt-PT': { north: 'N', south: 'S', east: 'E', west: 'O' },
  es: { north: 'N', south: 'S', east: 'E', west: 'O' },
  en: { north: 'N', south: 'S', east: 'E', west: 'W' },
};

const [output, locale = 'pt-PT'] = process.argv.slice(2);
if (!output) throw new Error('Give an output folder');
const cardinals = CARDINALS[locale];
if (!cardinals) throw new Error(`Unknown locale: ${locale}`);
mkdirSync(output, { recursive: true });

const latitude = toRadians(porto.latitude);
const front = buildFront({
  latitude,
  labels: {
    place: porto.name,
    latitude: formatLatitude(porto.latitude, locale),
    ...cardinals,
    twilight: PART_NAMES.twilight[locale],
    equator: PART_NAMES.equator[locale],
    tropicOfCancer: PART_NAMES.tropicOfCancer[locale],
    tropicOfCapricorn: PART_NAMES.tropicOfCapricorn[locale],
  },
});
const back = buildBack({
  labels: {
    signs: SIGN_NAMES.map((name) => name[locale]),
    months: MONTH_NAMES.map((name) => name[locale]),
    sunWarning: SAMPLE_SUN_WARNINGS[locale],
  },
});
const starLabel = (star) => STAR_NAMES[star.id]?.[locale] ?? star.name;
const rete = buildFilmRete({ ...catalogue, starLabel });
const paperRete = buildPaperRete({ ...catalogue, starLabel });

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
const text = SAMPLE_PAGE_TEXT[locale];
const pages = {
  front: buildDiscPage({ drawing: front, text: text.front }),
  back: buildDiscPage({ drawing: back, text: text.back }),
  'film-rete': buildDiscPage({ drawing: rete, text: text.rete }),
  'paper-rete': buildDiscPage({ drawing: paperRete, text: text.paperRete }),
  'rule-alidade': buildPartsPage({
    labels: {
      rule: PART_NAMES.rule[locale],
      alidade: PART_NAMES.alidade[locale],
      pinholeVane: text.vanes.pinhole,
      targetVane: text.vanes.target,
    },
    text: text.parts,
  }),
};

const write = (name, elements, options) =>
  writeFileSync(join(output, name), renderSvg(elements, options));

for (const [name, { width, height, elements }] of Object.entries(pages)) {
  write(`porto-page-${name}.svg`, elements, { size: { width, height } });
}
// The mother needs room for the throne, which reaches 125 mm above the centre.
write('porto-overlay-2027-01-15-21h.svg', [front, turned, ...table], {
  size: 256,
  colours: violet,
});
