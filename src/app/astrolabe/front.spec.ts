import { pointOnCircle } from './clip';
import {
  CAPRICORN_RADIUS,
  EQUATOR_RADIUS,
  MOTHER_RADIUS,
  OBLIQUITY,
  toDegrees,
  toRadians,
} from './constants';
import { buildFront } from './front';
import { CHARACTER_WIDTH } from './label-placement';
import { motherOutline } from './outline';
import { flatten, STROKES, type Primitive, type StyleName } from './primitives';
import { altitudeAt, altitudeCircle, declinationCircle, zenith, type Point } from './projection';
import { crosses, distance, horizontalToHourAngle, ink } from './testing';

const labels = {
  place: 'Vila Real de Santo António',
  latitude: '37,19° N',
  north: 'N',
  south: 'S',
  east: 'E',
  west: 'O',
};

const LATITUDES = [32.65, 37.02, 38.72, 40, 41.15, 42.1, 43];

/** Sample points of a line, arc or circle. */
function samples(element: Primitive): Point[] {
  const steps = Array.from({ length: 101 }, (_, i) => i / 100);
  switch (element.kind) {
    case 'line':
      return steps.map((t) => ({
        x: element.from.x + (element.to.x - element.from.x) * t,
        y: element.from.y + (element.to.y - element.from.y) * t,
      }));
    case 'circle':
      return steps.map((t) => pointOnCircle(element, t * 2 * Math.PI));
    case 'arc':
      return steps.map((t) => pointOnCircle(element, element.start + t * element.sweep));
    default:
      return [];
  }
}

describe.each(LATITUDES)('front at %d°', (degrees) => {
  const latitude = toRadians(degrees);
  const elements = flatten(buildFront({ latitude, labels }));
  const styled = (...styles: StyleName[]) => elements.filter((e) => styles.includes(e.style));
  const farthest = (points: Point[], from: Point = { x: 0, y: 0 }) =>
    Math.max(...points.map((p) => Math.hypot(p.x - from.x, p.y - from.y)));

  it('keeps the plate inside the Tropic of Capricorn', () => {
    const plate = styled(
      'tropic',
      'horizon',
      'altitude',
      'altitude-major',
      'azimuth',
      'twilight',
      'axis',
    );

    expect(plate.length).toBeGreaterThan(40);
    expect(farthest(plate.flatMap(samples))).toBeLessThanOrEqual(CAPRICORN_RADIUS + 1e-6);
  });

  it('draws the tropic of Capricorn as a tropic, so that only the mother has cut lines', () => {
    const onCapricorn = (e: Primitive) =>
      (e.kind === 'circle' || e.kind === 'arc') && e.radius === CAPRICORN_RADIUS;

    expect(styled('tropic').some(onCapricorn)).toBe(true);
    expect(styled('edge')).toEqual(flatten(motherOutline()).filter((e) => e.style === 'edge'));
  });

  it('draws azimuths above the horizon only', () => {
    const horizon = altitudeCircle(0, latitude);
    const azimuths = styled('azimuth');

    expect(azimuths.length).toBeGreaterThanOrEqual(11);
    expect(farthest(azimuths.flatMap(samples), horizon.centre)).toBeLessThanOrEqual(
      horizon.radius + 1e-6,
    );
  });

  it('keeps everything but the throne inside the outer edge of the mother', () => {
    const outline = buildFront({ latitude, labels }).children.find(
      (c) => c.kind === 'group' && c.name === 'outline',
    )!;
    const throne = new Set(flatten(outline).map((e) => JSON.stringify(e)));
    const disc = elements.filter((e) => !throne.has(JSON.stringify(e)));

    expect(farthest(disc.flatMap(samples))).toBeLessThanOrEqual(MOTHER_RADIUS);
  });

  it('keeps lines off every label', () => {
    const lines = styled('tropic', 'horizon', 'altitude', 'altitude-major', 'azimuth', 'axis');
    const points = lines.flatMap(samples);
    for (const element of elements) {
      // Hour numerals sit in their own ring.
      if (element.kind !== 'text' || Math.hypot(element.position.x, element.position.y) > 85) {
        continue;
      }
      const nearest = Math.min(
        ...points.map((p) => Math.hypot(p.x - element.position.x, p.y - element.position.y)),
      );
      expect(nearest, element.text).toBeGreaterThanOrEqual(element.size * 0.7);
      // The middle is not enough: nothing may run into any of the glyphs, to the ends.
      const boxes = ink(element);
      const through = lines.filter((line) => boxes.some((box) => crosses(box, line)));
      expect(through, element.text).toEqual([]);
    }
  });

  it('draws the twilight line dashed and below the horizon', () => {
    const twilight = styled('twilight');
    const horizon = altitudeCircle(0, latitude);

    expect(twilight.length).toBeGreaterThan(0);
    expect(STROKES.twilight.dash).toBeDefined();
    for (const p of twilight.flatMap(samples)) {
      expect(Math.hypot(p.x, p.y - horizon.centre.y)).toBeGreaterThan(horizon.radius);
    }
  });

  const numbers = elements.flatMap((e) =>
    e.kind === 'text' && /^\d+$/.test(e.text) && Math.hypot(e.position.x, e.position.y) < 85
      ? [{ value: Number(e.text), ...e }]
      : [],
  );

  it('repeats the altitude numbers south of the zenith, clear of other labels', () => {
    const south = numbers.filter((n) => n.position.y > zenith(latitude).y);

    expect(south.map((n) => n.value)).toEqual(expect.arrayContaining([40, 50, 60, 70, 80]));
    for (const n of south) {
      expect(n.position.x).toBeCloseTo(3.2, 9);
      expect(toDegrees(altitudeAt(n.position, latitude))).toBeCloseTo(n.value, 6);
      expect(Math.hypot(n.position.x, n.position.y)).toBeLessThan(CAPRICORN_RADIUS - 1.5);
      expect(distance(n.position, zenith(latitude))).toBeGreaterThan(2);
      for (const other of elements) {
        if (other.kind === 'text' && other.position !== n.position) {
          expect(distance(n.position, other.position), other.text).toBeGreaterThan(3);
        }
      }
    }
  });

  it('numbers the azimuths along the horizon, from north through east', () => {
    // Azimuth numbers are below the horizon; altitude numbers are all above it.
    const azimuths = numbers.filter((n) => altitudeAt(n.position, latitude) < 0);
    const values = azimuths.map((n) => n.value);

    expect(values).toEqual(expect.arrayContaining([30, 60, 300, 330]));
    for (const cardinal of [0, 90, 180, 270]) {
      expect(values).not.toContain(cardinal);
    }
    for (const n of azimuths) {
      expect(n.value % 30).toBe(0);
      // Compass azimuth to azimuth from south, positive towards the west.
      const { declination, hourAngle } = horizontalToHourAngle(
        0,
        toRadians(n.value - 180),
        latitude,
      );
      const radius = EQUATOR_RADIUS * Math.tan((Math.PI / 2 - declination) / 2);
      const expected = { x: radius * Math.sin(hourAngle), y: radius * Math.cos(hourAngle) };
      expect(distance(n.position, expected), n.text).toBeCloseTo(2.2, 6);
      // East of the meridian is on the left.
      expect(Math.sign(n.position.x)).toBe(n.value < 180 ? -1 : 1);
    }
  });

  it('writes the optional names beside their curves, below the horizon', () => {
    const names = {
      twilight: 'crepúsculo',
      equator: 'equador',
      tropicOfCancer: 'trópico de Câncer',
      tropicOfCapricorn: 'trópico de Capricórnio',
    };
    const named = flatten(buildFront({ latitude, labels: { ...labels, ...names } }));
    const curves = {
      [names.twilight]: altitudeCircle(toRadians(-18), latitude),
      [names.equator]: declinationCircle(0),
      [names.tropicOfCancer]: declinationCircle(OBLIQUITY),
      [names.tropicOfCapricorn]: declinationCircle(-OBLIQUITY),
    };
    const written = named.flatMap((e) => (e.kind === 'arc-text' && e.text in curves ? [e] : []));

    // Every name fits at the latitudes of Portugal, which end below 42.2°.
    if (degrees < 42.2) {
      expect(written.map((e) => e.text).sort()).toEqual(Object.values(names).sort());
    }
    for (const name of written) {
      const curve = curves[name.text];
      expect(name.centre).toEqual(curve.centre);
      expect(Math.abs(name.radius - curve.radius), name.text).toBeCloseTo(1.6, 6);
      const span = (name.text.length * name.size * CHARACTER_WIDTH) / name.radius;
      for (let i = 0; i <= 20; i++) {
        const point = pointOnCircle(name, name.angle + span * (i / 20 - 0.5));
        expect(altitudeAt(point, latitude), name.text).toBeLessThan(0);
        expect(Math.hypot(point.x, point.y)).toBeLessThan(CAPRICORN_RADIUS);
      }
    }
    // Names never cut a line.
    expect(named.filter((e) => e.kind !== 'arc-text')).toEqual(
      elements.filter((e) => e.kind !== 'arc-text'),
    );
  });

  it('writes only the given labels and numbers', () => {
    const words = elements.flatMap((e) =>
      e.kind === 'text' || e.kind === 'arc-text' ? [e.text] : [],
    );

    expect(words.filter((w) => !/^\d+$/.test(w)).sort()).toEqual(Object.values(labels).sort());
    for (const altitude of [10, 20, 30, 40, 50, 60, 70, 80]) {
      expect(words).toContain(String(altitude));
    }
  });
});
