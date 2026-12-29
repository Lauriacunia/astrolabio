// Neutral drawing primitives. The SVG preview and the PDF both render them.
//
// Contract for renderers:
// - Lengths are millimetres. The origin is the centre of the instrument, +x right and +y UP.
//   Renderers for SVG or jsPDF, where y grows downwards, negate y.
// - Angles are radians, anticlockwise from +x, as seen on the page.
// - A style name carries meaning, not colour. Renderers take the paint of a shape from `paintOf`
//   and the line ends from LINE_ENDS, so that they cannot disagree. `filled` shapes and text are
//   painted solid. A page may give its own colours by style name (`Page.colours`), which the
//   renderers hand to `paintOf`; a style it does not name is black.
// - Shapes are opaque and painted in order, so a later one hides what is under it.
// - A text with a `matrix` is mapped by it around `position`, after its own `rotation` and before
//   the rotation of its groups: it lies in a tilted plane. Text is set in Archivo at the weight of `weightOf`, without kerning or
//   ligatures.
// - Geometry is already clipped. Renderers must not add clip paths or background masks.
// - `size` is the font size (em) in millimetres. Text is centred vertically on its anchor point:
//   its baseline lies BASELINE_OFFSET × `size` below the anchor, towards the foot of the letters.
// - Paths use only move, line, cubic Bézier and close, which SVG and jsPDF both support.

import type { Point } from './projection';

/**
 * How far below its anchor point the baseline of a text lies, as a fraction of the font size.
 * Half the cap height of Archivo (OS/2 `sCapHeight` 686 of 1000 units per em, the same at every
 * width), so that capitals and digits, which are all that height, are centred on the anchor.
 */
export const BASELINE_OFFSET = 0.343;

export interface Stroke {
  width: number;
  /** Dash and gap lengths in millimetres. */
  dash?: readonly number[];
  /** Weight of a text; regular where not given. */
  weight?: 600;
}

export const STROKES = {
  edge: { width: 0.35 },
  dial: { width: 0.15 },
  'dial-tick': { width: 0.12 },
  tropic: { width: 0.2 },
  horizon: { width: 0.6 },
  altitude: { width: 0.1 },
  'altitude-major': { width: 0.22 },
  azimuth: { width: 0.1 },
  twilight: { width: 0.2, dash: [1.4, 0.9] },
  axis: { width: 0.15 },
  mark: { width: 0.2 },
  /** What surrounds the parts and the reading matter: words. */
  accent: { width: 0 },
  'accent-strong': { width: 0, weight: 600 },
  muted: { width: 0 },
  /** A number on a filled dot. */
  'on-dot': { width: 0, weight: 600 },
  /** What surrounds them: pale areas, filled dots, hairlines and the dashed path. */
  tint: { width: 0 },
  dot: { width: 0 },
  grid: { width: 0 },
  hairline: { width: 0.2 },
  box: { width: 0.35 },
  'box-thick': { width: 0.8 },
  path: { width: 0.35, dash: [1.4, 1.2] },
  /** The small drawings of the two retes on page 1. */
  mini: { width: 0.08 },
  /** Where card is folded, not cut. */
  fold: { width: 0.15, dash: [1, 0.7] },
  'cardinal-tick': { width: 0.35 },
  label: { width: 0 },
  /** The title of a page. */
  title: { width: 0, weight: 600 },
  /** Words that stand out in running text. */
  strong: { width: 0, weight: 600 },
  /** Borders and rules of the text pages. */
  frame: { width: 0.2 },
  'frame-thick': { width: 0.8 },
  'rete-edge': { width: 0.3 },
  'rete-equator': { width: 0.15 },
  'rete-ecliptic': { width: 0.4 },
  'rete-ecliptic-band': { width: 0.15 },
  'rete-ecliptic-tick': { width: 0.1 },
  'rete-zodiac': { width: 0.3 },
  'rete-constellation': { width: 0.15 },
  'rete-star': { width: 0 },
  'rete-label': { width: 0 },
  /** The mark of Astrolab on the cover and on page 1, 9 mm high. */
  logo: { width: 0.643 },
  /** The astrolabe in perspective on the front cover: its solid faces, and their outlines. */
  'model-limb': { width: 0 },
  'model-plate': { width: 0 },
  'model-shadow': { width: 0 },
  'model-vane': { width: 0.1 },
  'model-blade': { width: 0 },
  'model-rete': { width: 0 },
  'model-pin': { width: 0 },
  /** Side walls, from the one turned furthest from the light to the one that faces it. */
  'model-wall-1': { width: 0.1 },
  'model-wall-2': { width: 0.1 },
  'model-wall-3': { width: 0.1 },
  'model-wall-4': { width: 0.1 },
  'model-wall-5': { width: 0.1 },
  'model-edge': { width: 0.2 },
} as const satisfies Record<string, Stroke>;

export type StyleName = keyof typeof STROKES;

/** How lines end and meet. */
export const LINE_ENDS = { cap: 'butt', join: 'miter', miterLimit: 4 } as const;

/** Colours by style name; black where not given. */
export type Colours = Partial<Record<StyleName, string>>;

export type Paint =
  | { filled: true; colour: string }
  | { filled: false; colour: string; width: number; dash: readonly number[] };

export function paintOf(style: StyleName, filled: boolean, colours: Colours = {}): Paint {
  const colour = colours[style] ?? '#000';
  if (filled) return { filled, colour };
  const { width, dash = [] }: Stroke = STROKES[style];
  return { filled, colour, width, dash };
}

export function weightOf(style: StyleName): 400 | 600 {
  const { weight }: Stroke = STROKES[style];
  return weight ?? 400;
}

export type PathCommand =
  | { type: 'move'; to: Point }
  | { type: 'line'; to: Point }
  | { type: 'curve'; control1: Point; control2: Point; to: Point }
  | { type: 'close' };

export interface LinePrimitive {
  kind: 'line';
  from: Point;
  to: Point;
  style: StyleName;
}

export interface CirclePrimitive {
  kind: 'circle';
  centre: Point;
  radius: number;
  style: StyleName;
  filled?: boolean;
}

export interface ArcPrimitive {
  kind: 'arc';
  centre: Point;
  radius: number;
  start: number;
  /** Anticlockwise, more than 0 and less than 2π. */
  sweep: number;
  style: StyleName;
}

export interface PathPrimitive {
  kind: 'path';
  commands: PathCommand[];
  style: StyleName;
  filled?: boolean;
}

/** A linear map of the plane: (x, y) goes to (xx·x + xy·y, yx·x + yy·y), with +y up. */
export interface LinearMap {
  xx: number;
  xy: number;
  yx: number;
  yy: number;
}

export interface TextPrimitive {
  kind: 'text';
  position: Point;
  text: string;
  size: number;
  anchor: 'start' | 'middle' | 'end';
  /** Anticlockwise rotation around `position`. */
  rotation: number;
  /** Maps the letters around `position`, to set a text in a tilted plane. */
  matrix?: LinearMap;
  style: StyleName;
  /**
   * The address of a clickable link. Where it is written in `text`, only that part of it is
   * clickable; otherwise all of it is.
   */
  link?: string;
}

/** Text that follows a circle, centred on `angle`. `radius` is the middle of the letters. */
export interface ArcTextPrimitive {
  kind: 'arc-text';
  centre: Point;
  radius: number;
  angle: number;
  /** `outward`: letter tops point away from the centre. `inward`: towards it. */
  orientation: 'outward' | 'inward';
  text: string;
  size: number;
  style: StyleName;
}

export interface GroupPrimitive {
  kind: 'group';
  name: string;
  /** Anticlockwise rotation of all children around the origin. */
  rotation: number;
  children: Primitive[];
}

export type Primitive =
  | LinePrimitive
  | CirclePrimitive
  | ArcPrimitive
  | PathPrimitive
  | TextPrimitive
  | ArcTextPrimitive
  | GroupPrimitive;

/** All primitives of a tree that are not groups. Group rotations are NOT applied. */
export function flatten(primitive: Primitive): Exclude<Primitive, GroupPrimitive>[] {
  return primitive.kind === 'group' ? primitive.children.flatMap(flatten) : [primitive];
}
