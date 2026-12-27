import { pointOnCircle } from './clip';
import { paperReteCounts } from './counts';
import municipalities from './data/municipalities.json';
import { DATA_CREDITS, NOTICE, titlePlace } from './data/page-text';
import data from './data/stars.json';
import type { Municipality, StarCatalogue } from './data/types';
import { textWidth } from './font-metrics';
import { boxCrossesSegment } from './label-placement';
import { loadRetes } from './load-retes';
import type { Page } from './page';
import { buildPages } from './pages';
import { flatten, weightOf, type Primitive, type TextPrimitive } from './primitives';
import type { Point } from './projection';
import { buildCover, buildInstructions, buildTimeTable } from './text-pages';

const textsOf = (page: Page): TextPrimitive[] =>
  page.elements.flatMap(flatten).flatMap((e) => (e.kind === 'text' ? [e] : []));
/** The words of a page as one string, without the breaks. */
const read = (page: Page): string =>
  textsOf(page)
    .map((t) => t.text)
    .join(' ')
    .replace(/\u00a0/g, ' ');

const cover = buildCover({ place: 'Porto', latitude: '41,15° N', stars: 25, openings: 11 });
const values = {
  place: 'Porto',
  openings: 11,
  latitude: 41.1485,
  altitude: 72,
  sunrise: '4:31',
  sunset: '19:29',
  paperRete: (await loadRetes()).paper,
};
const assembly = buildInstructions(values);
const table = buildTimeTable({ place: 'Porto', longitude: -8.61, timeZone: 'Europe/Lisbon' });

describe('the pages of text', () => {
  it('counts the stars and the openings of the paper rete on its drawing', async () => {
    const { stars } = data as unknown as StarCatalogue;

    expect(paperReteCounts((await loadRetes()).paper)).toEqual({
      stars: stars.filter((star) => star.rete.includes('paper')).length,
      openings: 11,
    });
  });

  it('puts the print settings before the materials, in a thick frame and large', () => {
    const texts = textsOf(cover.page);
    const at = (words: string) => texts.findIndex((t) => t.text.includes(words));
    const settings = texts.slice(at('ANTES DE IMPRIMIR'), at('Página'));

    expect(at('ANTES DE IMPRIMIR')).toBeLessThan(at('Materiais'));
    expect(settings.map((t) => t.size)).toEqual(settings.map(() => 4.4));
    expect(Math.max(...texts.slice(1).map((t) => t.size))).toBe(4.4);
    expect(
      cover.page.elements.filter((e) => e.kind === 'path' && e.style === 'frame-thick'),
    ).toHaveLength(1);
    for (const words of ['100 %', 'nenhumas', 'ajustar à página', '100 mm']) {
      expect(read(cover.page)).toContain(words);
    }
  });

  it.each([
    ['cover', cover],
    ['time table', table],
  ])('repeats the notice and the credits on the %s', (_, built) => {
    const whole = (runs: typeof NOTICE) =>
      runs
        .map((r) => r.text)
        .join('')
        .replace(/ /g, '');
    const written = read(built.page).replace(/ /g, '');

    expect(written).toContain(whole(NOTICE));
    expect(written).toContain(whole(DATA_CREDITS));
  });

  it('writes the whole notice in its «tu» wording', () => {
    const whole = NOTICE.map((run) => run.text).join('');

    expect(whole).toBe(
      'Projeto educativo e sem fins lucrativos. Este site foi construído com a ajuda de inteligência artificial (IA), por isso pode conter erros. Os cálculos foram verificados, mas a precisão depende da impressão e da montagem. Não uses este astrolábio para navegação nem para decisões de segurança. Nunca olhes diretamente para o Sol, nem através das miras.',
    );
  });

  it('writes the values of the municipality', () => {
    const written = assembly.map((built) => read(built.page)).join(' ');

    expect(written).toContain('11 aberturas');
    for (const value of ['72°', '4:31', '19:29']) expect(written).toContain(value);
    expect(read(table.page)).toContain('A tabela diz 1:40. 15:20 + 1:40 = 17:00');
    expect(read(cover.page)).toContain('25 estrelas');
  });

  it('warns about the Sun at the sights, after the checks and by the time table', () => {
    const written = assembly.map((built) => read(built.page)).join(' ');

    expect(written).toContain('Nunca olhes para o Sol através das miras.');
    expect(written).toContain('nem ao longo da alidade');
    expect(read(table.page)).toContain('Sol: nunca olhe para o Sol através das miras.');
  });

  it('refers to figure 7 in the heading of the last check, and to figure 8 in the first step', () => {
    const written = assembly.map((built) => read(built.page)).join(' ');

    expect(written).toContain('O teste do dia mais longo. (Fig. 7) No verso');
    expect(written).not.toContain('estão no centro. (Fig.');
    expect(read(table.page)).toContain('(Fig. 8)');
    expect(read(table.page)).not.toContain('{fig');
  });

  it('writes the promise of a longer guide as a paragraph, not as a step', () => {
    const texts = textsOf(table.page);
    const later = texts.find((t) => t.text.startsWith('Em breve'))!;
    const numbers = texts.filter((t) => /^\d\.$/.test(t.text)).map((t) => t.text);

    expect(numbers).toEqual(['1.', '2.', '3.', '4.', '5.']);
    expect(later.position.x).toBeCloseTo(15 - 105, 9);
  });

  it('fits every municipality as the app titles it, with the district of a repeated name', () => {
    const all = municipalities as Municipality[];
    // A page with no room for a block throws.
    for (const municipality of all) {
      const place = titlePlace(municipality, all);
      expect(() => buildInstructions({ ...values, place }), place).not.toThrow();
      // The fullest page keeps a spare line of text.
      const [spare] = buildTimeTable({ ...municipality, place }).free;
      expect(spare, place).toBeGreaterThanOrEqual(4.6);
    }
  }, 120_000);
});

/** A drawn element as chains of points; curves by their ends only. */
function chains(element: Primitive): Point[][] {
  const around = (start: number, sweep: number, circle: { centre: Point; radius: number }) =>
    Array.from({ length: 65 }, (_, i) => pointOnCircle(circle, start + (sweep * i) / 64));
  switch (element.kind) {
    case 'line':
      return [[element.from, element.to]];
    case 'circle':
      return [around(0, 2 * Math.PI, element)];
    case 'arc':
      return [around(element.start, element.sweep, element)];
    case 'path': {
      const found: Point[][] = [];
      for (const command of element.commands) {
        if (command.type === 'move') found.push([command.to]);
        else if (command.type === 'close') found.at(-1)!.push(found.at(-1)![0]);
        else found.at(-1)!.push(command.to);
      }
      return found;
    }
    default:
      return [];
  }
}

describe('the composed pages of the municipalities with the longest titles', () => {
  const all = municipalities as Municipality[];
  const longest = [...all]
    .sort((a, b) => titlePlace(b, all).length - titlePlace(a, all).length)
    .slice(0, 3);
  const places = [...longest, ...all.filter((m) => m.name === 'Lagoa')];
  const names = ['cover', 'assembly1', 'assembly2', 'timeTable'] as const;

  it('have no line over a text, no line at the edge and nothing in the author line', async () => {
    const retes = await loadRetes();
    /** The top of the link of the author line, from the middle of the paper. */
    const authorTop = 148.5 - 289.6;
    const found = places.flatMap((municipality) => {
      const title = titlePlace(municipality, all);
      const pages = buildPages(municipality, retes, title);
      return names.flatMap((name) => {
        const elements = pages[name].elements.flatMap(flatten);
        const lines = elements
          .flatMap(chains)
          .flatMap((chain) => chain.slice(1).map((to, i) => [chain[i], to] as const));
        const problems = lines
          .filter((line) =>
            line.some((p) => Math.abs(p.x) > 100 || Math.abs(p.y) > 143.5 || p.y < authorTop),
          )
          .map(() => 'a line is at the edge or in the author line');
        for (const element of elements) {
          if (element.kind !== 'text' || element.link?.includes('github')) continue;
          const { text, size, style, anchor, position } = element;
          const half = textWidth(text, size, weightOf(style) === 600) / 2;
          const box = {
            centre: {
              x: position.x + { start: half, middle: 0, end: -half }[anchor],
              y: position.y,
            },
            halfWidth: half,
            halfHeight: size * 0.343,
            rotation: 0,
          };
          if (lines.some((line) => boxCrossesSegment(box, [...line]))) {
            problems.push(`a line crosses «${text}»`);
          }
          if (position.y - size < authorTop) problems.push(`«${text}» is in the author line`);
        }
        return problems.map((problem) => `${title}, ${name}: ${problem}`);
      });
    });

    expect(found).toEqual([]);
  });

  it('still fit on pages 1 and 9 with the whole notice and credits', async () => {
    const retes = await loadRetes();
    const squeezed = (words: string) => words.replace(/\s/g, '');
    for (const municipality of places) {
      // A page with no room for a block throws.
      const pages = buildPages(municipality, retes, titlePlace(municipality, all));
      for (const page of [pages.cover, pages.timeTable]) {
        for (const runs of [NOTICE, DATA_CREDITS]) {
          expect(squeezed(read(page))).toContain(squeezed(runs.map((run) => run.text).join('')));
        }
      }
    }
  });

  // The notes under the front and the back send the reader to «passos 2 a 4, página 7».
  it('have steps 1 to 4 on page 7, where the notes of the parts send the reader', async () => {
    const retes = await loadRetes();
    for (const municipality of places) {
      const pages = buildPages(municipality, retes, titlePlace(municipality, all));
      const written = read(pages.assembly1);

      for (const step of ['Colar o verso', 'Alinhar a frente', 'Recortar o corpo']) {
        expect(written).toContain(step);
      }
      expect(read(pages.assembly2)).not.toContain('Recortar o corpo');
    }
  });
});
