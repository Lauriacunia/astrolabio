// The acceptance checks of docs/parts-spec.md, section 6, "Paper rete". The shapes are written
// out again here from section 4, so that the drawing is compared with something independent.

import { CAPRICORN_RADIUS } from './constants';
import { STAR_NAMES, type NameLocale } from './data/names';
import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { buildFilmRete } from './film-rete';
import { boxCorners, boxesOverlap, boxCrossesSegment, type Box } from './label-placement';
import { buildPaperRete } from './paper-rete';
import {
  flatten,
  type ArcPrimitive,
  type ArcTextPrimitive,
  type CirclePrimitive,
  type LinePrimitive,
  type PathPrimitive,
  type TextPrimitive,
} from './primitives';
import type { Point } from './projection';
import { distance, textBoxes } from './testing';

const catalogue = data as unknown as StarCatalogue;

const RADIANS = Math.PI / 180;
const R = 85 / Math.tan(((90 + 23.436) / 2) * RADIANS);
const CENTRE: Point = { x: R * Math.tan(23.436 * RADIANS), y: 0 };
const OUTER_EDGE = R / Math.cos(23.436 * RADIANS);
const INNER_EDGE = OUTER_EDGE - 6.4;
const ORIGIN: Point = { x: 0, y: 0 };
const FILLER_HALF = 38.06 * RADIANS;
const LONG_STRIPS = [21, 68, 187, 282, 344];
const SHORT_STRIPS = [140, 222];
const POLLUX = 37826;
const REGULUS = 49669;

const at = (angle: number, radius: number, from = ORIGIN): Point => ({
  x: from.x + radius * Math.cos(angle),
  y: from.y + radius * Math.sin(angle),
});

/** Right ascension 0h at the top, increasing anticlockwise. */
function starAt(id: number): Point {
  const star = catalogue.stars.find((s) => s.id === id)!;
  return at(
    (90 + star.rightAscension) * RADIANS,
    R * Math.tan(((90 - star.declination) / 2) * RADIANS),
  );
}

/** A strip direction in degrees, or an edge of a ring. */
type Parent = number | 'outer' | 'hub' | 'inner edge' | 'outer edge';

/** The table of section 4 with the approved replacements: star, parent, foot, length, base. */
const POINTERS: readonly [string, number, Parent, number, number, number, number][] = [
  ['Alpheratz', 677, 68, 9.29, 28.34, 11.55, 6],
  ['Schedar', 3179, 68, 3.41, 13.79, 6.98, 4],
  ['Diphda', 3419, 'outer', -15.83, 79.44, 4.45, 4],
  ['Mirach', 5447, 'inner edge', -17.78, 34.63, 11.7, 6],
  ['Mirfak', 15863, 'hub', -6.27, 4.97, 12.33, 6],
  ['Aldebaran', 21421, 'outer edge', -35.06, 13.73, 4, 4],
  ['Rigel', 24436, 'outer', -79.51, 15.46, 16.62, 6],
  ['Capella', 24608, 187, -21.6, -0.64, 4.69, 4],
  ['Betelgeuse', 27989, 187, -48.44, -3.93, 4.65, 4],
  ['Sirius', 32349, 'outer', -79.34, -16.31, 5.93, 4],
  ['Procyon', 37279, 222, -37.62, -31.18, 12.72, 6],
  ['Alphard', 46390, 222, -46.26, -44.34, 9.6, 4],
  ['Dubhe', 54061, 282, 0.69, -12.87, 4.11, 4],
  ['Denebola', 57632, 'inner edge', -3.82, -46.65, 3.98, 4],
  ['Spica', 65474, 282, 15.91, -65.22, 9.46, 4],
  ['Alkaid', 67301, 282, 6.12, -19.19, 3.44, 4],
  ['Arcturus', 69673, 282, 9.61, -35.59, 13.07, 6],
  ['Alphecca', 76267, 344, 30.57, -10.85, 9.79, 4],
  ['Rasalhague', 86032, 344, 42.9, -10.22, 5.83, 4],
  ['Vega', 91262, 21, 25.17, 7.52, 3.33, 4],
  ['Altair', 97649, 21, 43.47, 18.83, 3.86, 4],
  ['Deneb', 102098, 68, 9.47, 18.1, 8.53, 4],
  ['Markab', 113963, 68, 13.9, 39.74, 4.33, 4],
];

/** Coordinates along and across a direction from the pin. */
const alongAcross = (p: Point, degrees: number): [number, number] => {
  const c = Math.cos(degrees * RADIANS);
  const s = Math.sin(degrees * RADIANS);
  return [p.x * c + p.y * s, p.y * c - p.x * s];
};

/** The closest point of the parent's edge to a star. */
function footOf(tip: Point, parent: Parent): Point {
  const onCircle = (centre: Point, radius: number): Point =>
    at(Math.atan2(tip.y - centre.y, tip.x - centre.x), radius, centre);
  if (typeof parent === 'number') {
    const [u, v] = alongAcross(tip, parent);
    return at((parent + 90) * RADIANS, 2 * Math.sign(v), at(parent * RADIANS, u));
  }
  if (parent === 'outer') return onCircle(ORIGIN, 81);
  if (parent === 'hub') return onCircle(ORIGIN, 8);
  return onCircle(CENTRE, parent === 'inner edge' ? INNER_EDGE : OUTER_EDGE);
}

const pointers = POINTERS.map(([name, id, parent, x, y, length, base]) => {
  const tip = starAt(id);
  const foot = footOf(tip, parent);
  const reach = distance(tip, foot);
  const into = { x: (foot.x - tip.x) / reach, y: (foot.y - tip.y) / reach };
  const corner = (side: number, depth: number): Point => ({
    x: foot.x - into.y * side + into.x * depth,
    y: foot.y + into.x * side + into.y * depth,
  });
  // On the hub the sides carry straight on for the 1 mm, so that they leave no step.
  const wide = (base / 2) * ((reach + 1) / reach);
  const corners =
    parent === 'hub'
      ? [tip, corner(wide, 1), corner(-wide, 1)]
      : [tip, corner(base / 2, 0), corner(base / 2, 1), corner(-base / 2, 1), corner(-base / 2, 0)];
  // What shows of the pointer: the rest of its shape is hidden inside the parent.
  const triangle = [tip, corner(-base / 2, 0), corner(base / 2, 0)];
  return { name, id, parent, table: { x, y, length, base }, tip, foot, reach, corners, triangle };
});

/** Inside a convex polygon whose corners run either way. */
function insidePolygon(p: Point, corners: readonly Point[]): boolean {
  let positive = 0;
  let negative = 0;
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (cross > 0) positive++;
    else if (cross < 0) negative++;
    if (positive && negative) return false;
  }
  return true;
}

const fromCentre = (p: Point): number => Math.hypot(p.x - CENTRE.x, p.y);

function inStrip(p: Point, degrees: number): boolean {
  const [u, v] = alongAcross(p, degrees);
  return u >= 0 && Math.abs(v) <= 2 && Math.hypot(p.x, p.y) <= CAPRICORN_RADIUS;
}

/** The V in the inner edge of the ecliptic ring: 4 mm wide at the edge, apex on Pollux. */
const notch = (() => {
  const apex = starAt(POLLUX);
  const direction = Math.atan2(apex.y - CENTRE.y, apex.x - CENTRE.x);
  const half = Math.asin(2 / INNER_EDGE);
  const mouth = [-half, half].map((side) => at(direction + side, INNER_EDGE, CENTRE));
  const beyond = mouth.map((p) => ({ x: 2 * p.x - apex.x, y: 2 * p.y - apex.y }));
  return { apex, mouth, triangle: [apex, ...beyond] };
})();

const inNotch = (p: Point): boolean => insidePolygon(p, notch.triangle);

/** The card without its pointers. */
function inFrame(p: Point): boolean {
  const radius = Math.hypot(p.x, p.y);
  if (radius > CAPRICORN_RADIUS) return false;
  const d = fromCentre(p);
  const frame =
    radius >= 81 ||
    radius <= 8 ||
    (d >= INNER_EDGE && d <= OUTER_EDGE) ||
    (d >= OUTER_EDGE && Math.abs(Math.atan2(p.y, p.x)) <= FILLER_HALF) ||
    LONG_STRIPS.some((s) => inStrip(p, s)) ||
    (d >= OUTER_EDGE && SHORT_STRIPS.some((s) => inStrip(p, s)));
  return frame && !inNotch(p);
}

const pointerBoxes = pointers.map(({ corners }) => ({
  corners,
  left: Math.min(...corners.map((p) => p.x)),
  right: Math.max(...corners.map((p) => p.x)),
  bottom: Math.min(...corners.map((p) => p.y)),
  top: Math.max(...corners.map((p) => p.y)),
}));

const inPointer = (p: Point): boolean =>
  pointerBoxes.some(
    (b) =>
      p.x >= b.left &&
      p.x <= b.right &&
      p.y >= b.bottom &&
      p.y <= b.top &&
      insidePolygon(p, b.corners),
  );

const isCard = (p: Point): boolean => inFrame(p) || (inPointer(p) && !inNotch(p));

const STEP = 0.25;
const HALF = Math.ceil(CAPRICORN_RADIUS / STEP) + 1;
const SIDE = 2 * HALF + 1;
const CELL_AREA = STEP * STEP;
const pointOfCell = (cell: number): Point => ({
  x: ((cell % SIDE) - HALF) * STEP,
  y: (Math.floor(cell / SIDE) - HALF) * STEP,
});
const cellAt = ({ x, y }: Point): number =>
  (Math.round(y / STEP) + HALF) * SIDE + Math.round(x / STEP) + HALF;

function mask(test: (p: Point) => boolean): Uint8Array {
  return Uint8Array.from({ length: SIDE * SIDE }, (_, cell) => Number(test(pointOfCell(cell))));
}

/** Groups of cells that touch by a side, leaving out those under 0.5 mm². */
function groups(cells: Uint8Array): { labels: Int32Array; sizes: Map<number, number> } {
  const labels = new Int32Array(cells.length);
  const sizes = new Map<number, number>();
  const stack: number[] = [];
  let label = 0;
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start] || labels[start]) continue;
    labels[start] = ++label;
    stack.push(start);
    let size = 0;
    while (stack.length) {
      const cell = stack.pop()!;
      size++;
      for (const next of [cell - 1, cell + 1, cell - SIDE, cell + SIDE]) {
        if (cells[next] && !labels[next]) {
          labels[next] = label;
          stack.push(next);
        }
      }
    }
    if (size * CELL_AREA >= 0.5) sizes.set(label, size * CELL_AREA);
  }
  return { labels, sizes };
}

const starLabel = (locale: NameLocale) => (star: { id: number; name: string | null }) =>
  STAR_NAMES[star.id]?.[locale] ?? star.name;

const elements = flatten(buildPaperRete(catalogue));
type Cut = LinePrimitive | ArcPrimitive | CirclePrimitive;
const cutLines = elements.filter((e): e is Cut => 'style' in e && e.style === 'edge');
const lines = elements.filter((e): e is LinePrimitive => e.kind === 'line');
const marks = lines.filter((e) => e.style === 'mark');

/** A point of a cut line, at `t` from 0 to 1, and the normal there. */
function onCut(cut: Cut, t: number): { point: Point; normal: Point } {
  if (cut.kind === 'line') {
    const dx = cut.to.x - cut.from.x;
    const dy = cut.to.y - cut.from.y;
    const length = Math.hypot(dx, dy);
    return {
      point: { x: cut.from.x + dx * t, y: cut.from.y + dy * t },
      normal: { x: -dy / length, y: dx / length },
    };
  }
  const angle = cut.kind === 'arc' ? cut.start + cut.sweep * t : 2 * Math.PI * t;
  return { point: at(angle, cut.radius, cut.centre), normal: at(angle, 1) };
}

const cutLength = (cut: Cut): number =>
  cut.kind === 'line'
    ? distance(cut.from, cut.to)
    : cut.radius * (cut.kind === 'arc' ? cut.sweep : 2 * Math.PI);

/** Points along every cut line, at most `step` apart. */
const cutPoints = (step: number): Point[] =>
  cutLines.flatMap((cut) => {
    const count = Math.ceil(cutLength(cut) / step);
    return Array.from({ length: count + 1 }, (_, i) => onCut(cut, i / count).point);
  });

/** Ends of the cut lines that are not full circles. */
const ends = cutLines.flatMap((cut) =>
  cut.kind === 'circle' ? [] : [onCut(cut, 0).point, onCut(cut, 1).point],
);

function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return distance(p, { x: a.x + dx * t, y: a.y + dy * t });
}

/** Distance between the edges of two polygons that do not overlap. */
function polygonDistance(a: readonly Point[], b: readonly Point[]): number {
  const toEdges = (points: readonly Point[], edges: readonly Point[]): number =>
    Math.min(
      ...points.flatMap((p) =>
        edges.map((q, i) => segmentDistance(p, q, edges[(i + 1) % edges.length])),
      ),
    );
  return Math.min(toEdges(a, b), toEdges(b, a));
}

describe('paper rete', () => {
  const card = mask(isCard);

  it('has its feet, lengths and bases as in the table of section 4', () => {
    expect(pointers).toHaveLength(23);
    for (const { name, table, foot, reach } of pointers) {
      expect(Math.abs(foot.x - table.x), name).toBeLessThanOrEqual(0.01);
      expect(Math.abs(foot.y - table.y), name).toBeLessThanOrEqual(0.01);
      expect(Math.abs(reach - table.length), name).toBeLessThanOrEqual(0.01);
      expect(table.base, name).toBe(reach >= 10 ? 6 : 4);
    }
  });

  it('puts the apex of every pointer and of the notch exactly on its star', () => {
    for (const { name, tip } of [...pointers, { name: 'Pollux', tip: notch.apex }]) {
      expect(
        ends.filter((end) => distance(end, tip) <= 0.001),
        name,
      ).toHaveLength(2);
    }
  });

  it('runs the sides of Mirfak straight into the hub, with no step', () => {
    const tip = starAt(15863);
    const sides = lines.filter(
      (l) => l.style === 'edge' && [l.from, l.to].some((end) => distance(end, tip) <= 0.001),
    );

    expect(sides).toHaveLength(2);
    for (const { from, to } of sides) {
      const far = distance(from, tip) <= 0.001 ? to : from;
      expect(distance(far, ORIGIN)).toBeCloseTo(8, 3);
    }
  });

  it('prints the Regulus dot on the star, big enough to show beside the edge', () => {
    const dots = elements.flatMap((e) => (e.kind === 'circle' && e.filled ? [e] : []));

    expect(dots).toHaveLength(1);
    expect(distance(dots[0].centre, starAt(REGULUS))).toBeLessThanOrEqual(0.001);
    expect(dots[0].radius).toBe(0.7);
    // The star is inside the card, and only a sliver of the dot is lost beyond the edge.
    expect(fromCentre(dots[0].centre)).toBeLessThan(OUTER_EDGE);
    expect(fromCentre(dots[0].centre) + dots[0].radius).toBeLessThan(OUTER_EDGE + 0.35);
    // No pointer and no notch for it.
    expect(ends.filter((end) => distance(end, dots[0].centre) < 1)).toEqual([]);
  });

  it('puts every star where the film rete puts it', () => {
    const film = flatten(buildFilmRete(catalogue)).flatMap((e) =>
      e.kind === 'circle' && e.style === 'rete-star' ? [e.centre] : [],
    );
    const paper = catalogue.stars.filter((s) => s.rete.includes('paper'));

    expect(paper).toHaveLength(25);
    for (const star of paper) {
      const tip = starAt(star.id);
      expect(
        film.filter((p) => distance(p, tip) <= 0.001),
        star.designation,
      ).toHaveLength(1);
    }
  });

  it('starts every tick of the graduation on the ecliptic circle', () => {
    const graduation = lines.filter((e) => e.style.startsWith('rete-ecliptic'));
    const ticks = graduation.filter((e) => Math.abs(fromCentre(e.from) - OUTER_EDGE) <= 0.01);
    // What goes on beyond a name that interrupts a 30° line.
    const resumed = graduation.filter((e) => !ticks.includes(e));
    for (const { style, to } of resumed) {
      expect(style).toBe('rete-ecliptic-band');
      expect(fromCentre(to)).toBeCloseTo(INNER_EDGE, 3);
    }

    expect(ticks).toHaveLength(360);
    for (const { from, to } of ticks) {
      expect(Math.abs(fromCentre(from) - OUTER_EDGE)).toBeLessThanOrEqual(0.001);
      expect(fromCentre(to)).toBeLessThan(OUTER_EDGE);
      expect(isCard({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })).toBe(true);
    }
  });

  it('cuts only along the boundary of the joined shape', () => {
    for (const cut of cutLines) {
      for (const t of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        const { point, normal } = onCut(cut, t);
        const sides = [-0.003, 0.003].map((side) =>
          isCard({ x: point.x + normal.x * side, y: point.y + normal.y * side }),
        );
        // Card on one side and none on the other: never across the inside of a joint.
        expect(sides.filter(Boolean), JSON.stringify({ cut, t })).toHaveLength(1);
      }
    }
  });

  it('cuts the whole boundary, in one outer circle and closed openings', () => {
    // Every end meets exactly one other end, so the pieces close into loops.
    const loop = ends.map((_, i) => i);
    const find = (i: number): number => (loop[i] === i ? i : (loop[i] = find(loop[i])));
    ends.forEach((end, i) => {
      const touching = ends.flatMap((other, j) =>
        j !== i && distance(end, other) < 1e-3 ? [j] : [],
      );
      expect(touching, JSON.stringify(end)).toHaveLength(1);
      loop[find(i)] = find(touching[0]);
      // The two ends of one piece belong to the same loop.
      loop[find(i)] = find(i ^ 1);
    });
    const circles = cutLines.filter((c) => c.kind === 'circle');
    expect(circles.map((c) => c.radius)).toEqual([CAPRICORN_RADIUS]);
    expect(new Set(ends.map((_, i) => find(i))).size).toBe(11);

    // No boundary is missing: wherever card meets no card, a cut line is within one grid step.
    const near = new Set<number>();
    for (const { x, y } of cutPoints(0.1)) {
      for (const dx of [-STEP, 0, STEP]) {
        for (const dy of [-STEP, 0, STEP]) near.add(cellAt({ x: x + dx, y: y + dy }));
      }
    }
    const missing: Point[] = [];
    for (let cell = SIDE; cell < card.length - SIDE; cell++) {
      const edge =
        card[cell] &&
        (!card[cell - 1] || !card[cell + 1] || !card[cell - SIDE] || !card[cell + SIDE]);
      if (edge && !near.has(cell)) missing.push(pointOfCell(cell));
    }
    expect(missing).toEqual([]);
  });

  it('is one piece of card', () => {
    const { sizes } = groups(card);

    expect(sizes.size).toBe(1);
    console.info(`Paper rete card: ${[...sizes.values()][0].toFixed(0)} mm²`);
  });

  it('keeps the frame in one piece after removing 1.6 mm from its edge', () => {
    const frame = mask(inFrame);
    const reach = Math.floor(1.6 / STEP);
    const offsets: number[] = [];
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        if (Math.hypot(dx, dy) * STEP <= 1.6) offsets.push(dy * SIDE + dx);
      }
    }
    // The farthest first, to reject cells near the edge early.
    offsets.reverse();
    const eroded = frame.map((inside, cell) =>
      Number(inside && offsets.every((offset) => frame[cell + offset])),
    );

    expect(groups(eroded).sizes.size).toBe(1);
  });

  it('has 11 openings and a pin mark, each opening marked for cutting', () => {
    // The pin hole is the mark of radius 1.2: here it is not counted as an opening.
    const open = mask((p) => Math.hypot(p.x, p.y) < CAPRICORN_RADIUS && !isCard(p));
    const { labels, sizes } = groups(open);
    const areas = [...sizes.values()].sort((a, b) => a - b);

    expect(areas).toHaveLength(11);
    expect(elements.filter((e) => e.kind === 'circle' && e.radius === 1.2)).toHaveLength(1);

    const crosses = marks.filter((m) => Math.hypot(m.to.x - m.from.x, 0) === 2);
    const marked = new Set<number>();
    const boundary = cutPoints(0.05);
    let clearance = Infinity;
    for (const { from, to } of crosses) {
      const centre = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      expect(Math.abs(centre.x % 8)).toBe(0);
      expect(Math.abs(centre.y % 8)).toBe(0);
      for (const p of [from, to, centre]) expect(isCard(p)).toBe(false);
      clearance = Math.min(clearance, ...boundary.map((p) => distance(p, centre)));
      marked.add(labels[cellAt(centre)]);
    }
    expect(clearance).toBeGreaterThanOrEqual(2.5 - 0.01);
    expect([...sizes.keys()].filter((label) => !marked.has(label))).toEqual([]);
    console.info(
      `Paper rete openings: ${areas.map((a) => a.toFixed(0)).join(', ')} mm²; ` +
        `${crosses.length / 2} waste marks, the closest ${clearance.toFixed(2)} mm from the card`,
    );
  });

  it('leaves at least 4 mm between pointers and 2 mm around each tip', () => {
    let between = { gap: Infinity, pair: '' };
    pointers.forEach((a, i) => {
      for (const b of pointers.slice(i + 1)) {
        const gap = polygonDistance(a.triangle, b.triangle);
        if (gap < between.gap) between = { gap, pair: `${a.name} and ${b.name}` };
      }
    });

    const boundary = cutPoints(0.05);
    let around = { gap: Infinity, name: '' };
    for (const { name, tip, corners } of pointers) {
      for (const p of boundary) {
        const gap = distance(p, tip);
        if (gap >= around.gap) continue;
        // This pointer's own sides end on the tip: they are not another part.
        const own = corners.some(
          (from, i) => segmentDistance(p, from, corners[(i + 1) % corners.length]) <= 0.01,
        );
        if (!own) around = { gap, name };
      }
    }

    expect(between.gap).toBeGreaterThanOrEqual(4);
    expect(around.name).not.toBe('');
    expect(around.gap).toBeGreaterThanOrEqual(2);
    // The narrowest part of a pointer that still has to hold, 2 mm before its tip.
    const narrowest = Math.min(...pointers.map((p) => (p.table.base * 2) / p.reach));
    expect(narrowest).toBeCloseTo(0.72, 2);
    console.info(
      `Paper rete gaps: ${between.gap.toFixed(2)} mm between ${between.pair}; ` +
        `${around.gap.toFixed(2)} mm around the tip of ${around.name}; ` +
        `pointer width 2 mm before the tip at least ${narrowest.toFixed(2)} mm`,
    );
  });

  it('draws no line through the card but the graduation, signs, names and pointer axes', () => {
    const styles = new Set(elements.map((e) => e.style));
    expect([...styles].sort()).toEqual([
      'edge',
      'mark',
      'rete-ecliptic-band',
      'rete-ecliptic-tick',
      'rete-label',
      'rete-star',
      'rete-zodiac',
    ]);

    const axes = marks.filter((m) => isCard(m.from));
    const pin = axes.filter((m) => Math.hypot(m.from.x, m.from.y) < 1);
    expect(pin).toHaveLength(2);
    // Under 1 mm of axis would be left on these, so they have none.
    const bare = pointers.filter((p) => p.reach < 4).map((p) => p.name);
    expect(bare.sort()).toEqual(['Alkaid', 'Altair', 'Denebola', 'Vega']);
    const lined = pointers.filter((p) => !bare.includes(p.name));
    expect(axes).toHaveLength(lined.length + pin.length);
    for (const { name, tip, foot, reach } of lined) {
      const axis = axes.find((m) => distance(m.from, foot) <= 0.001)!;
      expect(axis, name).toBeDefined();
      expect(distance(axis.to, tip), name).toBeCloseTo(3, 3);
      expect(distance(axis.from, axis.to), name).toBeCloseTo(reach - 3, 3);
    }
  });

  it('refuses a paper star that has no place', () => {
    const star = { ...catalogue.stars[0], id: 1, rete: ['film' as const, 'paper' as const] };

    expect(() => buildPaperRete({ stars: [star] })).toThrow(/no place/);
  });
});

describe.each(['pt-PT', 'es', 'en'] as NameLocale[])('paper rete names in %s', (locale) => {
  const drawn = flatten(buildPaperRete({ ...catalogue, starLabel: starLabel(locale) }));
  const names = drawn.filter(
    (e): e is TextPrimitive | ArcTextPrimitive => e.kind === 'text' || e.kind === 'arc-text',
  );
  const boxes = names.map(textBoxes);
  const overlap = (a: Box[], b: Box[]): boolean => a.some((x) => b.some((y) => boxesOverlap(x, y)));

  it('names every star of the paper rete', () => {
    const expected = catalogue.stars
      .filter((s) => s.rete.includes('paper'))
      .map((s) => STAR_NAMES[s.id][locale]);

    expect(names.map((n) => n.text).sort()).toEqual(expected.sort());
  });

  const dot = drawn.find((e) => e.kind === 'circle' && e.filled) as CirclePrimitive;
  const dotBox: Box = { ...disc(dot), rotation: 0 };
  /** Points along every stroke of each sign. */
  const strokes = drawn
    .filter((e): e is PathPrimitive => e.kind === 'path')
    .map((path) => strokePoints(path.commands));
  const touches = (box: Box, points: readonly Point[]): boolean =>
    points.some((p) => boxCrossesSegment(box, [p, p]));

  it('overlaps no other name, sign, line, mark or cut', () => {
    const cut = cutPoints(0.1);
    const printed = drawn.flatMap((e): [Point, Point][] =>
      e.kind === 'line' && e.style !== 'edge' ? [[e.from, e.to]] : [],
    );
    const report: string[] = [];

    names.forEach(({ text }, i) => {
      names.slice(i + 1).forEach((other, j) => {
        if (overlap(boxes[i], boxes[i + 1 + j])) report.push(`${text} over ${other.text}`);
      });
      for (const box of boxes[i]) {
        if (boxCorners(box).some((p) => !isCard(p))) report.push(`${text} off the card`);
        if (touches(box, cut)) report.push(`${text} over a cut`);
        if (strokes.some((points) => touches(box, points))) report.push(`${text} over a sign`);
        if (printed.some((segment) => boxCrossesSegment(box, segment))) {
          report.push(`${text} over a printed line`);
        }
        if (boxesOverlap(box, dotBox)) report.push(`${text} over the dot`);
      }
    });

    expect([...new Set(report)]).toEqual([]);
  });

  it('keeps the signs on the card and clear of the dot and the notch', () => {
    const sides = notch.mouth.map((p): [Point, Point] => [notch.apex, p]);

    expect(strokes).toHaveLength(12);
    strokes.forEach((points, i) => {
      expect(points.every(isCard), `sign ${i}`).toBe(true);
      expect(touches(dotBox, points), `sign ${i}`).toBe(false);
      const toNotch = points.flatMap((p) => sides.map(([a, b]) => segmentDistance(p, a, b)));
      expect(Math.min(...toNotch), `sign ${i}`).toBeGreaterThan(0.3);
    });
  });

  it('keeps the signs well inside the cut edges', () => {
    const cut = cutPoints(0.05);
    const closest = strokes.map((points) => {
      // A sign is under 6 mm across, so no nearer cut can be farther than this from its start.
      const near = cut.filter((q) => distance(q, points[0]) < 10);
      return points.reduce(
        (least, p) => near.reduce((d, q) => Math.min(d, distance(p, q)), least),
        Infinity,
      );
    });

    expect(Math.min(...closest)).toBeGreaterThanOrEqual(0.8);
  });

  it('reads every name the right way up', () => {
    for (const name of names) {
      const rotation =
        name.kind === 'text'
          ? name.rotation
          : name.angle + ((name.orientation === 'outward' ? -1 : 1) * Math.PI) / 2;
      expect(Math.cos(rotation), name.text).toBeGreaterThanOrEqual(-1e-9);
    }
  });
});

/** Points along the straight and curved strokes of a sign. */
function strokePoints(commands: PathPrimitive['commands']): Point[] {
  let pen: Point = ORIGIN;
  return commands.flatMap((command) => {
    if (command.type === 'close') return [];
    const from = pen;
    pen = command.to;
    if (command.type === 'move') return [command.to];
    return Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const [c1, c2] =
        command.type === 'curve'
          ? [command.control1, command.control2]
          : [
              { x: from.x + (pen.x - from.x) / 3, y: from.y + (pen.y - from.y) / 3 },
              { x: pen.x - (pen.x - from.x) / 3, y: pen.y - (pen.y - from.y) / 3 },
            ];
      const mix = (key: 'x' | 'y'): number =>
        (1 - t) ** 3 * from[key] +
        3 * (1 - t) ** 2 * t * c1[key] +
        3 * (1 - t) * t ** 2 * c2[key] +
        t ** 3 * command.to[key];
      return { x: mix('x'), y: mix('y') };
    });
  });
}

function disc({ centre, radius }: CirclePrimitive): Omit<Box, 'rotation'> {
  return { centre, halfWidth: radius, halfHeight: radius };
}
