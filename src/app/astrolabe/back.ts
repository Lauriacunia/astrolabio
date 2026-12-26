// Back of the mother: altitude, zodiac and calendar scales, shadow square and Sun warning
// (docs/parts-spec.md, section 1). Seen from its own printed side.

import { CALENDAR } from './calendar';
import { pointOnCircle } from './clip';
import { DEGREE } from './constants';
import { CHARACTER_WIDTH } from './label-placement';
import { centreMark, motherOutline } from './outline';
import type { GroupPrimitive, Primitive, StyleName } from './primitives';
import { ORIGIN, type Point } from './projection';
import { textAt, wrapText } from './shapes';
import { ZODIAC_SIGNS, placeSign } from './zodiac-signs';

export interface BackLabels {
  /** The twelve sign names, from Aries. */
  signs: readonly string[];
  /** The twelve month abbreviations, from January. */
  months: readonly string[];
  /** The Sun safety warning. It is wrapped to fit. */
  sunWarning: string;
}

const RADIUS = {
  altitudeNumber: 91.7,
  /** Base of the altitude scale, and outside of the zodiac ring. */
  altitude: 85,
  signName: 82.2,
  degreeNumber: 78.6,
  /** Shared by the zodiac and the calendar. */
  scales: 74,
  dayNumber: 69.6,
  monthName: 65.4,
  inner: 62,
};

const SIGN_SIZE = 3;
const SIGN_HALF_SIZE = 1.5;
const SIGN_GAP = 1.2;

/** Half sides of the outer and inner lines of the shadow square. */
const SQUARE = 40;
const BAND = 35;
const PARTS = 12;
const SQUARE_NUMBER_SIZE = 2.2;

const WARNING = { size: 3.4, width: 80, lineHeight: 4.6, centre: 30 };

const at = (radius: number, direction: number): Point =>
  pointOnCircle({ centre: ORIGIN, radius }, direction);

/** Ecliptic longitude 0 is at the top, and longitude runs anticlockwise. */
const zodiacDirection = (longitude: number): number => Math.PI / 2 + longitude;

const isUpper = (direction: number): boolean => Math.sin(direction) > -1e-9;

/** Turn of a text on a circle, so that none reads upside down. */
const upright = (direction: number): number =>
  direction + (isUpper(direction) ? -Math.PI / 2 : Math.PI / 2);

const radial = (direction: number, from: number, to: number, style: StyleName): Primitive => ({
  kind: 'line',
  from: at(from, direction),
  to: at(to, direction),
  style,
});

const circle = (radius: number): Primitive => ({
  kind: 'circle',
  centre: ORIGIN,
  radius,
  style: 'dial',
});

const numberOn = (value: number, radius: number, direction: number, size: number): Primitive =>
  textAt(String(value), at(radius, direction), size, upright(direction));

const nameOn = (value: string, radius: number, direction: number, size: number): Primitive => ({
  kind: 'arc-text',
  centre: ORIGIN,
  radius,
  angle: direction,
  orientation: isUpper(direction) ? 'outward' : 'inward',
  text: value,
  size,
  style: 'label',
});

const group = (name: string, children: Primitive[]): GroupPrimitive => ({
  kind: 'group',
  name,
  rotation: 0,
  children,
});

/** Two quadrants in the upper half, from 0° at both ends of the diameter to 90° at the top. */
function altitudeScale(): Primitive[] {
  const elements: Primitive[] = [circle(RADIUS.altitude)];
  for (let degrees = 0; degrees <= 180; degrees++) {
    const length = degrees % 10 === 0 ? 3.4 : degrees % 5 === 0 ? 2.2 : 1.2;
    elements.push(
      radial(
        degrees * DEGREE,
        RADIUS.altitude,
        RADIUS.altitude + length,
        degrees % 10 === 0 ? 'dial' : 'dial-tick',
      ),
    );
    if (degrees % 10 === 0) {
      elements.push(
        numberOn(Math.min(degrees, 180 - degrees), RADIUS.altitudeNumber, degrees * DEGREE, 3.4),
      );
    }
  }
  return elements;
}

/** Symbol and name of a sign, side by side along the circle and centred on the sign. */
function sign(index: number, name: string): Primitive[] {
  const middle = zodiacDirection((index * 30 + 15) * DEGREE);
  // Reading runs clockwise on the upper half and anticlockwise on the lower half.
  const reading = isUpper(middle) ? -1 : 1;
  const nameWidth = name.length * SIGN_SIZE * CHARACTER_WIDTH;
  const half = (2 * SIGN_HALF_SIZE + SIGN_GAP + nameWidth) / 2;
  const along = (distance: number): number => middle + (reading * distance) / RADIUS.signName;
  const symbol = along(SIGN_HALF_SIZE - half);
  return [
    {
      kind: 'path',
      commands: placeSign(
        ZODIAC_SIGNS[index],
        at(RADIUS.signName, symbol),
        SIGN_HALF_SIZE,
        upright(symbol),
      ),
      style: 'mark',
    },
    nameOn(name, RADIUS.signName, along(half - nameWidth / 2), SIGN_SIZE),
  ];
}

function zodiacScale(names: readonly string[]): Primitive[] {
  const elements: Primitive[] = [];
  for (let degrees = 0; degrees < 360; degrees++) {
    const length = degrees % 10 === 0 ? 3 : degrees % 5 === 0 ? 1.8 : 1;
    elements.push(
      radial(
        zodiacDirection(degrees * DEGREE),
        RADIUS.scales,
        RADIUS.scales + length,
        degrees % 10 === 0 ? 'dial' : 'dial-tick',
      ),
    );
  }
  names.forEach((name, index) => {
    const start = zodiacDirection(index * 30 * DEGREE);
    elements.push(
      radial(start, RADIUS.scales, RADIUS.altitude, 'dial'),
      ...[10, 20].map((degrees) =>
        numberOn(degrees, RADIUS.degreeNumber, start + degrees * DEGREE, 2.2),
      ),
      ...sign(index, name),
    );
  });
  return elements;
}

/** Direction halfway from one direction anticlockwise to another. */
const halfway = (from: number, to: number): number =>
  from + ((to - from + 4 * Math.PI) % (2 * Math.PI)) / 2;

/** Each date is drawn at the longitude of the Sun on that date. */
function calendarScale(months: readonly string[]): Primitive[] {
  const days = CALENDAR.map((date) => ({ ...date, direction: zodiacDirection(date.longitude) }));
  const elements: Primitive[] = [circle(RADIUS.scales), circle(RADIUS.inner)];

  for (const { day, direction } of days) {
    const length = day % 10 === 0 ? 3 : day % 5 === 0 ? 1.8 : 1;
    elements.push(
      radial(
        direction,
        RADIUS.scales,
        RADIUS.scales - length,
        day % 10 === 0 ? 'dial' : 'dial-tick',
      ),
    );
    if (day === 10 || day === 20) {
      elements.push(numberOn(day, RADIUS.dayNumber, direction, 2.2));
    }
  }

  // A month starts halfway between the last tick of the previous one and its own first tick.
  const starts = days.flatMap(({ day, direction }, i) =>
    day === 1 ? [halfway(days[(i + days.length - 1) % days.length].direction, direction)] : [],
  );
  starts.forEach((start, month) => {
    const end = starts[(month + 1) % starts.length];
    elements.push(
      radial(start, RADIUS.scales, RADIUS.inner, 'dial'),
      nameOn(months[month], RADIUS.monthName, halfway(start, end), 3.2),
    );
  });
  return elements;
}

/** Three sides of a square in the lower half, with twelve parts from each axis to a corner. */
function shadowSquare(): Primitive[] {
  const line = (x1: number, y1: number, x2: number, y2: number, style: StyleName): Primitive => ({
    kind: 'line',
    from: { x: x1, y: y1 },
    to: { x: x2, y: y2 },
    style,
  });
  const elements: Primitive[] = [];
  for (const half of [SQUARE, BAND]) {
    elements.push(
      line(-half, 0, -half, -half, 'dial'),
      line(-half, -half, half, -half, 'dial'),
      line(half, -half, half, 0, 'dial'),
    );
  }
  // Where the parts of the bottom side start.
  elements.push(line(0, -SQUARE, 0, -BAND, 'dial'));

  for (const side of [-1, 1]) {
    // Where the parts of the vertical side start, and the corner, which is part 12 of both.
    elements.push(
      line(side * SQUARE, 0, side * BAND, 0, 'dial'),
      line(side * SQUARE, -SQUARE, side * BAND, -BAND, 'dial'),
      textAt(String(PARTS), { x: side * (BAND - 2), y: 2 - BAND }, SQUARE_NUMBER_SIZE),
    );
    for (let part = 1; part < PARTS; part++) {
      const along = (part * SQUARE) / PARTS;
      const numbered = part % 3 === 0;
      const to = SQUARE - (numbered ? SQUARE - BAND : 2);
      const style = numbered ? 'dial' : 'dial-tick';
      elements.push(
        line(side * along, -SQUARE, side * along, -to, style),
        line(side * SQUARE, -along, side * to, -along, style),
      );
      if (numbered) {
        // In the band beside the tick, clear of the short ticks.
        elements.push(
          textAt(String(part), { x: side * (along + 1.5), y: -(BAND + 1.6) }, SQUARE_NUMBER_SIZE),
          textAt(String(part), { x: side * (BAND + 1.6), y: -(along + 1.7) }, SQUARE_NUMBER_SIZE),
        );
      }
    }
  }
  return elements;
}

/** In the upper half, inside the calendar ring and clear of the hub of the alidade. */
function warning(value: string): Primitive[] {
  const { size, width, lineHeight, centre } = WARNING;
  const lines = wrapText(value, size, width);
  return lines.map((content, i) =>
    textAt(content, { x: 0, y: centre + ((lines.length - 1) / 2 - i) * lineHeight }, size),
  );
}

export function buildBack({ labels }: { labels: BackLabels }): GroupPrimitive {
  return group('back', [
    motherOutline(),
    group('altitude-scale', altitudeScale()),
    group('zodiac-scale', zodiacScale(labels.signs)),
    group('calendar-scale', calendarScale(labels.months)),
    group('shadow-square', shadowSquare()),
    group('sun-warning', warning(labels.sunWarning)),
    group('centre-mark', centreMark()),
  ]);
}
