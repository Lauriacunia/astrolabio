// What the page shows of an astrolabe. Apart from drawings.ts, so that the page can name these
// without loading the drawing code.

import type { Municipality } from '../astrolabe/data/types';
import type { Instrument, SharedParts } from './instrument';

export interface Drawing {
  /** The SVG as a `data:` address, for an image: no script can run in it. */
  url: string;
  /** Millimetres: the size of the image, and so its proportions. */
  width: number;
  height: number;
}

/** A named point of a drawing, in percent from its left and from its top. */
export interface Callout {
  label: string;
  x: number;
  y: number;
}

export interface Fact {
  label: string;
  value: string;
}

/** A number shown large, with what it means. */
export interface Highlight extends Fact {
  note: string;
}

/** The drawings that are the same for every municipality. */
export interface Parts {
  /** The primitives of these parts, as they are put together. */
  assembly: SharedParts;
  rule: Drawing;
  filmRete: Drawing;
  paperRete: Drawing;
  back: Drawing;
  alidade: Drawing;
  /** The two retes as line drawings, for a light background. */
  filmFigure: Drawing;
  paperFigure: Drawing;
  /** The steps that are the same everywhere, by their place; the others have none here. */
  steps: readonly (Drawing | undefined)[];
  /** Counted on the drawings of the two retes. */
  filmStars: number;
  paperStars: number;
  paperOpenings: number;
}

export interface Preview {
  municipality: Municipality;
  /** Plate, rete and rule together, for the night sky of no particular hour. */
  assembled: Drawing;
  /** The primitives of the same astrolabe, for the 3D view. */
  instrument: Instrument;
  /** The front of the mother with the plate, in the colour for a light background. */
  plate: Drawing;
  callouts: Callout[];
  highlights: Highlight[];
  facts: Fact[];
  /** One drawing for each assembly step. */
  steps: Drawing[];
  latitude: string;
  plateRadius: string;
  /** The front in the colour for the night background. */
  front: Drawing;
  parts: Parts;
}
