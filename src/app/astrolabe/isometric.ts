// Line drawings of the parts in perspective, made from the drawings of the parts themselves: each
// part is a thin solid, seen from above and turned a little. The page shows one for each assembly
// step and for the two retes; the PDF can use them too. They are drawing primitives, as everything
// else here, with their own colours.

import { placed, vaneWall } from './flat-geometry';
import { translate } from './paper';
import {
  STROKES,
  type Colours,
  type GroupPrimitive,
  type PathCommand,
  type PathPrimitive,
  type Primitive,
  type StyleName,
} from './primitives';
import { ORIGIN, type Point } from './projection';
import { circleLoop, engrave, extrude, flat, loopsOf, type Loop } from './solid';
import { orthographicView, type View } from './view';

const DEGREE = Math.PI / 180;

const INK = '#3d2be0';

/** White faces, violet lines and shaded violet walls, for a light background. */
export const BLUEPRINT_COLOURS: Colours = {
  ...Object.fromEntries(Object.keys(STROKES).map((style) => [style, INK])),
  'model-limb': '#ffffff',
  'model-blade': '#e4e1ff',
  'model-vane': '#cfc9ff',
  'model-rete': '#a9a0fa',
  'model-pin': INK,
  'model-wall-1': '#5a49e6',
  'model-wall-2': '#6e5fea',
  'model-wall-3': '#8074ee',
  'model-wall-4': '#968cf2',
  'model-wall-5': '#aaa2f6',
  'model-edge': INK,
};

/** Too fine to be seen at the size of these drawings: left out to keep them light. */
const UNSEEN: ReadonlySet<StyleName> = new Set(['dial-tick', 'altitude', 'rete-ecliptic-tick']);

/** The drawings of the parts, as they are on their pages: each around its own pin. */
export interface DrawnParts {
  front: GroupPrimitive;
  back: GroupPrimitive;
  rule: GroupPrimitive;
  alidade: GroupPrimitive;
  filmRete: GroupPrimitive;
  paperRete: GroupPrimitive;
  pinholeVane: GroupPrimitive;
  targetVane: GroupPrimitive;
}

/** A drawing around the origin, with the size of the frame that holds it. */
export interface Figure {
  elements: Primitive[];
  width: number;
  height: number;
}

/** All the figures have this shape, so that their room can be kept before they are drawn. */
export const FIGURE_FRAME = { width: 240, height: 180 };

/** A drawing without the crosses that mark waste, which mean nothing in perspective. */
export function withoutMarks(drawing: GroupPrimitive): GroupPrimitive {
  return {
    ...drawing,
    children: drawing.children
      .filter((child) => child.kind === 'group' || child.style !== 'mark')
      .map((child) => (child.kind === 'group' ? withoutMarks(child) : child)),
  };
}

const spun = (drawing: GroupPrimitive, angle: number): GroupPrimitive => ({
  ...drawing,
  rotation: drawing.rotation + angle * DEGREE,
});

const seenAt = (pitch = -56): View => orthographicView(0, pitch * DEGREE);

/** The strokes of a drawing on the plane at `z`, without its texts and its finest lines. */
const lines = (drawing: Primitive, z: number, view: View): Primitive[] =>
  engrave(drawing, z, view).filter(
    (element) => element.kind === 'path' && !UNSEEN.has(element.style),
  );

interface Slab {
  turn?: number;
  /** The height of its back face. */
  z?: number;
  thickness?: number;
  face?: StyleName;
  /** Whether the drawing is engraved on its front face. */
  engraved?: boolean;
  view?: View;
}

/** One part lying flat. */
function slab(
  drawing: GroupPrimitive,
  {
    turn = -24,
    z = 0,
    thickness = 3,
    face = 'model-limb',
    engraved = true,
    view = seenAt(),
  }: Slab = {},
): Primitive[] {
  const turned = spun(drawing, turn);
  const front = z + thickness;
  return [
    ...extrude(loopsOf(turned), { back: z, front, face }, view),
    ...(engraved ? lines(turned, front, view) : []),
  ];
}

const path = (points: Point[], style: StyleName, filled = false): PathPrimitive => ({
  kind: 'path',
  commands: [
    ...points.map((to, i): PathCommand => ({ type: i ? 'line' : 'move', to })),
    { type: 'close' },
  ],
  style,
  filled,
});

/** The cut lines of a drawing, which `engrave` leaves to the solid. */
const cutLines = (drawing: Primitive, z: number, view: View): Primitive =>
  flat(loopsOf(drawing), z, view, 'edge', false);

/** A sheet of A4 paper with the drawing on it. */
function sheet(drawing: GroupPrimitive): Primitive[] {
  const view = seenAt();
  const turn = -24 * DEGREE;
  const corners = [
    [-105, -148.5],
    [105, -148.5],
    [105, 148.5],
    [-105, 148.5],
  ].map(([x, y]) => ({
    x: x * Math.cos(turn) - y * Math.sin(turn),
    y: x * Math.sin(turn) + y * Math.cos(turn),
  }));
  const loop: Loop = corners.map((from, i) => ({
    from,
    command: { type: 'line', to: corners[(i + 1) % corners.length] },
  }));
  return [
    ...extrude([loop], { back: 0, front: 1.5, face: 'model-limb' }, view),
    ...lines(spun(drawing, -24), 1.5, view),
    cutLines(spun(drawing, -24), 1.5, view),
  ];
}

/** The alidade with its two vanes standing under it. */
function sights(parts: DrawnParts, z: number, turn: number, view: View): Primitive[] {
  const alidade = spun(parts.alidade, turn);
  const cos = Math.cos(alidade.rotation);
  const sin = Math.sin(alidade.rotation);
  const vanes = ([parts.pinholeVane, parts.targetVane] as const).flatMap((strip, i) => {
    const wall = vaneWall(strip, parts.alidade, i ? -1 : 1);
    const corners = wall.shape.outline.map(({ x: u, y: v }) => {
      const [x, y] = [wall.x, wall.y + u];
      return view.project({ x: x * cos - y * sin, y: x * sin + y * cos, z: z - 1.6 * v });
    });
    return [path(corners, 'model-vane', true), path(corners, 'model-edge')];
  });
  return [...vanes, ...slab(parts.alidade, { turn, z, face: 'model-blade', view })];
}

/** Every part in its place along the pin, `gap` millimetres apart. */
function stack(parts: DrawnParts, gap: number): Primitive[] {
  const view = seenAt();
  const rod = (radius: number, back: number, front: number): Primitive[] =>
    extrude([circleLoop(ORIGIN, radius)], { back, front, face: 'model-pin' }, view);
  const pin = 2 * gap;
  return [
    ...sights(parts, -gap, 24, view),
    ...slab(parts.front, { thickness: 6, view }),
    ...slab(withoutMarks(parts.paperRete), { turn: 46, z: gap, face: 'model-rete', view }),
    ...slab(parts.rule, { turn: 36, z: 1.6 * gap, face: 'model-blade', view }),
    ...rod(2.5, pin - 16, pin),
    ...rod(7, pin, pin + 3),
  ];
}

/** The box that holds the paths of a drawing. */
export function boundsOf(elements: readonly Primitive[]) {
  let [left, bottom, right, top] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = ({ x, y }: Point): void => {
    [left, bottom] = [Math.min(left, x), Math.min(bottom, y)];
    [right, top] = [Math.max(right, x), Math.max(top, y)];
  };
  for (const element of elements.flatMap((e) => placed(e))) {
    if (element.kind === 'circle') {
      const { centre, radius } = element;
      add({ x: centre.x - radius, y: centre.y - radius });
      add({ x: centre.x + radius, y: centre.y + radius });
    } else if (element.kind === 'line') {
      add(element.from);
      add(element.to);
    } else if (element.kind === 'path') {
      for (const command of element.commands) {
        if (command.type === 'close') continue;
        if (command.type === 'curve') {
          add(command.control1);
          add(command.control2);
        }
        add(command.to);
      }
    }
  }
  return { left, bottom, right, top };
}

/** Centred in the frame, which grows, keeping its shape, around a drawing too large for it. */
function framed(elements: Primitive[]): Figure {
  const { left, bottom, right, top } = boundsOf(elements);
  const { width, height } = FIGURE_FRAME;
  const grown = Math.max(1, (right - left + 4) / width, (top - bottom + 4) / height);
  const by = { x: -(left + right) / 2, y: -(bottom + top) / 2 };
  return {
    elements: elements.map((element) => translate(element, by)),
    width: width * grown,
    height: height * grown,
  };
}

export interface StepFigure {
  /** Whether it shows the plate, and so changes with the municipality. */
  ofPlace: boolean;
  draw(parts: DrawnParts): Figure;
}

const step = (ofPlace: boolean, draw: (parts: DrawnParts) => Primitive[]): StepFigure => ({
  ofPlace,
  draw: (parts) => framed(draw(parts)),
});

/** One for each assembly step, in order. */
export const STEP_FIGURES: readonly StepFigure[] = [
  step(true, ({ front }) => sheet(front)),
  step(false, ({ back }) => slab(back, { thickness: 4 })),
  step(true, ({ front }) => [
    ...slab(front, { thickness: 7, face: 'model-blade', engraved: false }),
    ...slab(front, { z: 52, thickness: 1.2 }),
  ]),
  step(true, ({ front }) => slab(front, { thickness: 9 })),
  step(false, ({ paperRete }) => slab(withoutMarks(paperRete), { turn: 40, face: 'model-rete' })),
  step(false, ({ rule, alidade }) => [
    ...slab(rule, { turn: 20, face: 'model-blade' }).map((e) => translate(e, { x: -10, y: 26 })),
    ...slab(alidade, { turn: 20, face: 'model-rete' }).map((e) => translate(e, { x: 10, y: -30 })),
  ]),
  step(false, (parts) => sights(parts, 0, 20, seenAt())),
  step(true, (parts) => stack(parts, 46)),
  step(true, ({ front }) => [
    ...lines(front, 0, seenAt(0)),
    cutLines(front, 0, seenAt(0)),
    // The thread, through the hole of the throne.
    path(
      [
        { x: 0, y: 115 },
        { x: -12, y: 148 },
        { x: 0, y: 172 },
        { x: 12, y: 148 },
      ],
      'edge',
    ),
  ]),
];

/** The back, ready to be glued to the card. */
export const backFigure = ({ back }: Pick<DrawnParts, 'back'>): Figure =>
  framed(slab(back, { thickness: 4 }));

/** Heights of the back, the card and the front when they are drawn apart. */
const APART = 105;
/** How far the pins reach above the front and below the back. */
const PIN_REACH = { above: 80, below: 80 };
/** The pins go through the centre and the suspension hole. */
const PIN_HOLES: readonly Point[] = [ORIGIN, { x: 0, y: 115 }];

export interface ExplodedSheets {
  /** In the millimetres of the parts, around the pin of the card. */
  elements: Primitive[];
  /** The head of each pin. */
  heads: Point[];
  /** The rightmost point of the back, of the card and of the front. */
  sides: Point[];
}

/** The back, the card and the front one over another, with a pin through each of the two holes. */
export function explodedSheets(front: GroupPrimitive): ExplodedSheets {
  const view = seenAt();
  const turn = -24;
  const turned = spun(front, turn);
  const [cos, sin] = [Math.cos(turn * DEGREE), Math.sin(turn * DEGREE)];
  const holes = PIN_HOLES.map(({ x, y }) => ({ x: x * cos - y * sin, y: x * sin + y * cos }));
  const top = 2 * APART + PIN_REACH.above;
  const pins = (from: number, to: number): Primitive[] =>
    holes.map((hole) => ({
      kind: 'line',
      from: view.project({ ...hole, z: from }),
      to: view.project({ ...hole, z: to }),
      style: 'edge',
    }));
  const sheetAt = (z: number, thickness: number, face: StyleName): Primitive[] =>
    extrude(loopsOf(turned), { back: z, front: z + thickness, face }, view);

  const back = sheetAt(0, 2, 'model-limb');
  const card = sheetAt(APART, 8, 'model-blade');
  const printed = sheetAt(2 * APART, 2, 'model-limb');
  const elements = [
    ...pins(-PIN_REACH.below, 0),
    ...back,
    ...pins(2, APART),
    ...card,
    ...pins(APART + 8, 2 * APART),
    ...printed,
    ...lines(turned, 2 * APART + 2, view).filter(
      (element) => element.kind === 'path' && element.style !== 'azimuth',
    ),
    ...pins(2 * APART + 2, top),
  ];
  return {
    elements,
    heads: holes.map((hole) => view.project({ ...hole, z: top })),
    sides: [back, card, printed].map((drawn) => {
      const { right, bottom, top: high } = boundsOf(drawn);
      return { x: right, y: (bottom + high) / 2 };
    }),
  };
}

/** The openwork rete, solid. */
export const paperReteFigure = ({ paperRete }: DrawnParts): Figure =>
  framed(slab(withoutMarks(paperRete), { turn: 30, face: 'model-rete', view: seenAt(-50) }));

/** The film rete, flat: it is a single circle of film. */
export const filmReteFigure = ({ filmRete }: DrawnParts): Figure =>
  framed(placed(filmRete).filter((e) => e.kind !== 'text' && e.kind !== 'arc-text'));
