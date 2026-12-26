// The rule (front), the alidade (back) and the two sighting vanes of the alidade
// (docs/parts-spec.md, section 2). The rule and the alidade have their origin at the pin. A vane
// strip has its own axes: x along the strip from one end, y across it from the centre line.

import { DEGREE, OBLIQUITY, toDegrees } from './constants';
import { CHARACTER_WIDTH } from './label-placement';
import { centreMark } from './outline';
import type { GroupPrimitive, Primitive, StyleName } from './primitives';
import { ORIGIN, declinationRadius, type Point } from './projection';
import { textAt } from './shapes';

/** Half length and width of the body, which lies below the fiducial edge `y = 0`. */
const TIP = 89.5;
const BODY = 10;
const HUB_RADIUS = 10;

/** Clear of the scale of the rule and of the glue tabs of the alidade. */
const PART_NAME = { y: -6, size: 3 };

const SCALE_NUMBER = { y: -5.2, size: 2.2 };

/** A strip is folded at these distances; the parts before the first and after the last are glued. */
const STRIP = { length: 44, width: 9, folds: [8, 22, 36] as const };
/** Both fall 8 mm above the alidade once the strip is folded. */
const SIGHT_POINTS = [16, 28];
const PINHOLE_RADIUS = 0.5;
const TARGET_RADII = [1, 2];
const CROSS_ARM = 2.5;
/** Cut across the middle fold: half of its length along the strip and of its width. */
const NOTCH = { halfLength: 2, halfWidth: 1.5 };
const VANE_NAME_SIZE = 1.8;

/** Where each wall stands, and where the glue tabs go, on the alidade. */
const WALL = 60;
const TAB_TOP = -0.5;

export type VaneKind = 'pinhole' | 'target';

const line = (x1: number, y1: number, x2: number, y2: number, style: StyleName): Primitive => ({
  kind: 'line',
  from: { x: x1, y: y1 },
  to: { x: x2, y: y2 },
  style,
});

const group = (name: string, children: Primitive[]): GroupPrimitive => ({
  kind: 'group',
  name,
  rotation: 0,
  children,
});

/** Cut path of both the rule and the alidade. The fiducial edge passes through the pin. */
export function toolOutline(): Primitive[] {
  return [
    line(HUB_RADIUS, 0, TIP, 0, 'edge'),
    line(TIP, 0, TIP - BODY, -BODY, 'edge'),
    line(TIP - BODY, -BODY, BODY - TIP, -BODY, 'edge'),
    line(BODY - TIP, -BODY, -TIP, 0, 'edge'),
    line(-TIP, 0, -HUB_RADIUS, 0, 'edge'),
    // The hub goes over the top, and interrupts the edge.
    { kind: 'arc', centre: ORIGIN, radius: HUB_RADIUS, start: 0, sweep: Math.PI, style: 'edge' },
  ];
}

/** Outline, pin mark and name. */
function tool(name: string): Primitive[] {
  return [
    group('outline', toolOutline()),
    group('centre-mark', centreMark()),
    group('name', [textAt(name, { x: 0, y: PART_NAME.y }, PART_NAME.size)]),
  ];
}

/** Length of the tick of a whole degree of declination, or 0 for none. */
function tickLength(degrees: number): number {
  if (degrees % 10 === 0 && degrees >= -20 && degrees <= 60) return 3.5;
  if (degrees % 5 === 0 && degrees >= -20 && degrees <= 65) return 2.5;
  return degrees >= -23 && degrees <= 30 ? 1.5 : 0;
}

/** Declination along the fiducial edge, mirrored on both arms. */
function declinationScale(): Primitive[] {
  const ticks: { degrees: number; length: number; numbered: boolean }[] = [
    // The edge of the rete, without a number.
    { degrees: -toDegrees(OBLIQUITY), length: 3.5, numbered: false },
  ];
  for (let degrees = -23; degrees <= 65; degrees++) {
    const length = tickLength(degrees);
    if (length) ticks.push({ degrees, length, numbered: length === 3.5 });
  }

  return ticks.flatMap(({ degrees, length, numbered }) =>
    [-1, 1].flatMap((side) => {
      const x = side * declinationRadius(degrees * DEGREE);
      const tick = line(x, 0, x, -length, length === 3.5 ? 'dial' : 'dial-tick');
      // A negative number takes the minus sign, not a hyphen.
      const value = String(degrees).replace('-', '−');
      return numbered ? [tick, textAt(value, { x, y: SCALE_NUMBER.y }, SCALE_NUMBER.size)] : [tick];
    }),
  );
}

export function buildRule({ name }: { name: string }): GroupPrimitive {
  return group('rule', [...tool(name), group('declination-scale', declinationScale())]);
}

/** Outline of the two glue tabs of a vane, with the line where the wall stands. */
function glueTabs(side: number): Primitive[] {
  const tab = STRIP.folds[0];
  const [near, wall, far] = [side * (WALL - tab), side * WALL, side * (WALL + tab)];
  const bottom = TAB_TOP - STRIP.width;
  return [
    line(near, TAB_TOP, far, TAB_TOP, 'dial'),
    line(near, bottom, far, bottom, 'dial'),
    ...[near, wall, far].map((x) => line(x, bottom, x, TAB_TOP, 'dial')),
  ];
}

export function buildAlidade({ name }: { name: string }): GroupPrimitive {
  return group('alidade', [...tool(name), group('glue-tabs', [...glueTabs(-1), ...glueTabs(1)])]);
}

/** The hole, or the cross and circles of the target, at a sight point. */
function sightPoint(kind: VaneKind, x: number): Primitive[] {
  const circle = (radius: number): Primitive => ({
    kind: 'circle',
    centre: { x, y: 0 },
    radius,
    style: 'mark',
  });
  if (kind === 'pinhole') return [circle(PINHOLE_RADIUS)];
  return [
    line(x - CROSS_ARM, 0, x + CROSS_ARM, 0, 'mark'),
    line(x, -CROSS_ARM, x, CROSS_ARM, 'mark'),
    ...TARGET_RADII.map(circle),
  ];
}

/**
 * A sighting vane, flat. The name goes on the first glue tab, read across the strip, and is left
 * out if it does not fit there.
 */
export function buildVane(kind: VaneKind, name: string): GroupPrimitive {
  const half = STRIP.width / 2;
  const [first, middle, last] = STRIP.folds;
  const { halfLength, halfWidth } = NOTCH;
  const notch: Point[] = [
    { x: middle - halfLength, y: 0 },
    { x: middle, y: halfWidth },
    { x: middle + halfLength, y: 0 },
    { x: middle, y: -halfWidth },
  ];
  const fits = name.length * VANE_NAME_SIZE * CHARACTER_WIDTH <= STRIP.width - 0.5;

  return group(`vane-${kind}`, [
    line(0, -half, STRIP.length, -half, 'edge'),
    line(STRIP.length, -half, STRIP.length, half, 'edge'),
    line(STRIP.length, half, 0, half, 'edge'),
    line(0, half, 0, -half, 'edge'),
    line(first, -half, first, half, 'fold'),
    line(last, -half, last, half, 'fold'),
    // The middle fold stops at the notch.
    line(middle, -half, middle, -halfWidth, 'fold'),
    line(middle, halfWidth, middle, half, 'fold'),
    ...notch.map((from, i): Primitive => ({
      kind: 'line',
      from,
      to: notch[(i + 1) % notch.length],
      style: 'edge',
    })),
    ...SIGHT_POINTS.flatMap((x) => sightPoint(kind, x)),
    ...(fits ? [textAt(name, { x: first / 2, y: 0 }, VANE_NAME_SIZE, Math.PI / 2)] : []),
  ]);
}
