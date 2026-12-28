// Renders drawing primitives to a vector PDF, one page each, at full size. It follows the contract
// of astrolabe/primitives.ts: millimetres, the origin in the middle of the paper and +y up, while
// jsPDF measures from the top left corner with +y down.

import { jsPDF } from 'jspdf';

import type { Page } from '../astrolabe/page';
import {
  BASELINE_OFFSET,
  LINE_ENDS,
  paintOf,
  weightOf,
  type ArcTextPrimitive,
  type Colours,
  type LinearMap,
  type PathCommand,
  type Primitive,
  type StyleName,
  type TextPrimitive,
} from '../astrolabe/primitives';
import type { Point } from '../astrolabe/projection';
import { arcToCubics } from '../astrolabe/shapes';

export interface PdfFonts {
  /** Contents of the TrueType files, in base64. */
  regular: string;
  semiBold: string;
}

export interface PdfDetails {
  title: string;
  author: string;
  subject: string;
  language: string;
}

export interface PdfOptions {
  fonts: PdfFonts;
  details: PdfDetails;
  /** For all pages; a page may add its own. */
  colours?: Colours;
  /** Pages at the start that have no page number, such as a cover. */
  unnumberedPages?: number;
}

const FONT = 'Archivo';
const POINTS_PER_MM = 72 / 25.4;
/** How far a link reaches above and below the baseline, as fractions of the font size. */
const LINK_BOX = { above: 0.75, below: 0.25 };

const apply = ({ xx, xy, yx, yy }: LinearMap, { x, y }: Point): Point => ({
  x: xx * x + xy * y,
  y: yx * x + yy * y,
});

const rotationMap = (angle: number): LinearMap => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { xx: cos, xy: -sin, yx: sin, yy: cos };
};

/** `first`, then `second`. */
function compose(second: LinearMap, first: LinearMap): LinearMap {
  const x = apply(second, { x: first.xx, y: first.yx });
  const y = apply(second, { x: first.xy, y: first.yy });
  return { xx: x.x, xy: y.x, yx: x.y, yy: y.y };
}

/** `point` turned anticlockwise around the origin. */
function turned(point: Point, angle: number): Point {
  if (!angle) return point;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

function createDocument(width: number, height: number, options: PdfOptions): jsPDF {
  const { fonts, details, unnumberedPages } = options;
  const doc = new jsPDF({
    unit: 'mm',
    format: [width, height],
    compress: true,
    putOnlyUsedFonts: true,
    floatPrecision: 5,
  });
  for (const [file, data, style] of [
    ['Archivo-Regular.ttf', fonts.regular, 'normal'],
    ['Archivo-SemiBold.ttf', fonts.semiBold, 'bold'],
  ]) {
    doc.addFileToVFS(file, data);
    doc.addFont(file, FONT, style);
  }
  const { title, author, subject, language } = details;
  doc.setProperties({ title, author, subject });
  doc.viewerPreferences({ PrintScaling: 'None' });
  // `setLanguage` of jsPDF has no pt-PT, and silently leaves it out. Its typings lack `write`.
  const internal = doc.internal as typeof doc.internal & { write: (text: string) => void };
  internal.events.subscribe('putCatalog', () => {
    internal.write(`/Lang (${language})`);
    if (unnumberedPages) {
      // Viewers then call the pages by the numbers printed on them: none, then 1 onwards.
      internal.write(`/PageLabels << /Nums [0 << >> ${unnumberedPages} << /S /D >>] >>`);
    }
  });
  return doc;
}

/** Draws on the current page of `doc`. */
function pageRenderer(doc: jsPDF, { width, height }: Page, colours: Colours) {
  const paper = ({ x, y }: Point): [number, number] => [width / 2 + x, height / 2 - y];

  function draw(
    commands: readonly PathCommand[],
    style: StyleName,
    filled: boolean,
    turn: number,
  ): void {
    const paint = paintOf(style, filled, colours);
    if (paint.filled) {
      doc.setFillColor(paint.colour);
    } else {
      doc.setDrawColor(paint.colour);
      doc.setLineWidth(paint.width);
      doc.setLineDashPattern([...paint.dash], 0);
      doc.setLineCap(LINE_ENDS.cap);
      doc.setLineJoin(LINE_ENDS.join);
      // A ratio, but jsPDF scales it as if it were a length in millimetres.
      doc.setLineMiterLimit(LINE_ENDS.miterLimit / POINTS_PER_MM);
    }
    const at = (point: Point) => paper(turned(point, turn));
    for (const command of commands) {
      switch (command.type) {
        case 'move':
          doc.moveTo(...at(command.to));
          break;
        case 'line':
          doc.lineTo(...at(command.to));
          break;
        case 'curve':
          doc.curveTo(...at(command.control1), ...at(command.control2), ...at(command.to));
          break;
        case 'close':
          doc.close();
      }
    }
    if (paint.filled) {
      doc.fill();
    } else {
      doc.stroke();
    }
  }

  /** jsPDF leaves out what the current font lacks, and the rest of the text, without an error. */
  function requireGlyphs(text: string): void {
    const { metadata } = doc.getFont();
    for (const character of text) {
      // jsPDF writes UTF-16 units one by one, so a character made of two is never written.
      if (character.length === 1 && metadata.characterToGlyph(character.charCodeAt(0))) continue;
      const code = character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
      throw new Error(`The font has no glyph for "${character}" (U+${code}) in "${text}"`);
    }
  }

  /** Sets the font, and returns the advance width of a text in millimetres. */
  function useFont({
    text,
    style,
    size,
  }: {
    text: string;
    style: StyleName;
    size: number;
  }): (part: string) => number {
    doc.setFont(FONT, weightOf(style) === 400 ? 'normal' : 'bold');
    requireGlyphs(text);
    doc.setFontSize(size * POINTS_PER_MM);
    doc.setTextColor(paintOf(style, true, colours).colour);
    return (part) => doc.getStringUnitWidth(part) * size;
  }

  /**
   * A text anchored at `position` on the drawing and turned by `rotation`. jsPDF rotates around
   * the start of the baseline, so that point is worked out here.
   */
  function write(
    { text, size, anchor, link }: Omit<TextPrimitive, 'kind' | 'position' | 'rotation'>,
    position: Point,
    rotation: number,
    advance: (text: string) => number,
    /** The whole map of the letters, rotation included, for a text in a tilted plane. */
    matrix?: LinearMap,
  ): void {
    const before = { start: 0, middle: 0.5, end: 1 }[anchor] * advance(text);
    /** The point of the page `along` the baseline from its start and `above` it. */
    const local = (along: number, above: number): [number, number] => {
      const point = { x: along - before, y: above - BASELINE_OFFSET * size };
      const offset = matrix ? apply(matrix, point) : turned(point, rotation);
      return paper({ x: position.x + offset.x, y: position.y + offset.y });
    };
    if (matrix) {
      // jsPDF maps the point it is given by this matrix, in points from the bottom of the page. So
      // the point is that corner, and the translation of the matrix puts it on the baseline.
      const [x, y] = local(0, 0);
      const { xx, xy, yx, yy } = matrix;
      const map = doc.Matrix(xx, yx, xy, yy, x * POINTS_PER_MM, (height - y) * POINTS_PER_MM);
      doc.text(text, 0, height, { angle: map });
    } else {
      doc.text(text, ...local(0, 0), { angle: (rotation * 180) / Math.PI });
    }

    if (!link) return;
    const written = text.includes(link) ? link : text;
    const from = advance(text.slice(0, text.indexOf(written)));
    const to = from + advance(written);
    const corners = [from, to].flatMap((along) =>
      [LINK_BOX.above, -LINK_BOX.below].map((above) => local(along, above * size)),
    );
    const xs = corners.map(([x]) => x);
    const ys = corners.map(([, y]) => y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    doc.link(left, top, Math.max(...xs) - left, Math.max(...ys) - top, { url: link });
  }

  /** Letter by letter, each at the middle of its advance width along the circle. */
  function writeArc(element: ArcTextPrimitive, turn: number): void {
    const { centre, radius, angle, orientation, size, style } = element;
    const advance = useFont(element);
    // Reading runs clockwise when the letter tops point away from the centre.
    const reading = orientation === 'outward' ? -1 : 1;
    const letters = Array.from(element.text);
    const widths = letters.map(advance);
    let along = -widths.reduce((sum, width) => sum + width, 0) / 2;
    const middle = turned(centre, turn);
    letters.forEach((letter, i) => {
      const at = angle + turn + (reading * (along + widths[i] / 2)) / radius;
      along += widths[i];
      write(
        { text: letter, size, anchor: 'middle', style },
        { x: middle.x + radius * Math.cos(at), y: middle.y + radius * Math.sin(at) },
        at + (reading * Math.PI) / 2,
        advance,
      );
    });
  }

  function render(element: Primitive, turn: number): void {
    switch (element.kind) {
      case 'line':
        draw(
          [
            { type: 'move', to: element.from },
            { type: 'line', to: element.to },
          ],
          element.style,
          false,
          turn,
        );
        break;
      case 'circle':
        draw(
          [...arcToCubics(element.centre, element.radius, 0, 2 * Math.PI), { type: 'close' }],
          element.style,
          element.filled ?? false,
          turn,
        );
        break;
      case 'arc':
        draw(
          arcToCubics(element.centre, element.radius, element.start, element.sweep),
          element.style,
          false,
          turn,
        );
        break;
      case 'path':
        draw(element.commands, element.style, element.filled ?? false, turn);
        break;
      case 'text': {
        const { matrix, rotation } = element;
        write(
          element,
          turned(element.position, turn),
          rotation + turn,
          useFont(element),
          matrix && compose(rotationMap(turn), compose(matrix, rotationMap(rotation))),
        );
        break;
      }
      case 'arc-text':
        writeArc(element, turn);
        break;
      case 'group':
        for (const child of element.children) render(child, turn + element.rotation);
    }
  }

  return (element: Primitive) => render(element, 0);
}

export function renderPdf(pages: readonly Page[], options: PdfOptions): ArrayBuffer {
  const [first] = pages;
  if (!first) throw new RangeError('A PDF needs at least one page');
  const doc = createDocument(first.width, first.height, options);
  pages.forEach((page, i) => {
    if (i) doc.addPage([page.width, page.height]);
    page.elements.forEach(pageRenderer(doc, page, { ...options.colours, ...page.colours }));
  });
  return doc.output('arraybuffer');
}
