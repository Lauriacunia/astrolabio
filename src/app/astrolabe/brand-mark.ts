// The signature of Astrolab: the mark of public/logo.svg as vector lines, and the name.

import { textWidth } from './font-metrics';
import { fromCorner } from './page';
import {
  BASELINE_OFFSET,
  STROKES,
  type PathCommand,
  type PathPrimitive,
  type Primitive,
} from './primitives';
import type { Point } from './projection';
import { arcToCubics, group } from './shapes';

export const BRAND_NAME = 'Astrolab';

/** Width of the lines of the mark in the units of logo.svg. */
const LINE = 4;
/** What the mark covers, lines included, in the units of logo.svg. */
const BOX = { left: 10, top: 6, width: 44, height: 56 };
/** Between the mark and the name, as a fraction of the size of the name. */
const GAP = 0.375;

/** The style of the lines, which also sets how large the mark is. */
export type MarkStyle = 'logo' | 'logo-large';

/** Millimetres to a unit of logo.svg, so that its lines get the width of their style. */
const unitOf = (style: MarkStyle): number => STROKES[style].width / LINE;

/** The whole width of the signature. */
export const signatureWidth = (nameSize: number, style: MarkStyle = 'logo'): number =>
  textWidth(BRAND_NAME, nameSize, true) + GAP * nameSize + BOX.width * unitOf(style);

type Coordinates = readonly [number, number];

/** The mark with its top left corner `left` and `top` millimetres from that of the paper. */
function mark(left: number, top: number, style: MarkStyle): PathPrimitive[] {
  const unit = unitOf(style);
  const at = ([x, y]: Coordinates): Point =>
    fromCorner(left + (x - BOX.left) * unit, top + (y - BOX.top) * unit);
  const move = (to: Coordinates): PathCommand => ({ type: 'move', to: at(to) });
  const line = (to: Coordinates): PathCommand => ({ type: 'line', to: at(to) });
  const curve = (c1: Coordinates, c2: Coordinates, to: Coordinates): PathCommand => ({
    type: 'curve',
    control1: at(c1),
    control2: at(c2),
    to: at(to),
  });
  const close: PathCommand = { type: 'close' };

  /** An arc from the current point. `anticlockwise` is as seen on the page. */
  const arc = (
    centre: Coordinates,
    radius: number,
    from: Coordinates,
    to: Coordinates,
    anticlockwise: boolean,
  ): PathCommand[] => {
    const middle = at(centre);
    const angle = (point: Point) => Math.atan2(point.y - middle.y, point.x - middle.x);
    const start = angle(at(from));
    const turn = (angle(at(to)) - start + 2 * Math.PI) % (2 * Math.PI);
    const sweep = anticlockwise ? turn : turn - 2 * Math.PI;
    return arcToCubics(middle, radius * unit, start, sweep).slice(1);
  };
  /** How far above or below its chord the centre of an arc lies. */
  const rise = (radius: number, halfChord: number) => Math.sqrt(radius ** 2 - halfChord ** 2);

  const bowl: Coordinates = [13.14, 33.33];
  const bowlEnd: Coordinates = [50.86, 33.33];
  const neck: Coordinates = [27, 20.64];
  const neckEnd: Coordinates = [37, 20.64];
  const half = (bowlEnd[0] - bowl[0]) / 2;

  return [
    {
      kind: 'path',
      style,
      filled: true,
      commands: [
        // The water in the bowl.
        move(bowl),
        ...arc([32, bowl[1] - rise(22, half)], 22, bowl, bowlEnd, true),
        ...arc([32, bowl[1] + rise(20, half)], 20, bowlEnd, bowl, false),
        close,
        // The star.
        move([32, 23]),
        curve([32.56, 29.9], [33.6, 30.94], [40.5, 31.5]),
        curve([33.6, 32.06], [32.56, 33.1], [32, 40]),
        curve([31.44, 33.1], [30.4, 32.06], [23.5, 31.5]),
        curve([30.4, 30.94], [31.44, 29.9], [32, 23]),
        close,
      ],
    },
    {
      kind: 'path',
      style,
      commands: [
        move([neck[0], 8]),
        line(neck),
        ...arc([32, neck[1] + rise(20, 5)], 20, neck, neckEnd, true),
        line([neckEnd[0], 8]),
        // The rim, longer by half a line at each end, where logo.svg has round ends.
        move([21.5 - LINE / 2, 8]),
        line([42.5 + LINE / 2, 8]),
      ],
    },
  ];
}

/**
 * The mark and the name at the end of a line of text of `lineSize`, which is centred `middle` mm
 * from the top of the paper and ends `right` mm from its left. The name shares its baseline.
 */
export function brandSignature(
  right: number,
  middle: number,
  {
    lineSize,
    nameSize,
    markStyle = 'logo',
  }: { lineSize: number; nameSize: number; markStyle?: MarkStyle },
): Primitive {
  const nameLeft = right - textWidth(BRAND_NAME, nameSize, true);
  const size = {
    width: BOX.width * unitOf(markStyle),
    height: BOX.height * unitOf(markStyle),
  };
  const baseline = middle + BASELINE_OFFSET * lineSize;
  return group('brand', [
    ...mark(nameLeft - GAP * nameSize - size.width, middle - size.height / 2, markStyle),
    {
      kind: 'text',
      text: BRAND_NAME,
      position: fromCorner(right, baseline - BASELINE_OFFSET * nameSize),
      size: nameSize,
      anchor: 'end',
      rotation: 0,
      style: 'strong',
    },
  ]);
}
