import { pointOnCircle } from './clip';
import { CAPRICORN_RADIUS, MOTHER_RADIUS, toRadians } from './constants';
import { buildFront } from './front';
import { flatten, STROKES, type Primitive, type StyleName } from './primitives';
import { altitudeCircle, type Point } from './projection';

const labels = {
  place: 'Vila Real de Santo António',
  latitude: '37.19° N',
  north: 'N',
  south: 'S',
  east: 'E',
  west: 'O',
};

const LATITUDES = [32.65, 37.02, 38.72, 40, 41.15, 43];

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

  it('draws azimuths above the horizon only', () => {
    const horizon = altitudeCircle(0, latitude);
    const azimuths = styled('azimuth');

    expect(azimuths.length).toBeGreaterThanOrEqual(11);
    expect(farthest(azimuths.flatMap(samples), horizon.centre)).toBeLessThanOrEqual(
      horizon.radius + 1e-6,
    );
  });

  it('keeps everything inside the outer edge of the mother', () => {
    expect(farthest(elements.flatMap(samples))).toBeCloseTo(MOTHER_RADIUS, 6);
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
