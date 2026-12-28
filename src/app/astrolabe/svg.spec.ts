import { outside } from './clip';
import { toRadians } from './constants';
import { buildFront } from './front';
import type { Primitive } from './primitives';
import { clippedCircle } from './shapes';
import { renderSvg } from './svg';

function parse(elements: Primitive[]): Element {
  const svg = renderSvg(elements, { size: 192, colours: { 'rete-star': '#3D2BE0' } });
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.querySelector('parsererror')).toBeNull();
  return document.documentElement;
}

describe('SVG renderer', () => {
  it('has the real physical size in millimetres, centred on the origin', () => {
    const root = parse([]);

    expect(root.getAttribute('width')).toBe('192mm');
    expect(root.getAttribute('height')).toBe('192mm');
    expect(root.getAttribute('viewBox')).toBe('-96 -96 192 192');
  });

  it('turns +y up into SVG coordinates and takes the stroke from the style', () => {
    const line = parse([
      { kind: 'line', from: { x: 1, y: 2 }, to: { x: 3, y: -4 }, style: 'twilight' },
    ]).querySelector('path')!;

    expect(line.getAttribute('d')).toBe('M 1 -2 L 3 4');
    expect(line.getAttribute('stroke-width')).toBe('0.2');
    expect(line.getAttribute('stroke-dasharray')).toBe('1.4 0.9');
  });

  it('draws an anticlockwise arc anticlockwise on screen', () => {
    const arc = parse([
      {
        kind: 'arc',
        centre: { x: 0, y: 0 },
        radius: 10,
        start: 0,
        sweep: Math.PI / 2,
        style: 'edge',
      },
    ]).querySelector('path')!;

    expect(arc.getAttribute('d')).toBe('M 10 0 A 10 10 0 0 0 0 -10');
  });

  it('fills solid shapes in the colour of their style', () => {
    const dot = parse([
      { kind: 'circle', centre: { x: 0, y: 5 }, radius: 1, style: 'rete-star', filled: true },
    ]).querySelector('circle')!;

    expect(dot.getAttribute('cy')).toBe('-5');
    expect(dot.getAttribute('fill')).toBe('#3D2BE0');
  });

  it('escapes text, and follows circles with a text path', () => {
    const root = parse([
      {
        kind: 'arc-text',
        centre: { x: 0, y: 0 },
        radius: 50,
        angle: -Math.PI / 2,
        orientation: 'inward',
        text: '<A & "B">',
        size: 4,
        style: 'label',
      },
    ]);
    const textPath = root.querySelector('textPath')!;

    expect(textPath.textContent).toBe('<A & "B">');
    // Read left to right along the bottom: from the left, anticlockwise on screen.
    expect(root.querySelector('path')!.getAttribute('d')).toBe('M -50 0 A 50 50 0 0 0 50 0');
  });

  it('centres a text by its baseline, 0.343 of its size below the anchor', () => {
    const text = parse([
      {
        kind: 'text',
        text: '12',
        position: { x: 3, y: 5 },
        size: 4,
        anchor: 'middle',
        rotation: Math.PI / 2,
        style: 'label',
      },
    ]).querySelector('text')!;

    // Lower on the page before the turn, which is around the anchor.
    expect(text.getAttribute('y')).toBe('-3.628');
    expect(text.getAttribute('transform')).toBe('rotate(-90 3 -5)');
    expect(text.hasAttribute('dominant-baseline')).toBe(false);
  });

  it('keeps a curved text on the middle of its letters and drops its baseline', () => {
    const root = parse([
      {
        kind: 'arc-text',
        centre: { x: 0, y: 0 },
        radius: 50,
        angle: Math.PI / 2,
        orientation: 'outward',
        text: 'Porto',
        size: 2,
        style: 'label',
      },
    ]);

    expect(root.querySelector('path')!.getAttribute('d')).toBe('M -50 0 A 50 50 0 0 1 50 0');
    expect(root.querySelector('text')!.getAttribute('dy')).toBe('0.686');
    expect(root.querySelector('text')!.hasAttribute('dominant-baseline')).toBe(false);
  });

  it('turns a group clockwise on screen for a negative rotation', () => {
    const group = parse([
      { kind: 'group', name: 'rete', rotation: -Math.PI / 2, children: [] },
    ]).querySelector('g')!;

    expect(group.getAttribute('transform')).toBe('rotate(90)');
  });
});

/** Centre of an SVG arc, from its end points and flags (SVG 1.1, appendix F.6.5). */
function arcCentre(d: string) {
  const [x1, y1, r, , , large, sweep, x2, y2] = d.match(/-?[\d.]+/g)!.map(Number);
  const [hx, hy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const half = hx * hx + hy * hy;
  const off = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, r * r - half) / half);
  return { x: off * hy + (x1 + x2) / 2, y: -off * hx + (y1 + y2) / 2, large, sweep };
}

describe('SVG arcs', () => {
  const centre = { x: 3, y: -7 };
  const sweeps = [0.001, 0.4, 2, 3.1, 3.2, 4.5, 6, 6.28];

  it.each([0, 1.3, 3, 4.6, 6])(
    'bulge to the right side from angle %d, whether shorter or longer than half a turn',
    (start) => {
      for (const sweep of sweeps) {
        const d = parse([{ kind: 'arc', centre, radius: 40, start, sweep, style: 'edge' }])
          .querySelector('path')!
          .getAttribute('d')!;
        const drawn = arcCentre(d);

        expect(drawn.large, `sweep ${sweep}`).toBe(Number(sweep > Math.PI));
        expect(drawn.sweep).toBe(0);
        // Very short and nearly whole arcs lose accuracy to the rounding of their ends.
        if (sweep > 0.1 && sweep < 6.1) {
          expect(Math.hypot(drawn.x - 3, drawn.y - 7), `sweep ${sweep}`).toBeLessThan(0.05);
        }
      }
    },
  );
});

describe('SVG text paths', () => {
  it('keep the centre of the circle, whatever the rounding of their ends', () => {
    let farthest = 0;
    for (let step = 0; step < 360; step++) {
      const d = parse([
        {
          kind: 'arc-text',
          centre: { x: 0, y: 0 },
          radius: 74,
          angle: toRadians(step + 0.137),
          orientation: 'outward',
          text: 'Porto',
          size: 4,
          style: 'label',
        },
      ])
        .querySelector('path')!
        .getAttribute('d')!;
      const drawn = arcCentre(d);
      farthest = Math.max(farthest, Math.hypot(drawn.x, drawn.y));
    }

    expect(farthest).toBeLessThan(0.002);
  });
});

describe('SVG of a whole front', () => {
  const place = `Vila <Nova> de "São João" & d'Além ]]> &amp;`;
  const front = buildFront({
    latitude: toRadians(32.65),
    labels: {
      place,
      latitude: '32,65° N',
      north: 'N',
      south: 'S',
      east: 'E',
      west: 'O',
      equator: 'Equador',
    },
  });
  // Parsed in each test, so that a broken file is reported by test and not as a suite error.
  const root = () => parse([front]);

  it('is valid XML that keeps a name with markup characters and accents', () => {
    const written = [...root().querySelectorAll('textPath')].map((t) => t.textContent);

    expect(written).toContain(place);
    expect(written).toContain('Equador');
  });

  it('writes plain numbers, with no exponent and at most three decimals', () => {
    const values = [...root().querySelectorAll('*')].flatMap((element) =>
      ['d', 'cx', 'cy', 'r', 'x', 'y', 'transform'].flatMap(
        (name) => element.getAttribute(name)?.match(/[^MLACZ()\s,a-z]+/g) ?? [],
      ),
    );

    expect(values.length).toBeGreaterThan(1000);
    expect(values.filter((v) => !/^-?\d+(\.\d{1,3})?$/.test(v))).toEqual([]);
  });

  it('gives every element its own id', () => {
    const ids = [...root().querySelectorAll('[id]')].map((e) => e.id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('a circle that only touches what clips it', () => {
  const shown = (angle: number) => {
    const touching = { centre: { x: 9 * Math.cos(angle), y: 9 * Math.sin(angle) }, radius: 4 };
    const [element] = clippedCircle({ centre: { x: 0, y: 0 }, radius: 5 }, 'edge', [
      outside(touching),
    ]);
    return parse([element]).querySelector('circle, path')!;
  };

  it('is drawn whole', () => {
    expect(shown(0).tagName).toBe('circle');
  });

  // At this angle the sweep used to be 2π less one rounding step, which SVG draws as nothing.
  it('is drawn whole whatever the direction of the point of contact', () => {
    const element = shown(1025 * 0.0031);
    const [x1, y1, , , , , , x2, y2] =
      (element.getAttribute('d') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [];

    expect(element.tagName === 'circle' || Math.hypot(x2 - x1, y2 - y1) > 0.001).toBe(true);
  });

  it('links the address inside a text, and writes a title in semibold', () => {
    const text = parse([
      {
        kind: 'text',
        text: 'Por <A> · https://example.org/?a=1&b=2',
        link: 'https://example.org/?a=1&b=2',
        position: { x: 0, y: 0 },
        size: 3,
        anchor: 'middle',
        rotation: 0,
        style: 'title',
      },
    ]).querySelector('text')!;

    expect(text.textContent).toBe('Por <A> · https://example.org/?a=1&b=2');
    expect(text.querySelector('a')!.textContent).toBe('https://example.org/?a=1&b=2');
    expect(text.querySelector('a')!.getAttribute('href')).toBe('https://example.org/?a=1&b=2');
    expect(text.getAttribute('font-weight')).toBe('600');
  });
});

describe('a linked word', () => {
  it('is linked whole when the address is not written in it', () => {
    const svg = renderSvg(
      [
        {
          kind: 'text',
          text: 'CC & CC0',
          position: { x: 0, y: 0 },
          size: 3,
          anchor: 'start',
          rotation: 0,
          style: 'label',
          link: 'https://example.org',
        },
      ],
      { size: 100 },
    );

    expect(svg).toContain('><a href="https://example.org">CC &#38; CC0</a></text>');
  });
});

describe('renderSvg with a least stroke', () => {
  it('makes no line thinner than asked, and leaves the wider ones', () => {
    const svg = renderSvg(
      [
        { kind: 'line', from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, style: 'altitude' },
        { kind: 'line', from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, style: 'horizon' },
      ],
      { size: 10, minStroke: 0.5 },
    );

    expect([...svg.matchAll(/stroke-width="([^"]+)"/g)].map((m) => m[1])).toEqual(['0.5', '0.6']);
  });
});
