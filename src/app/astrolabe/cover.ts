// The front cover of the PDF: the mark, the title, the municipality and the astrolabe in
// perspective with its plate. White paper, the violet-blue of the brand, and no large dark areas.

import { brandSignature, signatureWidth } from './brand-mark';
import { coverText } from './data/instructions-text';
import { AUTHOR } from './data/page-text';
import { coverModel, type ModelParts } from './model';
import { buildSheet, type Page } from './page';
import { fromCorner } from './paper';
import { FURNITURE_COLOURS, bracketed, segment, words } from './page-kit';
import { BASELINE_OFFSET, type Colours, type Primitive } from './primitives';
import { group, wrapText } from './shapes';

const INK = '#12111a';
const VIOLET = '#3d2be0';
const LINE_VIOLET = '#8478ea';
const DEEP = '#2a2170';

export const COVER_COLOURS: Colours = {
  ...FURNITURE_COLOURS,
  // The words of the cover. `label` is also the lettering of the plate.
  title: VIOLET,
  strong: INK,
  label: DEEP,
  logo: VIOLET,

  // Engraved lines.
  tropic: LINE_VIOLET,
  altitude: LINE_VIOLET,
  'altitude-major': VIOLET,
  azimuth: LINE_VIOLET,
  twilight: LINE_VIOLET,
  axis: LINE_VIOLET,
  horizon: VIOLET,
  dial: DEEP,
  'dial-tick': DEEP,
  mark: VIOLET,
  'cardinal-tick': VIOLET,

  'rete-edge': INK,
  'rete-equator': INK,
  'rete-ecliptic': INK,
  'rete-ecliptic-band': INK,
  'rete-ecliptic-tick': INK,
  'rete-zodiac': INK,
  'rete-constellation': '#57527a',
  'rete-star': INK,
  'rete-label': INK,

  // Solids.
  'model-limb': '#e9e6ff',
  'model-plate': '#fbfaff',
  'model-shadow': '#d9d5f4',
  'model-vane': '#cbc4ff',
  'model-blade': '#d6d0ff',
  'model-rete': '#bbb2ff',
  'model-pin': '#7565ee',
  'model-wall-1': '#22167a',
  'model-wall-2': '#2f21a8',
  'model-wall-3': VIOLET,
  'model-wall-4': '#6a5ae8',
  'model-wall-5': '#8f82f2',
  'model-edge': '#1c1266',
};

/** Where the astrolabe goes, from the left and from the top of the paper. */
export const MODEL_AREA = { left: 27, top: 28, width: 156, height: 180 };

/** A pale grid of dots behind the astrolabe. */
const GRID = { left: 12, top: 24, step: 6, columns: 32, rows: 32, radius: 0.17 };
const MARGIN = 15;
/** The mark is 9 mm high from 11 mm down, and the name stands on the baseline at 18. */
const BRAND = { line: 7.3, middle: 15.5, name: 4.6 };
const TITLE = { left: 13, baseline: 249, size: 33 };
const FOOT = { hairline: 257, column: 128, bottom: 280 };
const PLACE = { middle: 265, size: 9, smallest: 7, width: 108, lineHeight: 8.5 };
const TAGLINE = { left: 133, top: 265, size: 4, lineHeight: 6 };

const grid = (): Primitive =>
  group(
    'grid',
    Array.from({ length: GRID.columns * GRID.rows }, (_, i): Primitive => ({
      kind: 'circle',
      centre: fromCorner(
        GRID.left + (i % GRID.columns) * GRID.step,
        GRID.top + Math.floor(i / GRID.columns) * GRID.step,
      ),
      radius: GRID.radius,
      style: 'grid',
      filled: true,
    })),
  );

/** The name of the municipality, large: on two lines if it would have to be small on one. */
function placeName(place: string): Primitive[] {
  const { middle, size, smallest, width, lineHeight } = PLACE;
  const one = words(place, MARGIN, middle + 3, { size, width, style: 'strong' });
  if (one.size >= smallest) return [one];
  return wrapText(place, size - 1, width - 6).map((line, i) =>
    words(line, MARGIN, middle + i * lineHeight, { size: size - 1, style: 'strong' }),
  );
}

export interface CoverValues {
  place: string;
  latitude: string;
  parts: ModelParts;
}

export function buildCover({ place, latitude, parts }: CoverValues): Page {
  const text = coverText({ place, latitude });
  const { left, top, width, height } = MODEL_AREA;
  const signed = MARGIN + signatureWidth(BRAND.name);

  const page = buildSheet(
    [
      grid(),
      brandSignature(signed, BRAND.middle, {
        lineSize: BRAND.line,
        nameSize: BRAND.name,
      }),
      words(bracketed(text.latitude), 195, 17, { size: 2.8, style: 'accent', anchor: 'end' }),
      group(
        'model',
        coverModel(parts, {
          left: fromCorner(left, 0).x,
          bottom: fromCorner(0, top + height).y,
          width,
          height,
        }),
      ),
      words(bracketed(text.scale), MARGIN, 214, { size: 2.8, style: 'accent' }),
      words(text.title, TITLE.left, TITLE.baseline - BASELINE_OFFSET * TITLE.size, {
        size: TITLE.size,
        style: 'title',
      }),
      segment([MARGIN, FOOT.hairline], [195, FOOT.hairline]),
      segment([FOOT.column, FOOT.hairline], [FOOT.column, FOOT.bottom]),
      ...placeName(text.place),
      ...text.tagline.map((line, i) =>
        words(line, TAGLINE.left, TAGLINE.top + i * TAGLINE.lineHeight, {
          size: TAGLINE.size,
          style: 'muted',
        }),
      ),
    ],
    AUTHOR,
  );
  return { ...page, colours: COVER_COLOURS };
}
