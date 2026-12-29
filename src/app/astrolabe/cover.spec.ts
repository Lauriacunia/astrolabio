import { MODEL_AREA } from './cover';
import municipalities from './data/municipalities.json';
import { titlePlace } from './data/page-text';
import type { Municipality } from './data/types';
import { textWidth } from './font-metrics';
import { loadRetes } from './load-retes';
import { PAGE, type Page } from './page';
import { buildPages } from './pages';
import { flatten, weightOf, type Primitive, type TextPrimitive } from './primitives';
import type { Point } from './projection';
import { renderSvg } from './svg';

const all = municipalities as Municipality[];
const porto = all.find((m) => m.slug === 'porto')!;

/** The words of the cover itself, not those engraved on the astrolabe. */
const words = (page: Page): TextPrimitive[] =>
  page.elements.flatMap(flatten).flatMap((e) => (e.kind === 'text' && !e.matrix ? [e] : []));

const model = (page: Page): Primitive[] => {
  const found = page.elements.find((e) => e.kind === 'group' && e.name === 'model')!;
  return flatten(found);
};

const points = (element: Primitive): Point[] => {
  if (element.kind === 'text') return [element.position];
  if (element.kind !== 'path') return [];
  return element.commands.flatMap((c) =>
    c.type === 'close' ? [] : c.type === 'curve' ? [c.control1, c.control2, c.to] : [c.to],
  );
};

describe('the front cover', () => {
  it('says only what it must, with the signature and the author line', async () => {
    const page = buildPages(porto, await loadRetes()).cover;

    expect(words(page).map((t) => t.text)).toEqual([
      'Astrolab',
      '[\u00a041,15° N\u00a0]',
      '[\u00a01:1 · A4\u00a0]',
      'Astrolábio',
      'Porto',
      'Para imprimir, montar',
      'e explorar o céu.',
      expect.stringContaining('Laura Acuña'),
    ]);
  });

  it('writes the name of the municipality on the plate of its astrolabe', async () => {
    const page = buildPages(porto, await loadRetes()).cover;
    const engraved = model(page)
      .flatMap((e) => (e.kind === 'text' ? [e.text] : []))
      .join('');

    expect(engraved).toContain('Porto');
    expect(engraved).toContain('41,15°');
  });

  it('is white paper: it fills nothing outside the astrolabe, the mark and the fine dots', async () => {
    const page = buildPages(porto, await loadRetes()).cover;
    const filled = page.elements
      .filter((e) => !(e.kind === 'group' && ['model', 'brand', 'grid'].includes(e.name)))
      .flatMap(flatten)
      .filter((e) => e.kind === 'path' && e.filled);

    expect(filled).toEqual([]);
  });

  it('fits every municipality: whole lines, within the margins, and the astrolabe large', async () => {
    const retes = await loadRetes();
    const problems: string[] = [];
    for (const municipality of all) {
      const title = titlePlace(municipality, all);
      const page = buildPages(municipality, retes, title).cover;

      const texts = words(page);
      // Whole on one line, or on two for a long name.
      const written = texts.map((t) => t.text).join(' ');
      if (!written.includes(title)) problems.push(`${title}: name missing`);
      for (const { text, size, style } of texts.slice(0, -1)) {
        if (textWidth(text, size, weightOf(style) === 600) > 180) {
          problems.push(`${title}: «${text}» is too wide`);
        }
        if (title.includes(text) && size < 7) problems.push(`${title}: «${text}» is too small`);
      }
      // From the left and from the top of the paper.
      const drawn = model(page).flatMap(points);
      const xs = drawn.map((p) => p.x + PAGE.width / 2);
      const ys = drawn.map((p) => PAGE.height / 2 - p.y);
      const [left, right] = [Math.min(...xs), Math.max(...xs)];
      const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
      if (
        left < MODEL_AREA.left - 0.01 ||
        right > MODEL_AREA.left + MODEL_AREA.width + 0.01 ||
        top < MODEL_AREA.top - 0.01 ||
        bottom > MODEL_AREA.top + MODEL_AREA.height + 0.01
      ) {
        problems.push(`${title}: the astrolabe is outside its area`);
      }
      if (Math.max(right - left, bottom - top) < 150) problems.push(`${title}: too small`);
    }

    expect(problems).toEqual([]);
  }, 120_000);

  it('lays each engraved text in its plane, the same way in the SVG preview', async () => {
    const page = buildPages(porto, await loadRetes()).cover;
    const svg = new DOMParser().parseFromString(
      renderSvg(page.elements, { size: PAGE, colours: page.colours }),
      'image/svg+xml',
    );
    const engraved = model(page).flatMap((e) => (e.kind === 'text' ? [e] : []));
    const written = [...svg.querySelectorAll('text[transform^="matrix"]')];

    expect(written).toHaveLength(engraved.length);
    engraved.slice(0, 40).forEach((text, i) => {
      const [a, b, c, d, e, f] = /matrix\(([^)]*)\)/
        .exec(written[i].getAttribute('transform')!)![1]
        .split(' ')
        .map(Number);
      const { xx, xy, yx, yy } = text.matrix!;
      // In SVG y grows downwards: the baseline goes to (xx, -yx), and "down" to (-xy, yy).
      expect([a, b, c, d].map((v) => v.toFixed(2))).toEqual(
        [xx, -yx, -xy, yy].map((v) => v.toFixed(2)),
      );
      expect(e).toBeCloseTo(text.position.x, 2);
      expect(f).toBeCloseTo(-text.position.y, 2);
    });
  });
});
