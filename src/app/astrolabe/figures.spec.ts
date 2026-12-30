import { MONTH_NAMES, SIGN_NAMES } from './data/names';
import { pointOnCircle } from './clip';
import { buildBack } from './back';
import { CAPRICORN_RADIUS, EQUATOR_RADIUS, toRadians } from './constants';
import { FIGURE_LABELS } from './data/instructions-text';
import data from './data/municipalities.json';
import type { Municipality } from './data/types';
import { buildFront } from './front';
import { LABEL_SIZE, type Figure } from './figure-kit';
import { layersFigure, pinFigure, vaneFigure } from './figures-assembly';
import { longestDayFigure, starFigure } from './figures-checks';
import { filmFigure, paperFigure, rulerFigure } from './figures-cutting';
import { textWidth } from './font-metrics';
import { boxCrossesSegment, boxesOverlap, type Box } from './label-placement';
import { loadRetes } from './load-retes';
import type { Page } from './page';
import { frontLabels } from './pages';
import {
  flatten,
  weightOf,
  type CirclePrimitive,
  type LinePrimitive,
  type PathPrimitive,
  type Primitive,
  type TextPrimitive,
} from './primitives';
import { eclipticCircle, type Point } from './projection';
import { distance } from './testing';
import { buildInstructions, buildTimeTable } from './text-pages';
import { longestDay } from './time-table';

const municipalities = data as Municipality[];
const porto = municipalities.find((m) => m.slug === 'porto')!;
const retes = await loadRetes();

const daysOf = (latitude: number) => ({ latitude, ...longestDay(latitude) });

const front = buildFront({
  latitude: toRadians(porto.latitude),
  labels: frontLabels({ name: porto.name, latitude: porto.latitude }),
});
const pageValues = {
  front,
  back: buildBack({ labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: '' } }),
};

const figures: Figure[] = [
  rulerFigure(FIGURE_LABELS),
  layersFigure(front, FIGURE_LABELS),
  filmFigure(FIGURE_LABELS),
  paperFigure(retes.paper, FIGURE_LABELS),
  vaneFigure(FIGURE_LABELS),
  pinFigure(FIGURE_LABELS),
  longestDayFigure(daysOf(porto.latitude), FIGURE_LABELS),
  starFigure(FIGURE_LABELS),
];
const figureOf = (number: number): Figure => figures[number - 1];

const textsOf = (elements: readonly Primitive[]): TextPrimitive[] =>
  elements.flatMap(flatten).flatMap((e) => (e.kind === 'text' ? [e] : []));

const textNamed = (figure: Figure, value: string): TextPrimitive => {
  const found = textsOf(figure.elements).find((t) => t.text.replace(/\u00a0/g, ' ') === value);
  if (!found) throw new Error(`Figure ${figure.number} has no «${value}»`);
  return found;
};

/** The room the letters take, by the widths of the font. */
function inkBox({ text, size, style, position, anchor }: TextPrimitive): Box {
  const halfWidth = textWidth(text, size, weightOf(style) === 600) / 2;
  const shift = { start: halfWidth, middle: 0, end: -halfWidth }[anchor];
  return {
    centre: { x: position.x + shift, y: position.y },
    halfWidth,
    halfHeight: size * 0.35,
    rotation: 0,
  };
}

/** A drawn element as chains of points close together. */
function strokes(element: Primitive): Point[][] {
  const steps = Array.from({ length: 65 }, (_, i) => i / 64);
  const mix = (a: Point, b: Point, t: number): Point => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  switch (element.kind) {
    case 'line':
      return [[element.from, element.to]];
    case 'circle':
      return [steps.map((t) => pointOnCircle(element, 2 * Math.PI * t))];
    case 'arc':
      return [steps.map((t) => pointOnCircle(element, element.start + element.sweep * t))];
    case 'path': {
      const chains: Point[][] = [];
      for (const command of element.commands) {
        const chain = chains.at(-1);
        if (command.type === 'move') {
          chains.push([command.to]);
        } else if (command.type === 'close') {
          chain!.push(chain![0]);
        } else if (command.type === 'line') {
          chain!.push(command.to);
        } else {
          const from = chain!.at(-1)!;
          chain!.push(
            ...steps.map((t) => {
              const [a, b, c] = [
                mix(from, command.control1, t),
                mix(command.control1, command.control2, t),
                mix(command.control2, command.to, t),
              ];
              return mix(mix(a, b, t), mix(b, c, t), t);
            }),
          );
        }
      }
      return chains;
    }
    default:
      return [];
  }
}

/** What leaves the box, and what runs into a label. */
function problems({ number, width, height, elements }: Figure): string[] {
  const found: string[] = [];
  const all = elements.flatMap(flatten);
  const inBox = ({ x, y }: Point) =>
    x >= -0.01 && x <= width + 0.01 && y >= -0.01 && y <= height + 0.01;
  const drawn = all.flatMap(strokes);
  if (!drawn.every((chain) => chain.every(inBox))) found.push('a line leaves the box');

  const labels = textsOf(elements).map((text) => ({ text, box: inkBox(text) }));
  labels.forEach(({ text, box }, i) => {
    if (text.size < LABEL_SIZE) found.push(`«${text.text}» is too small`);
    const { centre, halfWidth, halfHeight } = box;
    if (
      !inBox({ x: centre.x - halfWidth, y: centre.y - halfHeight }) ||
      !inBox({ x: centre.x + halfWidth, y: centre.y + halfHeight })
    ) {
      found.push(`«${text.text}» leaves the box`);
    }
    for (const other of labels.slice(i + 1)) {
      if (boxesOverlap(box, other.box)) found.push(`«${text.text}» is on «${other.text.text}»`);
    }
    const crossed = drawn.some((chain) =>
      chain.slice(1).some((to, j) => boxCrossesSegment(box, [chain[j], to])),
    );
    if (crossed) found.push(`a line crosses «${text.text}»`);
  });
  return found.map((problem) => `figure ${number}: ${problem}`);
}

const circlesOf = (figure: Figure, radius: number): CirclePrimitive[] =>
  figure.elements
    .flatMap(flatten)
    .flatMap((e) => (e.kind === 'circle' && Math.abs(e.radius - radius) < 1e-9 ? [e] : []));

describe('the figures of the instructions', () => {
  it('stay inside their boxes, with every label clear', () => {
    expect(figures.flatMap(problems)).toEqual([]);
  });

  it('keep the longest day test legible for every municipality', () => {
    const found = municipalities.flatMap(({ name, latitude }) =>
      problems(longestDayFigure(daysOf(latitude), FIGURE_LABELS)).map(
        (problem) => `${name}: ${problem}`,
      ),
    );

    expect(found).toEqual([]);
  }, 120_000);

  it('are all on their pages, numbered in order and referred to before they appear', () => {
    const assembly = buildInstructions({
      place: porto.name,
      openings: 11,
      paperRete: retes.paper,
      ...pageValues,
      ...daysOf(porto.latitude),
    });
    const table = buildTimeTable({ ...porto, place: porto.name });
    const onPage9 = textsOf(table.page.elements).map((t) => t.text.replace(/\u00a0/g, ' '));
    const numbers = (page: Page) =>
      page.elements.flatMap((e) =>
        e.kind === 'group' && e.name.startsWith('figure-') ? [Number(e.name.slice(7))] : [],
      );

    expect([...assembly.map((a) => numbers(a.page)), numbers(table.page)].flat()).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);

    const written = assembly
      .flatMap((a) => textsOf(a.page.elements))
      .map((t) => t.text.replace(/\u00a0/g, ' '))
      .join(' ');
    for (let n = 1; n <= 7; n++) {
      const reference = written.indexOf(`(Fig. ${n})`);
      const caption = written.search(new RegExp(`(?<!\\()Fig\\. ${n}`));
      expect(reference, `reference ${n}`).toBeGreaterThan(-1);
      expect(caption, `caption ${n}`).toBeGreaterThan(reference);
    }
    expect(written).not.toContain('Fig. 8');
    // Figure 8 is referred to on page 9, by the first of the first steps.
    const reference = onPage9.findIndex((t) => t.includes('(Fig. 8)'));
    expect(reference).toBeGreaterThan(-1);
    expect(onPage9.indexOf('Fig. 8')).toBeGreaterThan(reference);
  });

  it('put figure 8 right after the first steps, before the missing stars', () => {
    const { page } = buildTimeTable({ ...porto, place: porto.name });
    const at = (words: string) =>
      page.elements.findIndex((e) => e.kind === 'text' && e.text.startsWith(words));
    const drawn = page.elements.findIndex((e) => e.kind === 'group' && e.name === 'figure-8');

    expect(at('No site, em «Aprende»')).toBeGreaterThan(at('Some o valor'));
    expect(drawn).toBeGreaterThan(at('No site, em «Aprende»'));
    expect(at('Faltam estrelas?')).toBeGreaterThan(drawn);
  });

  it('stack front, card and back, with the pin heads above the printed side of the front', () => {
    const figure = figureOf(2);
    const [front, board, back] = ['frente', 'cartão rígido', 'verso'].map(
      (name) => textNamed(figure, name).position.y,
    );
    const heads = circlesOf(figure, 1);
    // What is engraved, on the front only: its tropics and horizon.
    const drawing = figure.elements
      .flatMap(flatten)
      .filter((e) => e.kind === 'path' && (e.style === 'tropic' || e.style === 'horizon'));

    expect(front).toBeGreaterThan(board);
    expect(board).toBeGreaterThan(back);
    expect(heads).toHaveLength(2);
    for (const head of heads) expect(head.centre.y).toBeGreaterThan(front + 5);
    expect(drawing.length).toBeGreaterThan(0);
    for (const point of drawing.flatMap(strokes).flat()) {
      expect(point.y).toBeGreaterThan(board);
    }
  });

  it('thread the pin in the order of step 8, with the sights pointing away from the body', () => {
    const figure = figureOf(6);
    const names = textsOf(figure.elements)
      .filter((t) => t.style === 'label')
      .sort((a, b) => b.position.y - a.position.y)
      .map((t) => t.text);

    expect(names).toEqual([
      'anilha',
      'régua',
      'aranha',
      'frente',
      'corpo',
      'verso',
      'alidade',
      'anilha',
      'pernas abertas',
    ]);
    const vanes = figure.elements.filter((e): e is PathPrimitive => e.kind === 'path').slice(-2);
    for (const vane of vanes) {
      for (const point of strokes(vane).flat()) {
        expect(point.y).toBeLessThan(textNamed(figure, 'alidade').position.y);
      }
    }
  });

  it('cut the pointer of figure 4 from its tip towards its base', () => {
    const figure = figureOf(4);
    // The dot at the end of the line from «estrela = ponta».
    const tip = figure.elements
      .flatMap(flatten)
      .flatMap((e) => (e.kind === 'circle' && e.filled ? [e.centre] : []))
      .at(-1)!;
    const heads = figure.elements.filter(
      (e): e is PathPrimitive => e.kind === 'path' && e.style === 'mark',
    );

    expect(heads).toHaveLength(2);
    figure.elements.forEach((element, i) => {
      const head = figure.elements[i + 1];
      if (element.kind !== 'line' || !head || !(heads as Primitive[]).includes(head)) return;
      expect(distance(element.to, tip)).toBeGreaterThan(distance(element.from, tip));
    });
  });

  it('say in figure 4 what goes and what stays, and lead to the tip past no corner', () => {
    const figure = figureOf(4);
    const leader = figure.elements
      .filter((e): e is LinePrimitive => e.kind === 'line' && e.style === 'dial')
      .at(-1)!;
    const tip = leader.to;

    expect(textNamed(figure, 'estrela = ponta').position).toEqual({ x: 69.5, y: 46 });
    expect(textNamed(figure, 'fica').anchor).toBe('end');
    expect(textNamed(figure, 'fica').position.x).toBeLessThan(tip.x);
    expect(textNamed(figure, 'sai').position.y).toBeGreaterThan(tip.y);

    // The corners of the enlarged opening: the ends of its cuts, in the right half.
    const corners = figure.elements
      .filter((e): e is PathPrimitive => e.kind === 'path' && e.style === 'edge')
      .flatMap((e) => strokes(e).flatMap((chain) => [chain[0], chain.at(-1)!]))
      .filter((p) => p.x > 34 && distance(p, tip) > 0.1);
    expect(corners.length).toBeGreaterThan(4);
    const along = Array.from({ length: 401 }, (_, i) => ({
      x: leader.from.x + ((tip.x - leader.from.x) * i) / 400,
      y: leader.from.y + ((tip.y - leader.from.y) * i) / 400,
    }));
    for (const corner of corners) {
      expect(Math.min(...along.map((p) => distance(p, corner)))).toBeGreaterThan(1.5);
    }

    // The hatching of the card: thin lines near the tip, none closer to it than 2 mm or so.
    const hatching = figure.elements.filter(
      (e): e is LinePrimitive =>
        e.kind === 'line' && e.style === 'dial' && e !== leader && distance(e.from, tip) < 15,
    );
    expect(hatching.length).toBeGreaterThan(3);
    for (const { from, to } of hatching) {
      expect(Math.min(distance(from, tip), distance(to, tip))).toBeGreaterThan(1.99);
    }
  });

  it('say in figure 6 which side of the body is the front', () => {
    const figure = figureOf(6);
    const y = (name: string) => textNamed(figure, name).position.y;

    expect(y('frente')).toBeLessThan(y('aranha'));
    expect(y('frente')).toBeGreaterThan(y('corpo'));
    expect(y('verso')).toBeLessThan(y('corpo'));
    expect(y('verso')).toBeGreaterThan(y('alidade'));
  });

  it.each([32.65043, 41.1485, 42.11337])(
    'puts the Cancer point of figure 7 on the meridian and on the east horizon, at %s°',
    (latitude) => {
      const values = daysOf(latitude);
      const figure = longestDayFigure(values, FIGURE_LABELS);
      const [noon, dawn] = circlesOf(figure, 0.9).map((c) => c.centre);
      const scale = 15.5 / CAPRICORN_RADIUS;
      const centres = [17, 61].map((x) => ({ x, y: 18 }));
      const phi = (latitude * Math.PI) / 180;
      const noonFrom = { x: noon.x - centres[0].x, y: noon.y - centres[0].y };
      const dawnFrom = { x: dawn.x - centres[1].x, y: dawn.y - centres[1].y };

      expect(noonFrom.x).toBeCloseTo(0, 9);
      expect(noonFrom.y).toBeGreaterThan(0);
      // East is on the left, and the horizon is the circle of altitude 0.
      expect(dawnFrom.x).toBeLessThan(0);
      const horizon = { x: 0, y: (scale * EQUATOR_RADIUS * Math.cos(phi)) / Math.sin(phi) };
      expect(distance(dawnFrom, horizon)).toBeCloseTo((scale * EQUATOR_RADIUS) / Math.sin(phi), 9);
      // Clockwise from noon by the hour angle of the printed sunrise.
      const [hours, minutes] = values.sunrise.split(':').map(Number);
      const turned = (Math.atan2(dawnFrom.x, dawnFrom.y) * 180) / Math.PI;
      expect(turned).toBeCloseTo((hours + minutes / 60 - 12) * 15, 0);

      // The point is on the ecliptic as drawn: in each plate, the dot is one radius from its centre.
      const radius = scale * eclipticCircle().radius;
      const drawn = figure.elements
        .filter((e): e is PathPrimitive => e.kind === 'path' && e.style === 'edge')
        .filter(({ commands }) => commands.every((c) => c.type !== 'line'))
        .flatMap(({ commands }) => {
          // The ends of the quarters of a circle: their mean is its centre.
          const ends = commands.flatMap((c) => (c.type === 'curve' ? [c.to] : []));
          const centre = {
            x: ends.reduce((sum, p) => sum + p.x, 0) / ends.length,
            y: ends.reduce((sum, p) => sum + p.y, 0) / ends.length,
          };
          const round = ends.every((p) => Math.abs(distance(p, centre) - radius) < 1e-6);
          return ends.length && round ? [centre] : [];
        });
      expect(drawn).toHaveLength(2);
      expect(distance(noon, drawn[0])).toBeCloseTo(radius, 9);
      expect(distance(dawn, drawn[1])).toBeCloseTo(radius, 9);

      // The straight edge of the rule passes through the centre and the point.
      const collinear = figure.elements.some(
        (element) =>
          element.kind === 'line' &&
          element.style === 'edge' &&
          [element.from, element.to].every((p) => {
            const [x, y] = [p.x - centres[1].x, p.y - centres[1].y];
            return Math.abs(x * dawnFrom.y - y * dawnFrom.x) / Math.hypot(x, y) < 1e-6;
          }),
      );
      expect(collinear).toBe(true);
    },
  );

  it('sights a star, never the Sun, upwards from the eye in figure 8', () => {
    const figure = figureOf(8);
    const sight = figure.elements.find((e) => e.kind === 'line' && e.style === 'twilight');

    expect(sight?.kind === 'line' && sight.to.x > sight.from.x && sight.to.y > sight.from.y).toBe(
      true,
    );
    expect(textsOf(figure.elements).map((t) => t.text)).not.toContain('Sol');
  });
});
