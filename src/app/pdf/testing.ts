// Helpers for the specs of this folder: just enough of a PDF reader and of a TrueType reader to
// check the file without asking jsPDF what it wrote.

import type { Point } from '../astrolabe/projection';

export const MM_PER_POINT = 25.4 / 72;

/** Character widths and the bounding box of a TrueType file, in em. */
export function readFont(file: Uint8Array<ArrayBuffer>) {
  const data = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const tables = new Map<string, number>();
  for (let i = 0; i < data.getUint16(4); i++) {
    const at = 12 + i * 16;
    const tag = String.fromCharCode(...file.subarray(at, at + 4));
    tables.set(tag, data.getUint32(at + 8));
  }
  const table = (tag: string): number => tables.get(tag)!;
  const unitsPerEm = data.getUint16(table('head') + 18);
  const boundingBox = [36, 38, 40, 42].map((at) => data.getInt16(table('head') + at));
  const metrics = data.getUint16(table('hhea') + 34);
  const advanceOfGlyph = (glyph: number): number =>
    data.getUint16(table('hmtx') + 4 * Math.min(glyph, metrics - 1)) / unitsPerEm;

  // The Unicode subtable of format 4.
  const cmap = table('cmap');
  let format4 = 0;
  for (let i = 0; i < data.getUint16(cmap + 2); i++) {
    const subtable = cmap + data.getUint32(cmap + 8 + i * 8);
    if (data.getUint16(subtable) === 4) format4 = subtable;
  }
  const segments = data.getUint16(format4 + 6) / 2;
  const glyphOf = (character: string): number => {
    const code = character.codePointAt(0)!;
    for (let i = 0; i < segments; i++) {
      const at = format4 + 14 + i * 2;
      if (code > data.getUint16(at)) continue;
      const start = data.getUint16(at + segments * 2 + 2);
      if (code < start) return 0;
      const delta = data.getUint16(at + segments * 4 + 2);
      const rangeAt = at + segments * 6 + 2;
      const range = data.getUint16(rangeAt);
      if (!range) return (code + delta) & 0xffff;
      const glyph = data.getUint16(rangeAt + range + (code - start) * 2);
      return glyph ? (glyph + delta) & 0xffff : 0;
    }
    return 0;
  };

  return {
    boundingBox,
    glyphOf,
    advanceOfGlyph,
    width: (text: string, size: number): number =>
      size * Array.from(text).reduce((sum, c) => sum + advanceOfGlyph(glyphOf(c)), 0),
  };
}

/** A painted path, with its points in the coordinates of the drawing. */
export interface PdfPath {
  kind: 'path';
  filled: boolean;
  width: number;
  dash: number[];
  /** Line ends as the file sets them: PDF codes, and the miter limit as a ratio. */
  ends: { cap: number; join: number; miterLimit: number };
  commands: { type: 'm' | 'l' | 'c' | 'h'; points: Point[] }[];
}

/** One text, with the start of its baseline. */
export interface PdfText {
  kind: 'text';
  font: PdfFont;
  size: number;
  start: Point;
  /** Direction of the baseline. */
  cos: number;
  sin: number;
  /** Where the up direction of the letters goes. */
  up: [number, number];
  glyphs: number[];
  text: string;
}

export interface PdfFont {
  embedded: boolean;
  boundingBox: number[];
  unicode: Map<number, string>;
  /** The /W entries: width of a glyph in thousandths of the em, which viewers use to place text. */
  widths: Map<number, number>;
}

export interface PdfPage {
  /** Points. */
  mediaBox: number[];
  links: { url: string; left: number; right: number; bottom: number; top: number }[];
  paints: (PdfPath | PdfText)[];
}

interface PdfObject {
  dictionary: string;
  stream?: Uint8Array<ArrayBuffer>;
}

const latin1 = (bytes: Uint8Array): string => {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return text;
};

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<string> {
  const stream = new DecompressionStream('deflate');
  const writer = stream.writable.getWriter();
  void writer.write(data);
  void writer.close();
  return latin1(new Uint8Array(await new Response(stream.readable).arrayBuffer()));
}

function readObjects(bytes: Uint8Array<ArrayBuffer>): Map<number, PdfObject> {
  const source = latin1(bytes);
  const objects = new Map<number, PdfObject>();
  const header = /(\d+) 0 obj\n/g;
  for (let match = header.exec(source); match; match = header.exec(source)) {
    const from = header.lastIndex;
    let end = source.indexOf('endobj', from);
    const marker = source.indexOf('stream\n', from);
    if (marker === -1 || marker > end) {
      objects.set(Number(match[1]), { dictionary: source.slice(from, end) });
    } else {
      const dictionary = source.slice(from, marker);
      const length = Number(/\/Length (\d+)/.exec(dictionary)![1]);
      const stream = bytes.slice(marker + 7, marker + 7 + length);
      objects.set(Number(match[1]), { dictionary, stream });
      end = source.indexOf('endobj', marker + 7 + length);
    }
    header.lastIndex = end;
  }
  return objects;
}

export async function readPdf(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  const objects = readObjects(bytes);
  const all = [...objects.values()];
  const referenced = (dictionary: string, key: string): PdfObject =>
    objects.get(Number(new RegExp(`/${key} \\[?\\s*(\\d+) 0 R`).exec(dictionary)![1]))!;
  const content = async ({ dictionary, stream }: PdfObject): Promise<string> =>
    dictionary.includes('/FlateDecode') ? inflate(stream!) : latin1(stream!);

  const find = (pattern: RegExp): PdfObject => all.find((o) => pattern.test(o.dictionary))!;
  const catalog = find(/\/Type \/Catalog/).dictionary;
  const info = find(/\/Producer/).dictionary;
  const root = find(/\/Type \/Pages/).dictionary;
  const kids = /\/Kids \[([^\]]*)\]/.exec(root)![1];

  const fonts = new Map<string, PdfFont>();
  const resources = find(/\/ProcSet/).dictionary;
  for (const [, name, id] of resources.matchAll(/\/(F\d+) (\d+) 0 R/g)) {
    const type0 = objects.get(Number(id))!.dictionary;
    const descendant = referenced(type0, 'DescendantFonts').dictionary;
    const descriptor = referenced(descendant, 'FontDescriptor').dictionary;
    const cmap = await content(referenced(type0, 'ToUnicode'));
    const unicode = new Map<number, string>();
    for (const [, block] of cmap.matchAll(/beginbfchar\n([\s\S]*?)\nendbfchar/g)) {
      for (const [, glyph, code] of block.matchAll(/<(\w+)><(\w+)>/g)) {
        unicode.set(parseInt(glyph, 16), String.fromCharCode(parseInt(code, 16)));
      }
    }
    fonts.set(name, {
      embedded: /\/FontFile2 \d+ 0 R/.test(descriptor),
      boundingBox: /\/FontBBox \[([^\]]*)\]/.exec(descriptor)![1].split(' ').map(Number),
      unicode,
      widths: new Map(
        [...descendant.matchAll(/(\d+) \[([\d.]+)\]/g)].map(([, glyph, width]) => [
          Number(glyph),
          Number(width),
        ]),
      ),
    });
  }

  const pages: PdfPage[] = [];
  for (const [, id] of kids.matchAll(/(\d+) 0 R/g)) {
    const { dictionary } = objects.get(Number(id))!;
    const mediaBox = /\/MediaBox \[([^\]]*)\]/.exec(dictionary)![1].split(' ').map(Number);
    const links = [
      ...dictionary.matchAll(/\/Subtype \/Link \/Rect \[([^\]]*)\].*?\/URI \((.*?)\)/g),
    ].map(([, rectangle, url]) => {
      const [x1, y1, x2, y2] = rectangle.split(' ').map((v) => Number(v) * MM_PER_POINT);
      const [halfWidth, halfHeight] = [2, 3].map((i) => (mediaBox[i] * MM_PER_POINT) / 2);
      return {
        url,
        left: Math.min(x1, x2) - halfWidth,
        right: Math.max(x1, x2) - halfWidth,
        bottom: Math.min(y1, y2) - halfHeight,
        top: Math.max(y1, y2) - halfHeight,
      };
    });
    const operators = await content(referenced(dictionary, 'Contents'));
    pages.push({ mediaBox, links, paints: readPaints(operators, mediaBox, fonts) });
  }

  return {
    pages,
    fonts: [...fonts.values()],
    catalog,
    info,
    hasImages: all.some((o) => /\/Subtype \/Image/.test(o.dictionary)),
  };
}

/** Reads the operators that jsPDF writes for paths and texts. Others are ignored. */
function readPaints(
  operators: string,
  mediaBox: number[],
  fonts: Map<string, PdfFont>,
): (PdfPath | PdfText)[] {
  const paints: (PdfPath | PdfText)[] = [];
  const toDrawing = (x: number, y: number): Point => ({
    x: (x - mediaBox[2] / 2) * MM_PER_POINT,
    y: (y - mediaBox[3] / 2) * MM_PER_POINT,
  });
  let operands: string[] = [];
  let width = 0;
  let dash: number[] = [];
  let commands: PdfPath['commands'] = [];
  let font = '';
  // The initial values of the PDF format.
  const ends = { cap: 0, join: 0, miterLimit: 10 };
  let size = 0;
  let matrix = [1, 0, 0, 1, 0, 0];

  for (const token of operators.match(/\[[^\]]*\]|<[0-9a-f]*>|\/?[^\s[\]<>]+/g) ?? []) {
    if (/^[[<\d./-]/.test(token)) {
      operands.push(token);
      continue;
    }
    const numbers = operands.map(Number);
    switch (token) {
      case 'w':
        width = numbers[0] * MM_PER_POINT;
        break;
      case 'd':
        dash = (operands[0].match(/[\d.]+/g) ?? []).map((v) => Number(v) * MM_PER_POINT);
        break;
      case 'J':
        ends.cap = numbers[0];
        break;
      case 'j':
        ends.join = numbers[0];
        break;
      case 'M':
        ends.miterLimit = numbers[0];
        break;
      case 'm':
      case 'l':
      case 'c': {
        const points = [];
        for (let i = 0; i < numbers.length; i += 2) {
          points.push(toDrawing(numbers[i], numbers[i + 1]));
        }
        commands.push({ type: token, points });
        break;
      }
      case 'h':
        commands.push({ type: token, points: [] });
        break;
      case 'S':
      case 'f':
        paints.push({
          kind: 'path',
          filled: token === 'f',
          width,
          dash,
          ends: { ...ends },
          commands,
        });
        commands = [];
        break;
      case 'Tf':
        font = operands[0].slice(1);
        size = numbers[1] * MM_PER_POINT;
        break;
      case 'Td':
        matrix = [1, 0, 0, 1, numbers[0], numbers[1]];
        break;
      case 'Tm':
        matrix = numbers;
        break;
      case 'Tj': {
        const face = fonts.get(font)!;
        const glyphs = (operands[0].match(/[0-9a-f]{4}/g) ?? []).map((v) => parseInt(v, 16));
        paints.push({
          kind: 'text',
          font: face,
          size,
          start: toDrawing(matrix[4], matrix[5]),
          cos: matrix[0],
          sin: matrix[1],
          up: [matrix[2], matrix[3]],
          glyphs,
          text: glyphs.map((glyph) => face.unicode.get(glyph) ?? '\ufffd').join(''),
        });
        break;
      }
    }
    operands = [];
  }
  return paints;
}
