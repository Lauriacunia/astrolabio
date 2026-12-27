// The figures about printing and cutting: the ruler (1), the film rete (3) and the paper rete (4).

import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS } from './constants';
import { cutChains } from './counts';
import type { FigureLabels } from './data/instructions-text';
import {
  arrow,
  at,
  callout,
  circle,
  figure,
  label,
  path,
  project,
  rectangle,
  similarity,
  type Figure,
} from './figure-kit';
import { centreMark } from './outline';
import { flatten, type GroupPrimitive, type LinePrimitive, type Primitive } from './primitives';
import { eclipticCircle, ORIGIN, type Point } from './projection';
import { line } from './shapes';
import { distanceToEdge, type Edge } from './union';

/** The printed 100 mm ruler in figure 1 is this long, and a rescaled print this much shorter. */
const PRINTED = { left: 3, length: 55, shrunk: 0.86 };

/** A printed scale, and a real ruler held against it, which always measures the true length. */
function measured(y: number, printed: number): Primitive[] {
  const { left, length } = PRINTED;
  const ticks = (from: number, long: number, drop: number, total: number): Primitive[] =>
    Array.from({ length: 11 }, (_, i) => {
      const x = left + (total * i) / 10;
      return line(x, from, x, from - (i % 10 === 0 ? long : drop), 'dial');
    });
  return [
    line(left, y, left + printed, y, 'edge'),
    ...ticks(y, 2.2, 1.5, printed),
    label('0', left, y + 1.7),
    label('100', left + printed, y + 1.7),
    rectangle(left - 2, y - 8, left + length + 4, y - 2.2),
    ...ticks(y - 2.2, 1.8, 1.1, length),
    label('0', left, y - 6),
    label('100', left + length, y - 6),
  ];
}

export function rulerFigure(labels: FigureLabels): Figure {
  const { length, shrunk } = PRINTED;
  const cross = [line(20, 7, 34, 16, 'horizon'), line(20, 16, 34, 7, 'horizon')];
  return figure(1, 40, labels.caption(1), [
    label(labels.ruler.right, 10, 38, 'start'),
    ...measured(32, length),
    label(labels.ruler.wrong, 10, 19, 'start'),
    ...measured(13, length * shrunk),
    ...cross,
  ]);
}

/** Scissors with the pivot at the origin and the blades along +x, slightly open. */
function scissors(): Primitive[] {
  return [
    ...[1, -1].flatMap((side): Primitive[] => [
      path([at(-1, -1.1 * side), at(10, 2.8 * side), at(0.6, 1.1 * side)], 'edge', true),
      line(-1, -1.1 * side, -5, -2.5 * side, 'edge'),
      circle(at(-7, -3.2 * side), 2.1),
    ]),
    circle(ORIGIN, 0.6, 'edge', true),
  ];
}

export function filmFigure(labels: FigureLabels): Figure {
  const centre = at(32, 22.5);
  const radius = 16;
  const map = similarity(radius / CAPRICORN_RADIUS, centre);
  const ecliptic = eclipticCircle();
  const onEdge = (angle: number): Point =>
    at(centre.x + radius * Math.cos(angle), centre.y + radius * Math.sin(angle));

  return figure(3, 42, labels.caption(3), [
    // The sheet of film.
    rectangle(10, 0.3, 58, 41, 'dial'),
    ...project(
      [
        circle(ORIGIN, CAPRICORN_RADIUS),
        circle(ecliptic.centre, ecliptic.radius, 'dial'),
        ...centreMark(),
      ],
      map,
    ),
    // At the foot of the circle, where the blades follow it anticlockwise.
    ...project(scissors(), similarity(1, onEdge(-Math.PI / 2))),
    label(labels.film, 63, 34, 'start'),
    ...callout(at(62, 34), onEdge(0.75)),
  ]);
}

const length = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** A pointer of an opening: the two long sides of a narrow triangle, seen from its tip. */
interface Pointer {
  tip: Point;
  ends: [Point, Point];
}

/** Length of the longer side of a pointer. */
const sideLength = ({ tip, ends }: Pointer): number =>
  Math.max(...ends.map((end) => length(tip, end)));

/** Sides that meet at less than this make a pointer, not a corner of the frame. */
const SHARPEST_CORNER = Math.PI / 3;

function pointers(opening: readonly Primitive[]): Pointer[] {
  const sides = opening.filter((e): e is LinePrimitive => e.kind === 'line');
  const directed = sides.flatMap(({ from, to }) => [
    { tip: from, end: to },
    { tip: to, end: from },
  ]);
  return directed.flatMap((first, i) =>
    directed.slice(i + 1).flatMap((second): Pointer[] => {
      if (length(first.tip, second.tip) > 0.01) return [];
      const [a, b] = [first, second].map(({ tip, end }) =>
        Math.atan2(end.y - tip.y, end.x - tip.x),
      );
      const between = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      return between < SHARPEST_CORNER ? [{ tip: first.tip, ends: [first.end, second.end] }] : [];
    }),
  );
}

interface Bounds {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** Room a cut takes: the ends of each line and the points along each arc. */
function bounds(opening: readonly Primitive[]): Bounds {
  const points = opening.flatMap((e): Point[] => {
    if (e.kind === 'line') return [e.from, e.to];
    if (e.kind !== 'arc') return [];
    return [0, 0.25, 0.5, 0.75, 1].map((t) => pointOnCircle(e, e.start + e.sweep * t));
  });
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    bottom: Math.min(...ys),
    top: Math.max(...ys),
  };
}

/** Where the centres of the × of the waste are. */
function wasteCentres(rete: readonly Primitive[]): Point[] {
  const strokes = rete.filter((e): e is LinePrimitive => e.kind === 'line' && e.style === 'mark');
  // Each × is two strokes that rise and fall; the pin mark and the pointer axes are not diagonal.
  return strokes
    .filter(({ from, to }) => Math.abs(to.x - from.x - (to.y - from.y)) < 0.001)
    .filter(({ from, to }) => to.x - from.x > 0.001)
    .map(({ from, to }) => at((from.x + to.x) / 2, (from.y + to.y) / 2));
}

function edgeOf(e: Primitive): Edge[] {
  if (e.kind === 'line') return [{ kind: 'segment', from: e.from, to: e.to }];
  if (e.kind === 'arc') return [{ kind: 'arc', circle: e, start: e.start, sweep: e.sweep }];
  return e.kind === 'circle' ? [{ kind: 'arc', circle: e, start: 0, sweep: 2 * Math.PI }] : [];
}

/** Whether a closed cut goes round a point: a ray from it crosses the cut an odd number of times. */
function encloses(cut: readonly Primitive[], p: Point): boolean {
  const chords = cut.flatMap((e): [Point, Point][] => {
    if (e.kind === 'line') return [[e.from, e.to]];
    if (e.kind !== 'arc') return [];
    const on = (i: number): Point => pointOnCircle(e, e.start + (e.sweep * i) / 32);
    return Array.from({ length: 32 }, (_, i): [Point, Point] => [on(i), on(i + 1)]);
  });
  const crossed = chords.filter(
    ([a, b]) => a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y),
  );
  return crossed.length % 2 === 1;
}

/** Of the points inside a cut, the one farthest from every cut. */
function roomiest(points: readonly Point[], cut: readonly Primitive[], edges: readonly Edge[]) {
  const [best] = points
    .filter((p) => encloses(cut, p))
    .map((p) => ({ p, clear: Math.min(...edges.map((edge) => distanceToEdge(p, edge))) }))
    .sort((a, b) => b.clear - a.clear);
  return best;
}

/** The hatching of the pointer starts this far from its tip. */
const HATCH = { from: 2, step: 1.3 };

/** Room a «1» of the small rete needs from the cuts, in millimetres of the figure. */
const NUMBER_CLEARANCE = 1.7;

/**
 * The paper rete, whole and small with the order of the cuts, and enlarged the opening that has the
 * longest pointer.
 */
export function paperFigure(rete: GroupPrimitive, labels: FigureLabels): Figure {
  const elements = flatten(rete);
  const cuts = elements.filter((e) => e.style === 'edge');
  const edges = cuts.flatMap(edgeOf);
  const openings = cutChains(rete);
  const [{ opening, pointer }] = openings
    .flatMap((opening) => pointers(opening).map((pointer) => ({ opening, pointer })))
    .sort((a, b) => sideLength(b.pointer) - sideLength(a.pointer));
  const { tip, ends } = pointer;
  const box = bounds(opening);

  const centre = at(17, 24);
  const scale = 16.5 / CAPRICORN_RADIUS;
  const small = similarity(scale, centre);
  const waste = wasteCentres(elements);
  // One number in each opening that has room for it.
  const numbers = openings.flatMap((cut) => {
    const best = roomiest(waste, cut, edges);
    if (!best || best.clear * scale < NUMBER_CLEARANCE) return [];
    const { x, y } = small(best.p);
    return [label('1', x, y)];
  });

  // The enlarged opening, centred in the right half.
  const zoom = Math.min(40 / (box.right - box.left), 43 / (box.top - box.bottom));
  const big = similarity(zoom, {
    x: 59 - (zoom * (box.left + box.right)) / 2,
    y: 23 - (zoom * (box.bottom + box.top)) / 2,
  });
  // One × of the waste, to tie the enlargement to the text.
  const cross = big(roomiest(waste, opening, edges).p);

  // Beside each side of the pointer, outside it, from near the tip towards the base.
  const point = big(tip);
  const [first, second] = ends.map(big);
  const arrows = [
    [first, second],
    [second, first],
  ].flatMap(([end, other]) => {
    const size = length(point, end);
    const along = { x: (end.x - point.x) / size, y: (end.y - point.y) / size };
    let out = { x: -along.y, y: along.x };
    if ((other.x - point.x) * out.x + (other.y - point.y) * out.y > 0) {
      out = { x: -out.x, y: -out.y };
    }
    const beside = (t: number): Point =>
      at(point.x + along.x * t + out.x * 1.3, point.y + along.y * t + out.y * 1.3);
    return arrow(beside(0.5), beside(size - 0.5));
  });

  const outer = at(centre.x + 16.5 * Math.cos(0.75), centre.y + 16.5 * Math.sin(0.75));

  // Thin lines across the pointer, which is card that stays, up to short of its tip.
  const onSide = (end: Point, t: number): Point =>
    at(
      point.x + ((end.x - point.x) * t) / length(point, end),
      point.y + ((end.y - point.y) * t) / length(point, end),
    );
  const slant = 0.8;
  const reach = Math.min(length(point, first), length(point, second)) - slant;
  const hatching = Array.from(
    { length: Math.floor((reach - HATCH.from) / HATCH.step) + 1 },
    (_, i) => {
      const t = HATCH.from + i * HATCH.step;
      const [a, b] = [onSide(first, t), onSide(second, t + slant)];
      return line(a.x, a.y, b.x, b.y, 'dial');
    },
  );
  const names = labels.paper;

  return figure(4, 52, labels.caption(4), [
    ...project(cuts, small, 'edge'),
    // The opening that is enlarged.
    ...project(opening, small, 'horizon'),
    ...numbers,
    label('2', 33, 41),
    ...callout(at(32, 40), outer),
    ...project(opening, big, 'edge'),
    line(cross.x - 1.2, cross.y - 1.2, cross.x + 1.2, cross.y + 1.2, 'mark'),
    line(cross.x - 1.2, cross.y + 1.2, cross.x + 1.2, cross.y - 1.2, 'mark'),
    ...hatching,
    ...arrows,
    label(names.waste, cross.x + 2.2, cross.y, 'start'),
    label(names.card, 40, 19, 'end'),
    label(names.tip, 69.5, 46),
    ...callout(at(63, 44.3), point),
  ]);
}
