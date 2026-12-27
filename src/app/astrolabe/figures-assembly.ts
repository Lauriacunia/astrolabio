// The figures about putting the parts together: aligning the two sheets (2), the vanes (5) and the
// split pin (6).

import { CAPRICORN_RADIUS, MOTHER_RADIUS, OBLIQUITY } from './constants';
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
import { motherOutline } from './outline';
import { flatten, type Primitive } from './primitives';
import { declinationRadius, ORIGIN, type Point } from './projection';
import { buildVane } from './rule-alidade';
import { line } from './shapes';

/** Figure 2: the scale of the three layers, and how much the angle narrows them. */
const LAYER = { scale: 0.155, squeeze: 0.42, centreY: 19.5, thickness: 1.5 };
const FRONT_X = 17;
const BOARD_X = 42;
const BACK_X = 66;
/** Heights of the two pins on the mother: the centre and the suspension hole. */
const PINS = [0, 115];

export function layersFigure(labels: FigureLabels): Figure {
  const { scale, squeeze, centreY, thickness } = LAYER;
  const seen =
    (x: number) =>
    (p: Point): Point =>
      at(x + p.x * scale * squeeze, centreY + p.y * scale);
  // Without the balance marks, too small to see here.
  const outline = flatten(motherOutline()).filter((e) => e.style !== 'mark');
  const layer = (x: number): Primitive[] => project(outline, seen(x), 'edge');

  // Only the printed side of the front faces this way.
  const plate = project(
    [CAPRICORN_RADIUS, declinationRadius(0), declinationRadius(OBLIQUITY)].map((radius) =>
      circle(ORIGIN, radius),
    ),
    seen(FRONT_X),
    'dial',
  );

  const pins = PINS.flatMap((height) => {
    const y = centreY + height * scale;
    // Half of the width of a sheet at this height: behind it the pin is hidden.
    const half = (height ? 10 : MOTHER_RADIUS) * scale * squeeze;
    const head = 2.5;
    return [
      circle(at(head, y), 1, 'edge', true),
      line(head, y, FRONT_X, y, 'edge'),
      line(FRONT_X + half, y, BOARD_X, y, 'edge'),
      line(BOARD_X + thickness + half, y, BACK_X, y, 'edge'),
      line(BACK_X + half, y, 77, y, 'edge'),
      arrowHead(at(BACK_X, y), at(77, y)),
      ...[FRONT_X, BOARD_X, BACK_X].map((x) => circle(at(x, y), 0.4, 'edge', true)),
    ];
  });

  const names = labels.layers;
  return figure(2, 44, labels.caption(2), [
    ...layer(FRONT_X),
    ...plate,
    ...layer(BOARD_X),
    // The thickness of the card: the half of its far edge that shows.
    ...project(
      [
        {
          kind: 'arc',
          centre: ORIGIN,
          radius: MOTHER_RADIUS,
          start: -Math.PI / 2,
          sweep: Math.PI,
          style: 'edge',
        },
      ],
      seen(BOARD_X + thickness),
    ),
    ...[-1, 1].map((side) => {
      const y = centreY + side * MOTHER_RADIUS * scale;
      return line(BOARD_X, y, BOARD_X + thickness, y, 'edge');
    }),
    ...layer(BACK_X),
    ...pins,
    label(names.pin, 0.5, 29, 'start'),
    ...callout(at(4, 30.7), at(7, centreY + PINS[1] * scale)),
    label(names.front, FRONT_X, 1.8),
    label(names.board, BOARD_X, 1.8),
    label(names.back, BACK_X, 1.8),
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

  return figure(5, 44, labels.caption(5), [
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
