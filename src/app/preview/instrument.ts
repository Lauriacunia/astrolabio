// What the flat drawing of the hero and its 3D view share: the primitives of each part, the frame
// around them and their colours. Kept small, so that the 3D chunk brings no drawing code.

import type { GroupPrimitive } from '../astrolabe/primitives';

/** The parts that are the same for every municipality, each turned as it is shown. */
export interface SharedParts {
  rete: GroupPrimitive;
  /** The openwork rete, for the exploded view. */
  paperRete: GroupPrimitive;
  rule: GroupPrimitive;
  /** Seen from its own side, as `alidade` is: left and right swap against the front. */
  back: GroupPrimitive;
  alidade: GroupPrimitive;
  pinholeVane: GroupPrimitive;
  targetVane: GroupPrimitive;
}

/** Every part of one astrolabe. */
export interface Instrument extends SharedParts {
  front: GroupPrimitive;
}

/** Millimetres. One frame for every disc, with room for the throne, so that their pins line up. */
export const DISC = { width: 192, height: 222 };
/** The pin, this far below the middle of the frame. */
export const DISC_DROP = 15;

/** The colours of styles.scss, repeated because an image and a canvas cannot read the page's. */
export const VIOLET_BLUE = '#3d2be0';
export const LIGHT_VIOLET = '#8478ea';
export const LAVENDER = '#a99dff';
export const STARLIGHT = '#f4f3fa';
