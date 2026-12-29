// The figures about putting the parts together: aligning the two sheets (2), the vanes (5) and the
// split pin (6).

import type { FigureLabels } from './data/instructions-text';
import {
  arrow,
  arrowHead,
  at,
  callout,
  circle,
  figure,
  label,
  path,
  project,
  rectangle,
  type Figure,
} from './figure-kit';
import { boundsOf, explodedSheets } from './isometric';
import type { GroupPrimitive, Primitive } from './primitives';
import type { Point } from './projection';
import { buildVane } from './rule-alidade';
import { line } from './shapes';

/** Figure 2: the scale of the drawing in perspective, and where the card is in its box. */
const LAYER = { scale: 0.132, centre: at(33, 20.5), height: 52, labels: 56 };
/** A pin has an arrow where it comes out under the back. */
const PIN_HEAD = 1;

export function layersFigure(front: GroupPrimitive, labels: FigureLabels): Figure {
  const { scale, centre, height } = LAYER;
  const { elements, heads, sides } = explodedSheets(front);
  // The card is half way up.
  const middle = boundsOf(elements);
  const map = (p: Point): Point =>
    at(centre.x + p.x * scale, height / 2 - 1 + (p.y - (middle.bottom + middle.top) / 2) * scale);
  const drawn = project(elements, map);
  // The pin of the centre comes out below the back; the other one stays hidden behind it.
  const tip = map(elements.flatMap((e) => (e.kind === 'line' ? [e.from] : []))[0]);
  const names = labels.layers;
  const onCircle = heads.map(map);
  const named = [names.back, names.board, names.front].flatMap((name, i) => {
    const side = map(sides[i]);
    return [
      label(name, LAYER.labels, side.y, 'start'),
      ...callout(at(LAYER.labels - 1, side.y), side),
    ];
  });

  return figure(2, height, labels.caption(2), [
    ...drawn,
    ...onCircle.map((head) => circle(head, PIN_HEAD, 'edge', true)),
    arrowHead(at(tip.x, tip.y + 3), tip),
    ...named,
    label(names.pin, 0.5, onCircle[1].y - 7, 'start'),
    ...callout(at(6, onCircle[1].y - 5.3), onCircle[1]),
  ]);
}

/** Figure 5: the scale of the strip laid flat, and of the three later stages. */
const FLAT = 0.68;
const FOLDED = 0.85;
/** Foot, wall and width of a vane, in millimetres of the real strip (docs/parts-spec.md). */
const VANE = { foot: 8, wall: 14, width: 9, sight: 8, notchHalfWidth: 1.5, notchDepth: 2 };
/** Card is drawn thicker than it is, so that the two halves can be told apart. */
const CARD = 0.8;
const HOLE = 0.6;

/** The strip folded in half, seen from the front, before the feet are folded out. */
function doubled(x: number, bottom: number): Primitive[] {
  const { foot, wall, width, sight, notchHalfWidth, notchDepth } = VANE;
  const half = (width / 2) * FOLDED;
  const fold = bottom + foot * FOLDED;
  const top = fold + wall * FOLDED;
  const notch = notchHalfWidth * FOLDED;
  return [
    path(
      [
        at(x - half, bottom),
        at(x - half, top),
        at(x - notch, top),
        at(x, top - notchDepth * FOLDED),
        at(x + notch, top),
        at(x + half, top),
        at(x + half, bottom),
      ],
      'edge',
      true,
    ),
    line(x - half, fold, x + half, fold, 'fold'),
    circle(at(x, fold + sight * FOLDED), HOLE, 'mark'),
  ];
}

/**
 * A vane with its feet folded out, seen from the side: the wall edge-on, both halves of it, open at
 * the pinhole if `pierced`.
 */
function standing(x: number, base: number, pierced: boolean): Primitive[] {
  const { foot, wall, sight } = VANE;
  const top = base + wall * FOLDED;
  const hole = base + sight * FOLDED;
  const spans = pierced
    ? [
        [base, hole - HOLE],
        [hole + HOLE, top],
      ]
    : [[base, top]];
  return [
    ...[-1, 1].flatMap((side) => [
      line(x, base, x + side * foot * FOLDED, base, 'edge'),
      ...spans.map(([from, to]) => line(x + side * CARD, from, x + side * CARD, to, 'edge')),
    ]),
    line(x - CARD, top, x + CARD, top, 'edge'),
  ];
}

export function vaneFigure(labels: FigureLabels): Figure {
  const names = labels.vane;
  // The real strip, stood on end.
  const strip = project([buildVane('pinhole', '')], (p) => at(6 - p.y * FLAT, 5 + p.x * FLAT));
  const base = 9;
  const alidade = base - 1.6;
  const hole = base + VANE.sight * FOLDED;
  const next = (x: number): Primitive[] => arrow(at(x, 20), at(x + 4.5, 20));

  return figure(5, 40, labels.caption(5), [
    ...strip,
    ...next(11.5),

    ...doubled(23, 6),
    label(names.printOut, 23, 2),
    ...next(29.5),

    ...standing(43, base, false),
    label(names.glue, 43, 27),
    ...callout(at(43, 25.3), at(43, 18)),
    label(names.foot, 39, 3),
    ...callout(at(39, 4.7), at(39, base)),
    ...next(50.5),

    ...standing(67, base, true),
    rectangle(56, alidade, 79.5, base),
    label(names.hole, 67, 27),
    ...callout(at(67, 25.3), at(67, hole)),
    label(names.glue, 63, 3),
    ...callout(at(63, 4.7), at(63, base - 0.4)),
  ]);
}

const PIN_X = 27;
/** Height of each layer of figure 6, from the head of the pin down, and half its width. */
const STACK = [
  { name: 'washer', y: 36, half: 5, thickness: 1.2 },
  { name: 'rule', y: 31, half: 21.5, thickness: 1.2 },
  { name: 'rete', y: 26, half: 20.5, thickness: 1.2 },
  { name: 'body', y: 20, half: 23, thickness: 2.8 },
  { name: 'alidade', y: 14, half: 21.5, thickness: 1.2 },
  { name: 'washer', y: 6, half: 5, thickness: 1.2 },
] as const;
const HEAD_Y = 40.5;
const LEGS_Y = 2.2;
/** Where the walls of the vanes stand, as a share of half the alidade. */
const VANE_AT = 60 / 89.5;

export function pinFigure(labels: FigureLabels): Figure {
  const names = labels.pin;
  const labelled = (name: string, from: Point, y: number): Primitive[] => [
    label(name, 56, y, 'start'),
    ...callout(at(55, y), from),
  ];

  // The shaft shows between the parts.
  let from = HEAD_Y;
  const shaft: Primitive[] = [];
  for (const { y, thickness } of STACK) {
    shaft.push(line(PIN_X, from, PIN_X, y + thickness / 2, 'edge'));
    from = y - thickness / 2;
  }
  shaft.push(line(PIN_X, from, PIN_X, LEGS_Y, 'edge'));

  const layers = STACK.flatMap(({ name, y, half, thickness }) => [
    rectangle(PIN_X - half, y - thickness / 2, PIN_X + half, y + thickness / 2),
    ...labelled(names[name], at(PIN_X + half, y), y),
  ]);

  const alidade = STACK[4];
  const vanes = [-1, 1].map((side) => {
    const x = PIN_X + side * alidade.half * VANE_AT;
    return rectangle(x - 0.5, alidade.y - alidade.thickness / 2 - 4, x + 0.5, alidade.y - 0.6);
  });

  return figure(6, 46, labels.caption(6), [
    // The head of the split pin.
    path(
      [
        at(PIN_X - 3.5, HEAD_Y),
        at(PIN_X - 2.4, HEAD_Y + 1.6),
        at(PIN_X, HEAD_Y + 2.2),
        at(PIN_X + 2.4, HEAD_Y + 1.6),
        at(PIN_X + 3.5, HEAD_Y),
      ],
      'edge',
      true,
    ),
    ...shaft,
    ...layers,
    ...vanes,
    // Which side of the body each part goes.
    label(names.front, 12, 23.4),
    label(names.back, 12, 16.6),
    // The legs, bent flat one to each side.
    line(PIN_X - 11, LEGS_Y, PIN_X + 11, LEGS_Y, 'horizon'),
    ...labelled(names.legs, at(PIN_X + 11, LEGS_Y), LEGS_Y),
  ]);
}
