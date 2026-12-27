import { textWidth } from './font-metrics';
import { flow, frame, list, paragraph, space, table, type Block } from './layout';
import { flatten, weightOf, type TextPrimitive } from './primitives';

const textsOf = (block: Block, left = 15, top = 10): TextPrimitive[] =>
  block
    .draw(left, top)
    .flatMap(flatten)
    .flatMap((e) => (e.kind === 'text' ? [e] : []));

/** From the middle of the paper back to its left and top. */
const fromLeft = ({ position }: TextPrimitive): number => position.x + 105;
const fromTop = ({ position }: TextPrimitive): number => 148.5 - position.y;

describe('paragraph', () => {
  it('wraps bold and regular words together, left-aligned', () => {
    const block = paragraph('Tem de medir **100\u00a0mm**. Se não medir, repita.', {
      width: 45,
      size: 4,
      lineHeight: 6,
    });
    const texts = textsOf(block);
    const lines = new Map<number, TextPrimitive[]>();
    for (const text of texts) {
      lines.set(fromTop(text), [...(lines.get(fromTop(text)) ?? []), text]);
    }

    expect(block.height).toBe(lines.size * 6);
    expect([...lines.keys()]).toEqual([...lines.keys()].map((_, i) => 13 + 6 * i));
    for (const line of lines.values()) {
      expect(fromLeft(line[0])).toBeCloseTo(15, 9);
      const last = line.at(-1)!;
      const end = fromLeft(last) + textWidth(last.text, 4, weightOf(last.style) === 600);
      expect(end).toBeLessThanOrEqual(60);
    }
    const bold = texts.find((t) => weightOf(t.style) === 600)!;
    expect(bold.text).toBe('100\u00a0mm');
    // The full stop follows the bold words with no space.
    const stop = texts[texts.indexOf(bold) + 1];
    expect(stop.text.startsWith('.')).toBe(true);
    expect(fromLeft(stop)).toBeCloseTo(fromLeft(bold) + textWidth(bold.text, 4, true), 9);
  });

  it('keeps the link on each piece of words that break over two lines', () => {
    const url = 'https://example.org';
    const texts = textsOf(
      paragraph([{ text: 'Ver ' }, { text: 'muitas palavras ligadas', url }, { text: ' aqui' }], {
        width: 25,
      }),
    );

    const linked = texts.filter((t) => t.link === url);
    expect(linked.length).toBeGreaterThan(1);
    expect(linked.map((t) => t.text).join(' ')).toBe('muitas palavras ligadas');
    expect(texts.filter((t) => !t.link).map((t) => t.text)).toEqual(['Ver', 'aqui']);
  });

  it('refuses a word wider than the line', () => {
    expect(() => paragraph('Capricórnio', { width: 10 })).toThrow(RangeError);
  });
});

describe('paragraph at its limits', () => {
  it('takes no room when it is empty or blank', () => {
    for (const content of ['', '   ', '****', []] as const) {
      const block = paragraph(content, { width: 40 });

      expect(block.height).toBe(0);
      expect(block.draw(0, 0)).toEqual([]);
    }
  });

  it('refuses words that a non-breaking space joins into more than a line', () => {
    expect(() => paragraph('cem milímetros', { width: 18 })).not.toThrow();
    expect(() => paragraph('cem\u00a0milímetros', { width: 18 })).toThrow(RangeError);
  });

  it('refuses a word that is too wide only once its bold and regular parts are added', () => {
    const width = textWidth('astro', 3.5, true) + 1;

    expect(() => paragraph('**astro**lábio', { width })).toThrow('astrolábio');
  });

  it('keeps mixed bold and regular words inside the line at any width, losing none', () => {
    const content = 'Um **mapa** do céu, que **roda devagar**. (**Fig.\u00a01**) Fim**!**';
    const plain = content.replaceAll('*', '');
    for (let width = 22; width <= 80; width += 0.5) {
      const texts = textsOf(paragraph(content, { width }));

      for (const text of texts) {
        const end = fromLeft(text) + textWidth(text.text, text.size, weightOf(text.style) === 600);
        expect(end, `${text.text} at ${width} mm`).toBeLessThanOrEqual(15 + width + 1e-9);
      }
      expect(
        texts
          .map((t) => t.text)
          .join('')
          .replaceAll(' ', ''),
      ).toBe(plain.replaceAll(' ', ''));
    }
  });

  it('stops at a character that it has no width for', () => {
    expect(() => paragraph('Sol \u2648', { width: 40 })).toThrow('U+2648');
  });
});

describe('list', () => {
  it('numbers the items and hangs their lines', () => {
    const block = list(['uma linha que não cabe numa só', 'outra'], {
      width: 30,
      numbered: true,
      indent: 6,
    });
    const texts = textsOf(block);

    expect(texts.filter((t) => fromLeft(t) === 15).map((t) => t.text)).toEqual(['1.', '2.']);
    const rest = texts.filter((t) => fromLeft(t) !== 15);
    expect(rest.length).toBeGreaterThan(2);
    for (const text of rest) expect(fromLeft(text)).toBeCloseTo(21, 9);
  });
});

describe('frame and table', () => {
  it('puts a thick border around the height of its contents', () => {
    const block = frame((width) => paragraph('Sol', { width }), { width: 80, thick: true });
    const [border] = block.draw(15, 10);

    expect(border.kind === 'path' && border.style).toBe('frame-thick');
    expect(block.height).toBeCloseTo(4.6 + 6, 9);
    expect(fromLeft(textsOf(block)[0])).toBeCloseTo(18, 9);
  });

  it('makes a row as high as its tallest cell, with thick lines where asked', () => {
    const block = table(
      [
        ['a', 'b'],
        ['c', 'duas linhas de texto'],
      ],
      { widths: [10, 20], padding: 1, thickAbove: [1] },
    );
    const lines = block.draw(0, 0).flatMap((e) => (e.kind === 'line' ? [e] : []));

    expect(lines.map((l) => l.style)).toEqual(['frame', 'frame-thick', 'frame']);
    expect(148.5 - lines[1].from.y).toBeCloseTo(6.6, 9);
    expect(148.5 - lines[2].from.y).toBeCloseTo(block.height, 9);
  });
});

describe('flow', () => {
  const places = [
    { left: 0, top: 0, bottom: 100 },
    { left: 100, top: 0, bottom: 100 },
  ];

  it('moves a block that does not fit to the next column, and says what is left', () => {
    const { free } = flow([space(70), space(40), space(40)], places, 5);

    expect(free).toEqual([30, 15]);
  });

  it('refuses a block that no column has room for', () => {
    expect(() => flow([space(70), space(70), space(70)], places, 5)).toThrow(
      'The text does not fit on its page: block 3 of 3',
    );
    expect(() => flow([space(101)], places, 5)).toThrow(RangeError);
  });
});
