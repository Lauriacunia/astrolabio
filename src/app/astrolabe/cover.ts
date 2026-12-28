// The front cover of the PDF: the mark, the title, the municipality and the astrolabe in
// perspective with its plate. White paper, the violet-blue of the brand, and no large dark areas.

import { brandSignature, signatureWidth } from './brand-mark';
import { coverText } from './data/instructions-text';
import { AUTHOR } from './data/page-text';
import { textWidth } from './font-metrics';
import { coverModel, type ModelParts } from './model';
import { PAGE, buildSheet, fromCorner, type Page } from './page';
import type { Colours, Primitive } from './primitives';
import { group, textAt } from './shapes';

const INK = '#12111a';
const VIOLET = '#3d2be0';
const LINE_VIOLET = '#8478ea';
const DEEP = '#2a2170';

export const COVER_COLOURS: Colours = {
  // The words of the cover. `label` is also the lettering of the plate.
  title: VIOLET,
  strong: INK,
  label: DEEP,
  'logo-large': VIOLET,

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

/** Distances from the top of the paper to the middle of each line. */
const ROWS = { brand: 17, title: 38, place: 61, latitude: 71, tagline: 278 };
/** Widest a line may be, and its largest size. */
const TEXT_WIDTH = 176;
const TITLE_SIZE = 27;
const PLACE_SIZE = 9;
const LATITUDE_SIZE = 4.6;
const TAGLINE_SIZE = 4.6;
const BRAND_SIZE = 6.5;

/** Where the astrolabe goes, from the left and from the top of the paper. */
export const MODEL_AREA = { left: 22, top: 79, width: 166, height: 193 };

/** A line in the middle of the paper, written smaller than `size` if it would be too wide. */
function centred(
  text: string,
  top: number,
  size: number,
  style: 'title' | 'strong' | 'label',
): Primitive {
  const widest = TEXT_WIDTH / textWidth(text, 1, style !== 'label');
  // Rounded down, so that it still fits.
  const fitted = Math.min(size, Math.floor(widest * 100) / 100);
  return { ...textAt(text, fromCorner(PAGE.width / 2, top), fitted), style };
}

export interface CoverValues {
  place: string;
  latitude: string;
  parts: ModelParts;
}

export function buildCover({ place, latitude, parts }: CoverValues): Page {
  const text = coverText({ place, latitude });
  const signature = signatureWidth(BRAND_SIZE, 'logo-large');
  const { left, top, width, height } = MODEL_AREA;

  const page = buildSheet(
    [
      brandSignature((PAGE.width + signature) / 2, ROWS.brand, {
        lineSize: BRAND_SIZE,
        nameSize: BRAND_SIZE,
        markStyle: 'logo-large',
      }),
      centred(text.title, ROWS.title, TITLE_SIZE, 'title'),
      centred(text.place, ROWS.place, PLACE_SIZE, 'strong'),
      centred(text.latitude, ROWS.latitude, LATITUDE_SIZE, 'label'),
      group(
        'model',
        coverModel(parts, {
          left: fromCorner(left, 0).x,
          bottom: fromCorner(0, top + height).y,
          width,
          height,
        }),
      ),
      centred(text.tagline, ROWS.tagline, TAGLINE_SIZE, 'label'),
    ],
    AUTHOR,
  );
  return { ...page, colours: COVER_COLOURS };
}
