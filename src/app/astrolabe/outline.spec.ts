import { buildBack } from './back';
import { pointOnCircle } from './clip';
import { toDegrees, toRadians } from './constants';
import { MONTH_NAMES, SIGN_NAMES } from './data/names';
import { buildFront } from './front';
import { motherOutline } from './outline';
import { STROKES, flatten, type GroupPrimitive, type Primitive } from './primitives';
import type { Point } from './projection';
import { distance } from './testing';

type Shape = Exclude<Primitive, GroupPrimitive>;

const front = buildFront({
  latitude: toRadians(41.15),
  labels: { place: 'Porto', latitude: '41', north: 'N', south: 'S', east: 'E', west: 'O' },
});
const back = buildBack({
  labels: {
    signs: SIGN_NAMES,
    months: MONTH_NAMES,
    sunWarning: 'Warning',
  },
});

const outlineOf = (drawing: GroupPrimitive): Shape[] =>
  flatten(
    drawing.children.find((c): c is GroupPrimitive => c.kind === 'group' && c.name === 'outline')!,
  );
const outline = outlineOf(front);

/** A line, arc or circle as sample points, in an order that does not depend on its direction. */
function shape(element: Shape, mirror: boolean): string {
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  const points: Point[] = steps.map((t) => {
    switch (element.kind) {
      case 'line':
        return {
          x: element.from.x + (element.to.x - element.from.x) * t,
          y: element.from.y + (element.to.y - element.from.y) * t,
        };
      case 'arc':
        return pointOnCircle(element, element.start + t * element.sweep);
      case 'circle':
        return pointOnCircle(element, Math.PI / 2 + t * 2 * Math.PI);
      default:
        throw new Error(`Unexpected ${element.kind}`);
    }
  });
  // A circle runs the other way round when mirrored, which the sort takes care of.
  const written = points.map(({ x, y }) =>
    `${((mirror ? -x : x) + 0).toFixed(3)},${y.toFixed(3)}`.replaceAll('-0.000', '0.000'),
  );
  return `${element.style} ${written.sort().join(' ')}`;
}

describe('outline of the mother', () => {
  it('is the same on the front and on the back, seen through the card', () => {
    const mirrored = outlineOf(back).map((e) => shape(e, true));

    expect(mirrored.sort()).toEqual(outline.map((e) => shape(e, false)).sort());
  });

  it('cuts the disc everywhere but under the throne', () => {
    const arcs = outline.flatMap((e) => (e.kind === 'arc' && e.radius === 95 ? [e] : []));
    const edge = arcs.find((a) => a.style === 'edge')!;
    const dial = arcs.find((a) => a.style === 'dial')!;
    const join = Math.sqrt(95 ** 2 - 25 ** 2);

    expect(join).toBeCloseTo(91.65, 2);
    expect(distance(pointOnCircle(dial, dial.start), { x: 25, y: join })).toBeLessThan(0.01);
    expect(
      distance(pointOnCircle(dial, dial.start + dial.sweep), { x: -25, y: join }),
    ).toBeLessThan(0.01);
    expect(edge.sweep + dial.sweep).toBeCloseTo(2 * Math.PI, 9);
    expect(
      flatten(front).filter((e) => e.kind === 'circle' && e.radius === 95),
      'no full circle left',
    ).toEqual([]);
  });

  it('has straight sides tangent to the circle that closes the top at 125', () => {
    const sides = outline.flatMap((e) => (e.kind === 'line' && e.style === 'edge' ? [e] : []));
    const top = outline.flatMap((e) => (e.kind === 'arc' && e.centre.y === 115 ? [e] : []))[0];

    expect(sides).toHaveLength(2);
    expect(top.radius).toBe(10);
    expect(pointOnCircle(top, Math.PI / 2).y).toBeCloseTo(125, 6);
    for (const side of sides) {
      const sign = Math.sign(side.to.x);
      expect(distance(side.to, { x: sign * 8.66, y: 119.99 })).toBeLessThan(0.01);
      const along = Math.atan2(side.to.y - side.from.y, side.to.x - side.from.x);
      const outwards = Math.atan2(side.to.y - 115, side.to.x);
      expect(Math.abs(Math.abs(toDegrees(along - outwards)) - 90)).toBeLessThan(0.1);
    }
    for (const end of [top.start, top.start + top.sweep]) {
      expect(sides.some((s) => distance(s.to, pointOnCircle(top, end)) < 0.001)).toBe(true);
    }
  });

  it('has a hole of radius 2.5 to hang it from', () => {
    expect(outline.filter((e) => e.kind === 'circle')).toEqual([
      { kind: 'circle', centre: { x: 0, y: 115 }, radius: 2.5, style: 'edge' },
    ]);
  });

  it('marks tilts of 0°, 0.5° and 1° at the bottom edge', () => {
    // Those at the bottom: the cross of the suspension hole is at the top.
    const marks = outline.flatMap((e) =>
      e.kind === 'line' && e.style === 'mark' && e.from.y < 0 ? [e] : [],
    );
    const sorted = [...marks].sort((a, b) => a.from.x - b.from.x);

    expect(sorted).toHaveLength(5);
    [-3.66, -1.83, 0, 1.83, 3.66].forEach((x, i) => {
      expect(Math.abs(sorted[i].from.x - x)).toBeLessThanOrEqual(0.01);
      expect(Math.hypot(sorted[i].from.x, sorted[i].from.y)).toBeCloseTo(95, 6);
      expect(sorted[i].to.x).toBe(sorted[i].from.x);
    });
    const lengths = sorted.map((m) => m.to.y - m.from.y);
    expect(lengths[2]).toBeGreaterThan(Math.max(lengths[0], lengths[1], lengths[3], lengths[4]));
  });
});

describe('the suspension hole', () => {
  it('has a small cross at its centre, lighter than the cut lines', () => {
    const cross = flatten(motherOutline()).flatMap((e) =>
      e.kind === 'line' && e.style === 'mark' && e.from.y > 100 ? [e] : [],
    );

    expect(cross.map(({ from, to }) => [(from.x + to.x) / 2, (from.y + to.y) / 2])).toEqual([
      [0, 115],
      [0, 115],
    ]);
    expect(STROKES.mark.width).toBeLessThan(STROKES.edge.width);
  });
});
