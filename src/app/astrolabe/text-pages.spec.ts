import { MONTH_NAMES, SIGN_NAMES } from './data/names';
import { pointOnCircle } from './clip';
import { formatLatitude } from './format';
import { BRAND_NAME } from './brand-mark';
import { paperReteCounts } from './counts';
import municipalities from './data/municipalities.json';
import { assemblySteps, checksText, overviewText } from './data/instructions-text';
import { DATA_CREDITS, NOTICE, pdfDetails, titlePlace } from './data/page-text';
import data from './data/stars.json';
import type { Municipality, StarCatalogue } from './data/types';
import { textWidth } from './font-metrics';
import { boxCrossesSegment } from './label-placement';
import { loadRetes } from './load-retes';
import { toRadians } from './constants';
import { buildBack } from './back';
import { buildFront } from './front';
import type { Page } from './page';
import { buildPages, frontLabels } from './pages';
import { flatten, weightOf, type Primitive, type TextPrimitive } from './primitives';
import type { Point } from './projection';
import { buildInstructions, buildOverview, buildTimeTable } from './text-pages';

const textsOf = (page: Page): TextPrimitive[] =>
  page.elements.flatMap(flatten).flatMap((e) => (e.kind === 'text' ? [e] : []));
/** The words of a page as one string, without the breaks. */
const read = (page: Page): string =>
  textsOf(page)
    .map((t) => t.text)
    .join(' ')
    .replace(/\u00a0/g, ' ');

const retes = await loadRetes();
const overviewValues = { latitude: '41,15° N', stars: 25, openings: 11, retes };
const overview = buildOverview({ place: 'Porto', ...overviewValues });
const values = {
  place: 'Porto',
  openings: 11,
  latitude: 41.1485,
  altitude: 72,
  sunrise: '4:31',
  sunset: '19:29',
  paperRete: retes.paper,
  front: buildFront({
    latitude: toRadians(41.1485),
    labels: frontLabels({ name: 'Porto', latitude: 41.1485 }),
  }),
  back: buildBack({ labels: { signs: SIGN_NAMES, months: MONTH_NAMES, sunWarning: '' } }),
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

  it('puts the print settings before the materials, in three boxes and very large', () => {
    const texts = textsOf(overview.page);
    const at = (words: string) => texts.findIndex((t) => t.text.startsWith(words));
    const largest = [...texts].sort((a, b) => b.size - a.size).slice(0, 4);
    const boxes = overview.page.elements.filter((e) => e.kind === 'path' && e.style === 'box');

    expect(at('ANTES DE IMPRIMIR')).toBeLessThan(at('MATERIAIS'));
    // Apart from «Índice», nothing is larger than the three settings.
    expect(largest.map((t) => t.text.replace(/\u00a0/g, ' '))).toEqual(
      expect.arrayContaining(['A4', '100 %', '0']),
    );
    // Three settings and two retes.
    expect(boxes).toHaveLength(5);
    for (const words of [
      'só de um lado (sem frente e verso)',
      'tamanho real',
      'nunca «ajustar à página»',
      'nenhumas',
      '100 mm',
      'confirma a escala em todas as páginas com peças',
    ]) {
      expect(read(overview.page)).toContain(words);
    }
  });

  it('keeps every material and every fact about the two retes on page 1', () => {
    const text = overviewText({ place: 'Porto', stars: 25, openings: 11 });
    const written = read(overview.page).replace(/[\s*]/g, '');
    const wanted = [
      text.intro,
      ...text.materials.map((m) => m.what),
      text.also,
      text.tools,
      text.difficulty,
      ...text.retes.flatMap((r) => [r.name, r.page, r.stars, r.needs, r.work]),
    ];

    for (const value of wanted) expect(written).toContain(value.replace(/[\s*]/g, ''));
  });

  it('keeps every step, check and warning on the two pages of instructions', () => {
    // Without the references to the figures, which the pages write out.
    const bare = (words: string) => words.replace(/\{fig:\d\}|\(Fig\.\s?\d\)|[\s*]/g, '');
    const written = bare(assembly.map((built) => read(built.page)).join(' '));
    const checks = checksText(values);
    const wanted = [
      ...assemblySteps(11).flatMap((step) => [
        step.heading,
        step.warning ?? '',
        ...step.paragraphs.map((p) => (typeof p === 'string' ? p : p.text)),
      ]),
      ...checks.checks,
      ...checks.longestDay,
      checks.tolerance,
      checks.warning,
    ];

    // A paragraph that goes on into the next column is not split, so each is found whole.
    for (const value of wanted) expect(written).toContain(bare(value));
  });

  it('gives the astronomy corrections of the steps', () => {
    const written = [...assembly.map((built) => read(built.page)), read(table.page)].join(' ');

    for (const words of [
      'Pousa o cartão sobre cartão canelado, nunca na mão.',
      'No corpo, usa a ponta do x-ato, com a ajuda de um adulto.',
      'O corpo é a frente, o cartão e o verso, já colados.',
      'serve a parte vazia da página 6',
      'esferográfica sem tinta',
      'levanta um pouco as pernas do atache',
      '(os símbolos estão no verso)',
      'marca, mais ou menos, as 4:31',
      'marca, mais ou menos, as 19:29',
      'Não mede 100 mm: errado',
      '(não a Polar)',
      'Sem mexeres na aranha',
    ]) {
      expect(written).toContain(words);
    }
  });

  it.each([
    ['page 1', overview],
    ['time table', table],
  ])('repeats the notice and the credits on %s', (_, built) => {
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
    expect(read(overview.page)).toContain('25 estrelas');
  });

  it('warns about the Sun at the sights, after the checks and by the time table', () => {
    const written = assembly.map((built) => read(built.page)).join(' ');

    expect(written).toContain('Nunca olhes para o Sol através das miras.');
    expect(written).toContain('nem ao longo da alidade');
    expect(read(table.page)).toContain('Sol: nunca olhes para o Sol através das miras.');
  });

  it('says on page 1 when the card rete cannot give the time by the Sun, under rete B only', () => {
    const [film, paper] = overviewText({ place: 'Porto', stars: 25, openings: 11 }).retes;
    const sentence = 'De 17 de novembro a 25 de janeiro, não dá para ler as horas pelo Sol.';

    expect(paper).toMatchObject({ name: 'B · Cartolina', limit: sentence });
    expect(film).not.toHaveProperty('limit');
    expect(read(overview.page).replace(/\s/g, '')).toContain(sentence.replace(/\s/g, ''));
  });

  it('says on page 9 which date to use after midnight, for the alidade and the table', () => {
    const written = read(table.page).replace(/\s+/g, ' ');

    expect(written).toContain('Depois da meia-noite, usa a data em que a noite começou.');
    expect(written).toContain('Soma o valor da tabela, com a mesma data.');
  });

  it('asks for an adult wherever the craft knife cuts the body, the rete or the alidade', () => {
    const steps = assemblySteps(11);
    const knife = steps.filter((step) => JSON.stringify(step.paragraphs).includes('x-ato'));

    expect(knife).toHaveLength(4);
    for (const step of knife) expect(JSON.stringify(step.paragraphs)).toContain('um adulto');
    expect(JSON.stringify(steps[5].paragraphs)).toContain(
      'corta-a com o x-ato e a régua de metal, com a ajuda de um adulto.',
    );
  });

  it('speaks with «tu» on every page and in the details of the file', async () => {
    const porto = (municipalities as Municipality[]).find((m) => m.name === 'Porto')!;
    const pages = buildPages(porto, await loadRetes());
    const written = [...Object.values(pages).map(read), ...Object.values(pdfDetails('Porto'))].join(
      ' ',
    );
    // Forms that are only formal commands or address. «pode» is left out, as the notice says
    // it of the site, and so are nouns written alike, such as «a escala» or «a cola».
    const formal =
      /(?<!\p{L})(imprima|recorte|cole|escolha|faça|meça|veja|use|olhe|deixe|retire|espete|passe|enfie|encoste|alise|siga|alargue|marque|dobre|abra|ponha|volte|fure|atravesse|segure|pendure|prenda|dê|rode|some|conte|leia|anote|tire|apoie|afaste|procure|corrija|repita|confirme|precisa|o seu|a sua|os seus|as suas|para si)(?!\p{L})/giu;
    // «corte» is also the noun of «base de corte», never written with a capital.
    const command = /(?<!\p{L})Corte(?!\p{L})/gu;

    expect(written.match(formal)).toBeNull();
    expect(written.match(command)).toBeNull();
  });

  it('signs the cover and page 1, and no other, with the mark and the name', async () => {
    const porto = (municipalities as Municipality[]).find((m) => m.name === 'Porto')!;
    const pages = buildPages(porto, await loadRetes());
    const signed = Object.entries(pages).filter(
      ([, page]) =>
        page.elements
          .flatMap(flatten)
          .some((e) => e.kind === 'path' && e.style.startsWith('logo')) ||
        textsOf(page).some((t) => t.text === BRAND_NAME),
    );
    const mark = pages.overview.elements.flatMap(flatten).filter((e) => e.kind === 'path');

    expect(signed.map(([name]) => name)).toEqual(['cover', 'overview']);
    expect(mark.filter((e) => e.style === 'logo').map((e) => e.filled ?? false)).toEqual([
      true,
      false,
    ]);
  });

  it('keeps the title of every municipality clear of the latitude, and large', () => {
    const all = municipalities as Municipality[];
    for (const municipality of all) {
      const place = titlePlace(municipality, all);
      const { page } = buildOverview({ place, ...overviewValues });
      const texts = textsOf(page);
      const title = texts.find((t) => t.text === `Astrolábio (${place})`)!;
      const latitude = texts.find((t) => t.text.includes('41,15'))!;
      const titleEnd = title.position.x + textWidth(title.text, title.size, true);
      const start = latitude.position.x - textWidth(latitude.text, latitude.size);

      expect(start - titleEnd, place).toBeGreaterThan(1);
      expect(title.size, place).toBeGreaterThanOrEqual(6.5);
    }
  });

  it('lists in the index the pages that are there, and what to type to print each', async () => {
    const porto = (municipalities as Municipality[]).find((m) => m.name === 'Porto')!;
    const pages = Object.values(buildPages(porto, await loadRetes()));
    const texts = textsOf(pages[1]);
    // The two columns of numbers, by where their texts are anchored.
    const numbers = texts.filter((t) => t.style === 'accent' && t.size === 7);
    const printer = texts.filter((t) => t.style === 'accent-strong' && t.anchor === 'end');

    expect(numbers.map((t, i) => [t.text, printer[i].text])).toEqual([
      ['1', '2'],
      ['2–3', '3 e 4'],
      ['4 / 5', '5 ou 6'],
      ['6', '7'],
      ['7–8', '8 e 9'],
      ['9', '10'],
    ]);
    numbers.forEach((t, i) => expect(printer[i].position.y - t.position.y).toBeCloseTo(0.3, 9));
    // What the index says of each page is on that sheet of the file.
    const onSheet = (sheet: number) => read(pages[sheet - 1]);
    expect(onSheet(2)).toContain('ANTES DE IMPRIMIR');
    expect(onSheet(3)).toContain('[ FRENTE ]');
    expect(onSheet(4)).toContain('[ VERSO ]');
    expect(onSheet(5)).toContain('ARANHA EM PELÍCULA');
    expect(onSheet(6)).toContain('ARANHA DE CARTOLINA');
    expect(onSheet(7)).toContain('RÉGUA, ALIDADE');
    expect(onSheet(8)).toContain('Montagem');
    expect(onSheet(9)).toContain('Está tudo certo?');
    expect(onSheet(10)).toContain('Da hora solar à hora do relógio');
    expect(read(pages[1])).toContain('imprime só a página 2 (na impressora, escreve 3)');
    expect(read(pages[7])).toContain('Continua na página 8');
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
    const later = texts.find((t) => t.text.startsWith('No site, em «Aprende»'))!;
    const numbers = texts.filter((t) => t.style === 'on-dot').map((t) => t.text);

    expect(numbers).toEqual(['1', '2', '3', '4', '5']);
    expect(later.position.x).toBeCloseTo(15 - 105, 9);
  });

  it('keeps pages 1 and 9 from overflowing for all 308 municipalities', async () => {
    const all = municipalities as Municipality[];
    const retes = await loadRetes();
    let spareOfFirst = Infinity;
    let spareOfLast = Infinity;
    for (const municipality of all) {
      const place = titlePlace(municipality, all);
      const first = buildOverview({
        place,
        latitude: formatLatitude(municipality.latitude),
        stars: 25,
        openings: 11,
        retes,
      });
      spareOfFirst = Math.min(spareOfFirst, ...first.free);
      spareOfLast = Math.min(spareOfLast, ...buildTimeTable({ ...municipality, place }).free);
    }
    console.info(
      `Least room left: page 1 ${spareOfFirst.toFixed(2)} mm, page 9 ${spareOfLast.toFixed(2)} mm`,
    );
    expect(all).toHaveLength(308);
  }, 120_000);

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
  const names = ['overview', 'assembly1', 'assembly2', 'timeTable'] as const;

  it('have no line over a text, no line at the edge and nothing in the author line', async () => {
    const retes = await loadRetes();
    /** The top of the link of the author line, from the middle of the paper. */
    const authorTop = 148.5 - 289.6;
    const found = places.flatMap((municipality) => {
      const title = titlePlace(municipality, all);
      const pages = buildPages(municipality, retes, title);
      return names.flatMap((name) => {
        // The page number shares the line of the author on purpose.
        const elements = pages[name].elements
          .filter((e) => !(e.kind === 'group' && e.name === 'page-number'))
          .flatMap(flatten);
        const lines = elements
          // Pale areas and filled dots are what words are written on, not lines.
          .filter((e) => !(e.style === 'tint' || e.style === 'dot'))
          .flatMap(chains)
          .flatMap((chain) => chain.slice(1).map((to, i) => [chain[i], to] as const));
        const problems = lines
          .filter((line) =>
            line.some((p) => Math.abs(p.x) > 100 || Math.abs(p.y) > 143.5 || p.y < authorTop),
          )
          .map(() => 'a line is at the edge or in the author line');
        for (const element of elements) {
          // A number on a dot lies on top of the path that leads through it.
          if (element.kind !== 'text' || element.link?.includes('github')) continue;
          if (element.style === 'on-dot') continue;
          const { text, size, style, anchor, position } = element;
          const half = textWidth(text, size, weightOf(style) === 600) / 2;
          const along = { start: half, middle: 0, end: -half }[anchor];
          const { rotation } = element;
          const box = {
            centre: {
              x: position.x + along * Math.cos(rotation),
              y: position.y + along * Math.sin(rotation),
            },
            halfWidth: half,
            halfHeight: size * 0.343,
            rotation,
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
      for (const page of [pages.overview, pages.timeTable]) {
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

      for (const step of ['Cola o verso', 'Alinha e cola a frente', 'Recorta o corpo']) {
        expect(written).toContain(step);
      }
      expect(read(pages.assembly2)).not.toContain('Recorta o corpo');
    }
  });
});
