import data from './data/stars.json';
import type { StarCatalogue } from './data/types';
import { loadRetes } from './load-retes';
import { flatten, type Primitive } from './primitives';
import type { Point } from './projection';
import { buildRetes, serializeRetes, type Retes } from './retes';
import { distance } from './testing';

const catalogue = data as unknown as StarCatalogue;
const fresh = buildRetes(catalogue);

/** Points that fix where a primitive is drawn. */
function places(element: Primitive): Point[] {
  const onCircle = ({ x, y }: Point, radius: number, angle: number): Point => ({
    x: x + radius * Math.cos(angle),
    y: y + radius * Math.sin(angle),
  });
  switch (element.kind) {
    case 'line':
      return [element.from, element.to];
    case 'circle':
      return Array.from({ length: 8 }, (_, i) =>
        onCircle(element.centre, element.radius, (i * Math.PI) / 4),
      );
    case 'arc':
      return [0, 0.5, 1].map((t) =>
        onCircle(element.centre, element.radius, element.start + t * element.sweep),
      );
    case 'arc-text':
      return [onCircle(element.centre, element.radius, element.angle)];
    case 'text':
      // The anchor, and a point as far along the baseline as a long name reaches.
      return [element.position, onCircle(element.position, 15, element.rotation)];
    case 'path':
      return element.commands.flatMap((c) =>
        c.type === 'close' ? [] : c.type === 'curve' ? [c.control1, c.control2, c.to] : [c.to],
      );
    case 'group':
      return element.children.flatMap(places);
  }
}

describe('precalculated retes', () => {
  it('are up to date', async () => {
    const stored = await loadRetes();

    // Compared as text, so that a failure does not print the whole drawing.
    expect(
      JSON.stringify(stored) === serializeRetes(fresh),
      'data/retes.json is out of date: run "npm run generate:retes"',
    ).toBe(true);
  });

  it('are rounded without moving anything by more than 0.0001 mm', () => {
    const exact: Retes = fresh;
    const rounded = JSON.parse(serializeRetes(fresh)) as Retes;

    for (const rete of ['film', 'paper'] as const) {
      const before = places(exact[rete]);
      const after = places(rounded[rete]);
      expect(after).toHaveLength(before.length);
      expect(Math.max(...before.map((p, i) => distance(p, after[i])))).toBeLessThanOrEqual(0.0001);
      expect(flatten(rounded[rete]).map((e) => [e.kind, e.style])).toEqual(
        flatten(exact[rete]).map((e) => [e.kind, e.style]),
      );
    }
  });
});
