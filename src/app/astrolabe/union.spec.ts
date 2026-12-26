// The joined outline is compared with the shapes themselves: a point is card when a part covers it
// and no cut does, and a ray from it must then cross the outline an odd number of times. The ray
// casting is written here and uses none of the code of union.ts.

import { pointOnCircle } from './clip';
import type { Point } from './projection';
import { annulus, disc, pointOnEdge, polygon, unionOutline, type Edge, type Region } from './union';

const FULL_TURN = 2 * Math.PI;
const turn = (angle: number): number => ((angle % FULL_TURN) + FULL_TURN) % FULL_TURN;

const circle = (x: number, y: number, radius: number) => ({ centre: { x, y }, radius });
const box = (left: number, bottom: number, right: number, top: number): Region =>
  polygon([
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ]);

/** Crossings of the outline by a ray from `p` towards +x. */
function crossings(p: Point, edges: readonly Edge[]): number {
  return edges.reduce((count, edge) => {
    if (edge.kind === 'segment') {
      const { from, to } = edge;
      if (from.y > p.y === to.y > p.y) return count;
      const x = from.x + ((p.y - from.y) * (to.x - from.x)) / (to.y - from.y);
      return count + Number(x > p.x);
    }
    const { centre, radius } = edge.circle;
    const sine = (p.y - centre.y) / radius;
    if (Math.abs(sine) >= 1) return count;
    const angles = [Math.asin(sine), Math.PI - Math.asin(sine)];
    return (
      count +
      angles.filter(
        (a) => turn(a - edge.start) < edge.sweep && centre.x + radius * Math.cos(a) > p.x,
      ).length
    );
  }, 0);
}

/** A linear congruential generator, so that every run tries the same points. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** Points of the square of half side `half` where the outline and the shapes disagree. */
function disagreements(
  parts: readonly Region[],
  cuts: readonly Region[],
  { half = 12, count = 600, seed = 7 } = {},
): Point[] {
  const next = random(seed);
  const edges = unionOutline(parts, cuts);
  const wrong: Point[] = [];
  for (let i = 0; i < count; i++) {
    const p = { x: (2 * next() - 1) * half, y: (2 * next() - 1) * half };
    if ([...parts, ...cuts].some((region) => Math.abs(region.depth(p)) < 1e-3)) continue;
    const card = parts.some((r) => r.depth(p) > 0) && !cuts.some((r) => r.depth(p) > 0);
    if (card !== (crossings(p, edges) % 2 === 1)) wrong.push(p);
  }
  return wrong;
}

/** Ends of open edges that do not meet an even number of ends, their own included. */
function looseEnds(edges: readonly Edge[]): Point[] {
  const ends = edges
    .filter((e) => !(e.kind === 'arc' && e.sweep >= FULL_TURN))
    .flatMap((e) => [pointOnEdge(e, 0), pointOnEdge(e, 1)]);
  return ends.filter(
    (end) => ends.filter((other) => Math.hypot(end.x - other.x, end.y - other.y) < 2e-4).length % 2,
  );
}

/** A shape of a random kind, size and place, with no coordinate in common with another. */
function shape(next: () => number): Region {
  const x = 12 * next() - 6;
  const y = 12 * next() - 6;
  const size = 1 + 4 * next();
  const kind = Math.floor(4 * next());
  if (kind === 0) return disc(circle(x, y, size));
  if (kind === 1) return annulus({ x, y }, size * 0.6, size);
  // A triangle or a quadrilateral, turned, in either order of its corners.
  const corners = kind === 2 ? 3 : 4;
  const start = FULL_TURN * next();
  const way = next() < 0.5 ? -1 : 1;
  return polygon(
    Array.from({ length: corners }, (_, i) =>
      pointOnCircle(circle(x, y, size), start + (way * FULL_TURN * i) / corners),
    ),
  );
}

describe('outline of joined shapes', () => {
  it('bounds exactly the card, and is closed, for 150 random sets of shapes and cuts', () => {
    const next = random(2026);
    const failures: string[] = [];
    for (let scene = 0; scene < 150; scene++) {
      const parts = Array.from({ length: 2 + Math.floor(4 * next()) }, () => shape(next));
      const cuts = Array.from({ length: Math.floor(3 * next()) }, () => shape(next));
      const wrong = disagreements(parts, cuts, { seed: scene + 1 }).length;
      const loose = looseEnds(unionOutline(parts, cuts)).length;
      if (wrong || loose) failures.push(`scene ${scene}: ${wrong} points, ${loose} loose ends`);
    }

    expect(failures).toEqual([]);
  });

  it.each<[string, Region[], Region[], number]>([
    ['one disc inside another', [disc(circle(0, 0, 8)), disc(circle(1, 1, 2))], [], 1],
    ['discs that touch outside', [disc(circle(-3, 0, 3)), disc(circle(3, 0, 3))], [], 2],
    ['boxes that meet at a corner', [box(-5, -5, 0, 0), box(0, 0, 5, 5)], [], 8],
    ['a hole inside a disc', [disc(circle(0, 0, 8))], [disc(circle(1, 2, 3))], 2],
    ['a cut that removes everything', [disc(circle(0, 0, 3))], [disc(circle(0, 0, 8))], 0],
    ['boxes that overlap by 0.01 µm', [box(-5, -3, 1e-5, 3), box(-1e-5, -2, 5, 4)], [], 8],
  ])('handles %s', (_, parts, cuts, edges) => {
    const outline = unionOutline(parts, cuts);

    expect(outline).toHaveLength(edges);
    expect(looseEnds(outline)).toEqual([]);
    expect(disagreements(parts, cuts)).toEqual([]);
  });

  it('keeps a whole circle whole', () => {
    expect(unionOutline([disc(circle(1, 2, 3))])).toEqual([
      { kind: 'arc', circle: circle(1, 2, 3), start: 0, sweep: FULL_TURN },
    ]);
  });

  it('writes one arc, not two, where a circle stays across its starting angle', () => {
    const outline = unionOutline([disc(circle(0, 0, 5))], [disc(circle(-5, 0, 2))]);
    const kept = outline.filter((e) => e.kind === 'arc' && e.circle.radius === 5);

    expect(kept).toHaveLength(1);
    expect(kept[0].kind === 'arc' && kept[0].start + kept[0].sweep).toBeGreaterThan(FULL_TURN);
  });

  it('drops a disc that touches the inside of a box anywhere but at its left', () => {
    expect(unionOutline([box(0, -10, 20, 10), disc(circle(15, 0, 5))])).toHaveLength(4);
    expect(unionOutline([box(0, -10, 20, 10), disc(circle(10, 5, 5))])).toHaveLength(4);
  });

  // The middle of the whole circle is the point of contact, where a single test goes wrong.
  it('drops a disc that touches the inside of a box at its left', () => {
    expect(unionOutline([box(0, -10, 20, 10), disc(circle(5, 0, 5))])).toHaveLength(4);
  });

  it('drops a disc that touches the inside of a disc at its left', () => {
    const [outer, inner] = [37.3589, 6.1927];
    const outline = unionOutline([
      disc(circle(0.3, 0.7, outer)),
      disc(circle(0.3 - (outer - inner), 0.7, inner)),
    ]);

    expect(outline).toHaveLength(1);
  });

  it('draws no line along the side that two boxes share', () => {
    const parts = [box(-5, -3, 0, 3), box(0, -3, 5, 3)];
    const inner = unionOutline(parts).filter((e) => {
      const middle = pointOnEdge(e, 0.5);
      return Math.abs(middle.x) < 1 && Math.abs(middle.y) < 2;
    });

    expect(inner).toEqual([]);
  });

  it.each<[string, Region[], Region[], number]>([
    ['two boxes that share part of a side', [box(-5, -3, 0, 3), box(0, -2, 5, 4)], [], 8],
    ['two boxes flush along the top', [box(-5, -3, 1, 3), box(-1, -2, 5, 3)], [], 7],
    ['a cut flush with the side of a part', [box(-5, -5, 5, 5)], [box(0, -2, 5, 2)], 8],
    ['the same disc twice', [disc(circle(1, 2, 3)), disc(circle(1, 2, 3))], [], 1],
  ])('draws each boundary of %s once, and only beside the card', (_, parts, cuts, edges) => {
    const outline = unionOutline(parts, cuts);

    expect(outline).toHaveLength(edges);
    expect(looseEnds(outline)).toEqual([]);
    expect(disagreements(parts, cuts)).toEqual([]);
  });
});
