// What the front and the back of the mother share: the cut outline with its throne and
// suspension hole, the balance marks and the centre mark (docs/parts-spec.md, sections 1 and 3).
// It is symmetrical about x = 0, so the two sheets match when glued back to back.

import { pointOnCircle } from './clip';
import { DEGREE, MOTHER_RADIUS } from './constants';
import type { GroupPrimitive, Primitive } from './primitives';
import { ORIGIN, type Circle, type Point } from './projection';
import { line } from './shapes';

/** The outline leaves the edge of the disc this far from the axis. */
const THRONE_HALF_WIDTH = 25;
/** Circle that closes the top of the throne. The hole is at its centre. */
const THRONE_TOP: Circle = { centre: { x: 0, y: 115 }, radius: 10 };
const HOLE_RADIUS = 2.5;
/** Half the arms of the cross at the centre of the hole, where a pin goes to align the sheets. */
const HOLE_CROSS = 1.2;

/** Tilt shown by each pair of balance marks, and the length of the mark. */
const BALANCE_MARKS = [
  { tilt: 0, length: 1.35 },
  { tilt: 0.5 * DEGREE, length: 0.8 },
  { tilt: DEGREE, length: 0.8 },
];

function throne(): Primitive[] {
  const half = Math.asin(THRONE_HALF_WIDTH / MOTHER_RADIUS);
  const join: Point = { x: THRONE_HALF_WIDTH, y: MOTHER_RADIUS * Math.cos(half) };
  // The straight side touches the top circle: direction of that point from its centre.
  const { centre, radius } = THRONE_TOP;
  const touch =
    Math.atan2(join.y - centre.y, join.x - centre.x) +
    Math.acos(radius / Math.hypot(join.x - centre.x, join.y - centre.y));
  const tangent = pointOnCircle(THRONE_TOP, touch);
  const mirrored = ({ x, y }: Point): Point => ({ x: -x, y });
  const disc = { centre: ORIGIN, radius: MOTHER_RADIUS };

  return [
    {
      kind: 'arc',
      ...disc,
      start: Math.PI / 2 + half,
      sweep: 2 * Math.PI - 2 * half,
      style: 'edge',
    },
    // Under the throne the circle is only a printed line: the card goes on.
    { kind: 'arc', ...disc, start: Math.PI / 2 - half, sweep: 2 * half, style: 'dial' },
    { kind: 'line', from: join, to: tangent, style: 'edge' },
    { kind: 'line', from: mirrored(join), to: mirrored(tangent), style: 'edge' },
    { kind: 'arc', ...THRONE_TOP, start: touch, sweep: Math.PI - 2 * touch, style: 'edge' },
    { kind: 'circle', centre, radius: HOLE_RADIUS, style: 'edge' },
    line(centre.x - HOLE_CROSS, centre.y, centre.x + HOLE_CROSS, centre.y, 'mark'),
    line(centre.x, centre.y - HOLE_CROSS, centre.x, centre.y + HOLE_CROSS, 'mark'),
  ];
}

/** Where a thread hanging from the hole crosses the bottom edge at each tilt. */
function balanceMarks(): Primitive[] {
  const drop = THRONE_TOP.centre.y + MOTHER_RADIUS;
  return BALANCE_MARKS.flatMap(({ tilt, length }) =>
    (tilt ? [-1, 1] : [1]).map((side): Primitive => {
      const x = side * drop * Math.tan(tilt);
      const y = -Math.sqrt(MOTHER_RADIUS ** 2 - x * x);
      return { kind: 'line', from: { x, y }, to: { x, y: y + length }, style: 'mark' };
    }),
  );
}

export function motherOutline(): GroupPrimitive {
  return {
    kind: 'group',
    name: 'outline',
    rotation: 0,
    children: [...throne(), ...balanceMarks()],
  };
}

/** Where the split pin goes. A needle through both marks aligns the two sheets. */
export function centreMark(): Primitive[] {
  return [
    { kind: 'circle', centre: ORIGIN, radius: 1.2, style: 'mark' },
    { kind: 'line', from: { x: -0.7, y: 0 }, to: { x: 0.7, y: 0 }, style: 'mark' },
    { kind: 'line', from: { x: 0, y: -0.7 }, to: { x: 0, y: 0.7 }, style: 'mark' },
  ];
}
