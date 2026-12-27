// What the page shows of an astrolabe. Apart from drawings.ts, so that the page can name these
// without loading the drawing code.

import type { Municipality } from '../astrolabe/data/types';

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

/** The drawings that are the same for every municipality. */
export interface Parts {
  rule: Drawing;
  filmRete: Drawing;
  paperRete: Drawing;
  back: Drawing;
  alidade: Drawing;
  /** Counted on the drawings of the two retes. */
  filmStars: number;
  paperStars: number;
  paperOpenings: number;
}

export interface Preview {
  municipality: Municipality;
  /** Plate, rete and rule together, for the night sky of no particular hour. */
  assembled: Drawing;
  /** The front of the mother with the plate, in the colour for a light background. */
  plate: Drawing;
  callouts: Callout[];
  facts: Fact[];
  latitude: string;
  plateRadius: string;
  /** The front in the colour for the night background. */
  front: Drawing;
  parts: Parts;
}
