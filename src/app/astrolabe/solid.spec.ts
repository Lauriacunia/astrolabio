import { DEGREE } from './constants';
import type { PathPrimitive, Primitive, TextPrimitive } from './primitives';
import { ORIGIN } from './projection';
import { group, line, textAt } from './shapes';
import { circleLoop, engrave, extrude, loopsOf } from './solid';
import { orthographicView } from './view';

/** A square of side 10 with its lines given in no order or direction, and a round hole. */
const square = group('square', [
  line(5, -5, 5, 5, 'edge'),
  line(-5, -5, -5, 5, 'edge'),
  { kind: 'circle', centre: ORIGIN, radius: 2, style: 'edge' },
  line(-5, 5, 5, 5, 'edge'),
  line(5, -5, -5, -5, 'edge'),
  line(-1, 0, 1, 0, 'mark'),
]);

const area = (loop: ReturnType<typeof loopsOf>[number]) =>
  loop.reduce((sum, { from, command }) => sum + from.x * command.to.y - command.to.x * from.y, 0) /
  2;

const walls = (elements: Primitive[]) =>
  elements.filter(
    (e): e is PathPrimitive => e.kind === 'path' && e.style.startsWith('model-wall') && !!e.filled,
  );

describe('the outline of a solid', () => {
  it('joins the cut lines into loops, the outline anticlockwise and the hole clockwise', () => {
    const [outline, hole, ...more] = loopsOf(square);

    expect(more).toEqual([]);
    expect(outline).toHaveLength(4);
    expect(area(outline)).toBeCloseTo(100, 6);
    expect(area(hole)).toBeLessThan(0);
  });

  it('rejects cut lines that do not close', () => {
    expect(() => loopsOf(group('open', [line(0, 0, 1, 0, 'edge')]))).toThrow('do not close');
  });
});

describe('a solid', () => {
  it('has only the walls turned towards the reader: left and top', () => {
    const view = orthographicView(30 * DEGREE, 15 * DEGREE);

    const drawn = walls(
      extrude([loopsOf(square)[0]], { back: -2, front: 2, face: 'model-limb' }, view),
    );

    // Two of the four sides, in two shades.
    expect(drawn).toHaveLength(2);
    expect(new Set(drawn.map((w) => w.style)).size).toBe(2);
    const xs = drawn.flatMap((w) => w.commands.flatMap((c) => ('to' in c ? [c.to.x] : [])));
    // Nothing of the right side, which is at x = 5 in space.
    expect(Math.min(...xs)).toBeCloseTo(view.project({ x: -5, y: -5, z: -2 }).x, 6);
    expect(Math.max(...xs)).toBeCloseTo(view.project({ x: 5, y: 5, z: 2 }).x, 6);
  });

  it('has no walls when seen straight on, and paints its face over everything else', () => {
    const drawn = extrude(
      [circleLoop(ORIGIN, 5)],
      { back: -2, front: 2, face: 'model-limb' },
      orthographicView(0, 0),
    );

    expect(walls(drawn)).toEqual([]);
    expect(drawn.at(-2)).toMatchObject({ style: 'model-limb', filled: true });
    expect(drawn.at(-1)).toMatchObject({ style: 'model-edge', filled: false });
  });
});

describe('an engraved plane', () => {
  const view = orthographicView(30 * DEGREE, 15 * DEGREE);

  it('moves strokes to their place in space, and leaves the cut lines to the solid', () => {
    const drawn = engrave(square, 3, view) as PathPrimitive[];

    expect(drawn).toHaveLength(1);
    expect(drawn[0].commands).toEqual([
      { type: 'move', to: view.project({ x: -1, y: 0, z: 3 }) },
      { type: 'line', to: view.project({ x: 1, y: 0, z: 3 }) },
    ]);
  });

  it('lays texts in the plane, and writes a text along a circle letter by letter', () => {
    const drawn = engrave(
      group('texts', [
        textAt('A', { x: 2, y: 1 }, 3, 0.5),
        {
          kind: 'arc-text',
          centre: ORIGIN,
          radius: 40,
          angle: -Math.PI / 2,
          orientation: 'inward',
          text: 'Vila Real',
          size: 4,
          style: 'label',
        },
      ]),
      3,
      view,
    ) as TextPrimitive[];

    expect(drawn.map((t) => t.text).join('')).toBe('AVilaReal');
    expect(drawn.map((t) => t.matrix)).toEqual(drawn.map(() => view.plane));
    expect(drawn[0]).toMatchObject({ rotation: 0.5, size: 3 });
    expect(drawn[0].position).toEqual(view.project({ x: 2, y: 1, z: 3 }));
  });
});
