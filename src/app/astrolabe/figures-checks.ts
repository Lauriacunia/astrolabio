// The figures about using the finished astrolabe: the test of the longest day (7) and a star
// measured at night (8). Never the Sun in figure 8, so that nobody copies the pose by day.

import { inside } from './clip';
import { CAPRICORN_RADIUS, DEGREE, OBLIQUITY, toRadians } from './constants';
import type { FigureLabels } from './data/instructions-text';
import {
  at,
  callout,
  circle,
  figure,
  label,
  path,
  project,
  similarity,
  type Figure,
} from './figure-kit';
import { BAND_WIDTH } from './film-rete';
import { motherOutline } from './outline';
import { flatten, type Primitive } from './primitives';
import {
  altitudeCircle,
  declinationRadius,
  eclipticCircle,
  ORIGIN,
  pointAt,
  type Point,
} from './projection';
import { toolOutline } from './rule-alidade';
import { clippedCircle, line } from './shapes';
import { longestDaySunrise } from './time-table';

export interface LongestDay {
  /** Degrees, north positive. */
  latitude: number;
  /** As written in the test beside the figure. */
  altitude: number;
  sunrise: string;
}

const PLATE_RADIUS = 15.5;
const PLATE_SCALE = PLATE_RADIUS / CAPRICORN_RADIUS;
const HOUR_TICK = 4;
/** Longitude 90°, between Gemini and Cancer, is this direction on a rete that has not been turned. */
const CANCER_DIRECTION = Math.PI;

/** The plate with the ecliptic of the rete turned so that its Cancer point is at `hourAngle`. */
function plate(centre: Point, latitude: number, hourAngle: number): Primitive[] {
  const map = similarity(PLATE_SCALE, centre);
  const edge = { centre: ORIGIN, radius: CAPRICORN_RADIUS };
  const clipped = (altitude: number, style: 'dial' | 'horizon'): Primitive[] =>
    clippedCircle(altitudeCircle(altitude, latitude), style, [inside(edge)]);
  const turn = Math.PI / 2 - hourAngle - CANCER_DIRECTION;
  const ecliptic = eclipticCircle();
  const turned = similarity(1, ORIGIN, turn)(ecliptic.centre);
  const hours = Array.from({ length: 24 }, (_, hour): Primitive => {
    const angle = hour * 15 * DEGREE;
    const [x, y] = [Math.sin(angle), Math.cos(angle)];
    const [from, to] = [CAPRICORN_RADIUS, CAPRICORN_RADIUS + HOUR_TICK];
    return line(from * x, from * y, to * x, to * y, 'dial');
  });
  const meridian = declinationRadius(-OBLIQUITY);

  return [
    ...project(
      [
        circle(ORIGIN, CAPRICORN_RADIUS, 'dial'),
        ...hours,
        line(0, -meridian, 0, meridian, 'dial'),
        ...[20, 40, 60].flatMap((degrees) => clipped(degrees * DEGREE, 'dial')),
        ...clipped(0, 'horizon'),
        circle(turned, ecliptic.radius),
        circle(turned, ecliptic.radius - BAND_WIDTH, 'dial'),
      ],
      map,
    ),
    circle(map(pointAt(hourAngle, OBLIQUITY)), 0.9, 'edge', true),
  ];
}

export function longestDayFigure(
  { latitude, altitude, sunrise }: LongestDay,
  labels: FigureLabels,
): Figure {
  const phi = toRadians(latitude);
  const rising = longestDaySunrise(phi);
  const [noon, dawn] = [at(17, 18), at(61, 18)];
  const names = labels.longestDay;

  // The rule, its fiducial edge through the Cancer point.
  const direction = Math.PI / 2 - rising;
  const rule = project(toolOutline(), similarity(PLATE_SCALE, dawn, direction), 'edge');
  const towards = (centre: Point, radius: number): Point =>
    similarity(radius, centre, direction)(at(1, 0));
  const read = towards(dawn, PLATE_RADIUS + 3.2);
  const point = similarity(PLATE_SCALE, noon)(pointAt(0, OBLIQUITY));

  return figure(7, 40, labels.caption(7), [
    ...plate(noon, phi, 0),
    label(names.south, noon.x, 36),
    label(`${altitude}°`, 34, 34),
    ...callout(at(31.5, 33), point),

    ...plate(dawn, phi, rising),
    ...rule,
    label(names.south, dawn.x, 36),
    label(names.east, dawn.x - PLATE_RADIUS - 3, dawn.y),
    label(sunrise, read.x, read.y, 'end'),
  ]);
}

/** Figure 8: the scale of the mother, and the tilt of the alidade, which is the altitude. */
const HANGING = { scale: 0.14, centre: at(45, 14), tilt: 32 * DEGREE };
/** The vanes are drawn larger than to scale, so that their notches show. */
const WALL = { height: 7, width: 5.5, notch: 2 };

function star(centre: Point, radius: number): Primitive {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const reach = i % 2 ? radius * 0.42 : radius;
    return at(centre.x + reach * Math.cos(angle), centre.y + reach * Math.sin(angle));
  });
  return path(points, 'edge', true);
}

/** An eye seen from the front: two lids and the pupil. */
function eyeAt({ x, y }: Point): Primitive[] {
  const lids: Primitive[] = [1, -1].map((side) => ({
    kind: 'path',
    style: 'edge',
    commands: [
      { type: 'move', to: at(x - 3.5, y) },
      {
        type: 'curve',
        control1: at(x - 1.5, y + 2.6 * side),
        control2: at(x + 1.5, y + 2.6 * side),
        to: at(x + 3.5, y),
      },
    ],
  }));
  return [...lids, circle(at(x + 0.4, y), 1, 'edge', true)];
}

export function starFigure(labels: FigureLabels): Figure {
  const { scale, centre, tilt } = HANGING;
  const names = labels.star;
  const u = at(Math.cos(tilt), Math.sin(tilt));
  const n = at(-u.y, u.x);
  const on = (along: number, above: number): Point =>
    at(centre.x + u.x * along + n.x * above, centre.y + u.y * along + n.y * above);
  const sight = WALL.height - WALL.notch;

  // Seen aslant, so that the notch in the top of each wall shows.
  const wall = (along: number): Primitive => {
    const half = WALL.width / 2;
    const corner = (across: number, up: number): Point =>
      on(along - across * 0.55, up + across * 0.4);
    return path(
      [
        corner(-half, 0),
        corner(-half, WALL.height),
        corner(-1, WALL.height),
        corner(0, sight),
        corner(1, WALL.height),
        corner(half, WALL.height),
        corner(half, 0),
      ],
      'edge',
      true,
    );
  };
  const vanes = [-60, 60].map((x) => x * scale);

  const eye = on(-29, sight);
  const target = on(29, sight);
  const hole = at(centre.x, centre.y + 115 * scale);
  const ray = on(-25, sight);
  const arcRadius = 9;

  return figure(8, 41, labels.caption(8), [
    ...project(
      flatten(motherOutline()).filter((e) => e.style !== 'mark'),
      similarity(scale, centre),
    ),
    ...project(toolOutline(), similarity(scale, centre, tilt), 'edge'),
    circle(centre, 0.6),
    ...vanes.map(wall),
    // The thread.
    path([at(hole.x - 0.2, hole.y), at(centre.x, 39), at(hole.x + 0.2, hole.y)], 'dial'),
    label(names.thread, centre.x + 3, 37, 'start'),
    ...callout(at(centre.x + 2.3, 37), at(centre.x, 35)),

    // The line of sight, from the eye through both notches to the star.
    line(ray.x, ray.y, on(25.5, sight).x, on(25.5, sight).y, 'twilight'),
    star(target, 2.4),
    ...eyeAt(eye),

    label(names.notches, 20, 28),
    ...vanes.flatMap((x) => callout(at(25.5, 28), on(x, sight))),

    line(ray.x, ray.y, ray.x + 13, ray.y, 'dial'),
    { kind: 'arc', centre: ray, radius: arcRadius, start: 0, sweep: tilt, style: 'dial' },
    label(names.altitude, ray.x + 9, ray.y - 2.2),
  ]);
}
