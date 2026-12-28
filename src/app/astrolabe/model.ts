// The astrolabe of the front cover, assembled from the drawings of its parts and seen at an angle,
// with its layers drawn apart: alidade, body, rete, rule and pin, from the back to the front. The
// thicknesses and gaps are exaggerated, so that they can be seen.

import { CAPRICORN_RADIUS, DEGREE } from './constants';
import { placed, reteRadius, vaneWall, type Wall } from './flat-geometry';
import type { GroupPrimitive, PathCommand, Primitive, StyleName } from './primitives';
import { ORIGIN, type Point } from './projection';
import { circleLoop, engrave, extrude, flat, loopsOf, mapCommand, type Loop } from './solid';
import { orthographicView, type Space, type View } from './view';

/** The drawings of the parts, as they are on their pages: each around its own pin. */
export interface ModelParts {
  front: GroupPrimitive;
  /** The film rete, with its constellations. */
  rete: GroupPrimitive;
  rule: GroupPrimitive;
  alidade: GroupPrimitive;
  pinholeVane: GroupPrimitive;
  targetVane: GroupPrimitive;
}

export const MODEL_VIEW = { yaw: 32 * DEGREE, pitch: 15 * DEGREE, roll: -4 * DEGREE };

/** How each moving part is turned, so that they do not line up. */
const TURN = { rete: 108 * DEGREE, rule: 37 * DEGREE, alidade: 21 * DEGREE };

/** Heights in millimetres of the instrument, from the middle of the body towards the reader. */
export const HEIGHTS = {
  alidadeBack: -68,
  alidadeFront: -65,
  bodyBack: -4.5,
  face: 4.5,
  reteBack: 21,
  rete: 23,
  ruleBack: 29,
  rule: 32,
};

const PIN = { shank: 2.6, head: 6, headThickness: 3 };
const VANE_THICKNESS = 2;
/** The vanes stand higher than on paper, to be seen. */
const VANE_STRETCH = 2;
/** Width of the outer ring of the rete. */
const RING = 2.6;
/** Around the name and latitude on the plate, where the rete is left out so that they read. */
const NAMES_AREA = { centre: { x: 0, y: -70.5 }, halfWidth: 24, halfHeight: 9 };
/** Where the shadows of what floats fall on the face: down and to the right, from the light. */
const SHADOW: Point = { x: 5.5, y: -7.5 };

const move = (point: Point, by: Point): Point => ({ x: point.x + by.x, y: point.y + by.y });

const shifted = (loops: readonly Loop[], by: Point): Loop[] =>
  loops.map((loop) =>
    loop.map(({ from, command }) => ({
      from: move(from, by),
      command: mapCommand(command, (p) => move(p, by)) as typeof command,
    })),
  );

const turned = (drawing: GroupPrimitive, rotation: number): GroupPrimitive => ({
  ...drawing,
  rotation,
});

const rotate = ({ x, y }: Point, angle: number): Point => ({
  x: x * Math.cos(angle) - y * Math.sin(angle),
  y: x * Math.sin(angle) + y * Math.cos(angle),
});

const polygon = (points: Space[], view: View): PathCommand[] => [
  ...points.map((point, i): PathCommand => ({
    type: i ? 'line' : 'move',
    to: view.project(point),
  })),
  { type: 'close' },
];

/** A face and its outline. */
const painted = (commands: PathCommand[], style: StyleName): Primitive[] => [
  { kind: 'path', commands, style, filled: true },
  { kind: 'path', commands, style: 'model-edge' },
];

/**
 * A vane standing behind the alidade, at right angles to it: its edges that show, then the face
 * turned towards the reader, with its hole and marks.
 */
function vane({ x, y, shape, marks }: Wall, turn: number, view: View): Primitive[] {
  /** A point of the wall, `u` across the alidade, `v` up it and `w` along it. */
  const at = ({ x: u, y: v }: Point, w: number): Space => ({
    ...rotate({ x: x + w, y: y + u }, turn),
    z: HEIGHTS.alidadeBack - v * VANE_STRETCH,
  });
  const along = rotate({ x: 1, y: 0 }, turn);
  const side = view.depth({ ...along, z: 0 }) > 0 ? 1 : -1;
  const half = (side * VANE_THICKNESS) / 2;

  const edges = shape.outline.map((from, i) => {
    const to = shape.outline[(i + 1) % shape.outline.length];
    const points = [at(from, -half), at(to, -half), at(to, half), at(from, half)];
    const depth = points.reduce((sum, point) => sum + view.depth(point), 0);
    return { depth, shapes: painted(polygon(points, view), 'model-wall-3') };
  });

  // The hole runs against the outline, so that it stays open.
  const face = [shape.outline, ...shape.holes.map((hole) => [...hole].reverse())].flatMap((loop) =>
    polygon(
      loop.map((point) => at(point, half)),
      view,
    ),
  );

  return [
    ...edges.sort((a, b) => a.depth - b.depth).flatMap((edge) => edge.shapes),
    ...painted(face, 'model-vane'),
    ...marks.map(({ line, style }): Primitive => ({
      kind: 'path',
      style,
      commands: line.points.map((point, i) => ({
        type: i ? 'line' : 'move',
        to: view.project(at(point, half)),
      })),
    })),
  ];
}

/** A round rod or head on the axis of the pin. */
const rod = (radius: number, back: number, front: number, view: View): Primitive[] =>
  extrude([circleLoop(ORIGIN, radius)], { back, front, face: 'model-pin' }, view);

/** The outer ring of the rete and the band of its ecliptic, as solid pieces. */
function reteFrame(rete: GroupPrimitive): Loop[][] {
  const circle = (style: StyleName) => {
    const found = placed(rete).find((e) => e.kind === 'circle' && e.style === style);
    if (found?.kind !== 'circle') throw new Error(`The rete has no ${style}`);
    return found;
  };
  const edge = reteRadius(rete);
  const [outer, inner] = [circle('rete-ecliptic'), circle('rete-ecliptic-band')];
  return [
    [circleLoop(ORIGIN, edge), circleLoop(ORIGIN, edge - RING, true)],
    [circleLoop(outer.centre, outer.radius), circleLoop(inner.centre, inner.radius, true)],
  ];
}

/** The lines and stars of the rete, without those that would cross the names on the plate. */
function reteLines(rete: GroupPrimitive, view: View): Primitive[] {
  const { centre, halfWidth, halfHeight } = NAMES_AREA;
  const names = view.project({ ...centre, z: HEIGHTS.face });
  const overNames = (point: Point): boolean =>
    Math.abs(point.x - names.x) < halfWidth && Math.abs(point.y - names.y) < halfHeight;
  // Without the texts: at this size they are only noise over the plate.
  return engrave(rete, HEIGHTS.rete, view).filter(
    (element) =>
      element.kind === 'path' &&
      // The long circles stay whole.
      (element.style === 'rete-edge' ||
        element.style === 'rete-equator' ||
        !extent(element).some(overNames)),
  );
}

/** The whole astrolabe, from the back to the front, around the pin at the origin. */
export function buildModel(parts: ModelParts, view: View): Primitive[] {
  const alidade = turned(parts.alidade, TURN.alidade);
  const rete = turned(parts.rete, TURN.rete);
  const rule = turned(parts.rule, TURN.rule);
  const outline = loopsOf(parts.front);
  const frame = reteFrame(rete);
  const blade = loopsOf(rule);

  const walls = ([parts.pinholeVane, parts.targetVane] as const).map((strip, i) =>
    vaneWall(strip, parts.alidade, i ? -1 : 1),
  );
  // The farther vane first.
  const vanes = walls
    .map((wall) => ({
      wall,
      depth: view.depth({ ...rotate({ x: wall.x, y: wall.y }, TURN.alidade), z: 0 }),
    }))
    .sort((a, b) => a.depth - b.depth)
    .flatMap(({ wall }) => vane(wall, TURN.alidade, view));

  return [
    ...vanes,
    ...extrude(
      loopsOf(alidade),
      { back: HEIGHTS.alidadeBack, front: HEIGHTS.alidadeFront, face: 'model-vane' },
      view,
    ),
    ...rod(PIN.shank, HEIGHTS.alidadeFront, HEIGHTS.bodyBack, view),

    ...extrude(outline, { back: HEIGHTS.bodyBack, front: HEIGHTS.face, face: 'model-limb' }, view),
    flat([circleLoop(ORIGIN, CAPRICORN_RADIUS)], HEIGHTS.face, view, 'model-plate'),
    // Each shadow on its own: two in one path could cancel where they cross.
    ...[...frame, blade].map((loops) =>
      flat(shifted(loops, SHADOW), HEIGHTS.face, view, 'model-shadow'),
    ),
    ...engrave(parts.front, HEIGHTS.face, view),
    ...rod(PIN.shank, HEIGHTS.face, HEIGHTS.rete, view),

    ...frame.flatMap((loops) =>
      extrude(loops, { back: HEIGHTS.reteBack, front: HEIGHTS.rete, face: 'model-rete' }, view),
    ),
    ...reteLines(rete, view),
    ...rod(PIN.shank, HEIGHTS.rete, HEIGHTS.ruleBack, view),

    ...extrude(blade, { back: HEIGHTS.ruleBack, front: HEIGHTS.rule, face: 'model-blade' }, view),
    ...engrave(rule, HEIGHTS.rule, view),
    ...rod(PIN.head, HEIGHTS.rule, HEIGHTS.rule + PIN.headThickness, view),
  ];
}

export interface Box {
  left: number;
  bottom: number;
  width: number;
  height: number;
}

/** The points that bound a path or a text of the model. */
function extent(element: Primitive): Point[] {
  if (element.kind === 'text') return [element.position];
  if (element.kind !== 'path') throw new Error(`The model has no ${element.kind}`);
  return element.commands.flatMap((command) => {
    if (command.type === 'close') return [];
    return command.type === 'curve'
      ? [command.control1, command.control2, command.to]
      : [command.to];
  });
}

/** The model, scaled and moved to be as large as it can inside `box`, and centred in it. */
export function fitModel(elements: readonly Primitive[], box: Box): Primitive[] {
  const points = elements.flatMap(extent);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(box.width / (right - left), box.height / (top - bottom));
  const map = ({ x, y }: Point): Point => ({
    x: box.left + box.width / 2 + (x - (left + right) / 2) * scale,
    y: box.bottom + box.height / 2 + (y - (bottom + top) / 2) * scale,
  });

  return elements.map((element): Primitive => {
    if (element.kind === 'text') {
      const { xx, xy, yx, yy } = element.matrix!;
      return {
        ...element,
        position: map(element.position),
        matrix: { xx: xx * scale, xy: xy * scale, yx: yx * scale, yy: yy * scale },
      };
    }
    if (element.kind !== 'path') throw new Error(`The model has no ${element.kind}`);
    return { ...element, commands: element.commands.map((c) => mapCommand(c, map)) };
  });
}

/** The astrolabe as it is drawn on the cover. */
export function coverModel(parts: ModelParts, box: Box): Primitive[] {
  const { yaw, pitch, roll } = MODEL_VIEW;
  return fitModel(buildModel(parts, orthographicView(yaw, pitch, roll)), box);
}
