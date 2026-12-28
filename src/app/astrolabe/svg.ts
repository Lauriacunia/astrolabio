// Renders drawing primitives to an SVG string with real physical size. SVG y grows downwards, so
// every y is negated here.

import {
  BASELINE_OFFSET,
  LINE_ENDS,
  paintOf,
  weightOf,
  type Colours,
  type PathCommand,
  type Primitive,
  type StyleName,
} from './primitives';
import type { Point } from './projection';

export interface SvgOptions {
  /** Millimetres: one number for a square, or both sides. The origin is in the middle. */
  size: number | { width: number; height: number };
  /** Colours by style name; black where not given. */
  colours?: Colours;
  fontFamily?: string;
  /** Prefix for element ids, to keep them unique when several drawings share a page. */
  idPrefix?: string;
  /** Millimetres: no stroke is thinner, for a drawing shown far smaller than it is. */
  minStroke?: number;
}

const number = (value: number): string => String(Math.round(value * 1000) / 1000);
const xy = ({ x, y }: Point): string => `${number(x)} ${number(-y)}`;
const degrees = (radians: number): number => (radians * 180) / Math.PI;

const escape = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pathData(commands: readonly PathCommand[]): string {
  return commands
    .map((command) => {
      switch (command.type) {
        case 'move':
          return `M ${xy(command.to)}`;
        case 'line':
          return `L ${xy(command.to)}`;
        case 'curve':
          return `C ${xy(command.control1)} ${xy(command.control2)} ${xy(command.to)}`;
        case 'close':
          return 'Z';
      }
    })
    .join(' ');
}

/** SVG arc from one angle to another. A positive sweep is anticlockwise on screen. */
function arcData(
  centre: Point,
  radius: number,
  start: number,
  sweep: number,
  halfTurn = false,
): string {
  const at = (angle: number): Point => ({
    x: centre.x + radius * Math.cos(angle),
    y: centre.y + radius * Math.sin(angle),
  });
  const large = Math.abs(sweep) > Math.PI ? 1 : 0;
  const clockwise = sweep < 0 ? 1 : 0;
  const [from, to] = [at(start), at(start + sweep)];
  let written = number(radius);
  if (halfTurn) {
    // Rounding can leave the ends a little closer than the diameter, and the centre of such an
    // arc then moves by tenths of a millimetre. A radius no longer than half the written chord
    // is scaled up by SVG to exactly that, which keeps the centre in place.
    const chord = Math.hypot(
      Number(number(to.x)) - Number(number(from.x)),
      Number(number(to.y)) - Number(number(from.y)),
    );
    written = number(Math.min(Number(written), Math.floor(chord * 500 + 1e-6) / 1000));
  }
  return `M ${xy(from)} A ${written} ${written} 0 ${large} ${clockwise} ${xy(to)}`;
}

export function renderSvg(
  elements: readonly Primitive[],
  {
    size,
    colours = {},
    fontFamily = 'Archivo, Arial, sans-serif',
    idPrefix = 'a',
    minStroke = 0,
  }: SvgOptions,
): string {
  let textPaths = 0;

  const paint = (style: StyleName, filled: boolean): string => {
    const painted = paintOf(style, filled, colours);
    if (painted.filled) {
      return `class="${style}" fill="${painted.colour}" stroke="none"`;
    }
    const dash = painted.dash.length ? ` stroke-dasharray="${painted.dash.join(' ')}"` : '';
    return `class="${style}" fill="none" stroke="${painted.colour}" stroke-width="${Math.max(minStroke, painted.width)}"${dash}`;
  };

  const weight = (style: StyleName): string =>
    weightOf(style) === 400 ? '' : ` font-weight="${weightOf(style)}"`;

  const render = (element: Primitive): string => {
    switch (element.kind) {
      case 'line':
        return `<path d="M ${xy(element.from)} L ${xy(element.to)}" ${paint(element.style, false)}/>`;
      case 'circle':
        return `<circle cx="${number(element.centre.x)}" cy="${number(-element.centre.y)}" r="${number(element.radius)}" ${paint(element.style, element.filled ?? false)}/>`;
      case 'arc':
        return `<path d="${arcData(element.centre, element.radius, element.start, element.sweep)}" ${paint(element.style, false)}/>`;
      case 'path':
        return `<path d="${pathData(element.commands)}" ${paint(element.style, element.filled ?? false)}/>`;
      case 'text': {
        const { matrix, position, rotation } = element;
        const drop = BASELINE_OFFSET * element.size;
        // With a matrix, the text is written at the origin and carried to its place by the matrix.
        let at = `x="${number(position.x)}" y="${number(-position.y + drop)}"`;
        let turn = rotation
          ? ` transform="rotate(${number(-degrees(rotation))} ${xy(position)})"`
          : '';
        if (matrix) {
          const { xx, xy: across, yx, yy } = matrix;
          // The same map in the axes of SVG, where y grows downwards.
          const values = [xx, -yx, -across, yy, position.x, -position.y];
          const spin = rotation ? ` rotate(${number(-degrees(rotation))})` : '';
          at = `x="0" y="${number(drop)}"`;
          turn = ` transform="matrix(${values.map(number).join(' ')})${spin}"`;
        }
        const { link } = element;
        const anchored = (words: string): string => `<a href="${escape(link!)}">${words}</a>`;
        let content = escape(element.text);
        if (link) {
          content = element.text.includes(link)
            ? content.replace(escape(link), anchored(escape(link)))
            : anchored(content);
        }
        return `<text ${at} font-size="${element.size}" text-anchor="${element.anchor}"${weight(element.style)}${turn} ${paint(element.style, true)}>${content}</text>`;
      }
      case 'arc-text': {
        // The path runs in the reading direction, half a turn centred on the text.
        const direction = element.orientation === 'outward' ? -1 : 1;
        const id = `${idPrefix}-text-${textPaths++}`;
        const data = arcData(
          element.centre,
          element.radius,
          element.angle - (direction * Math.PI) / 2,
          direction * Math.PI,
          true,
        );
        // The path stays on the middle of the letters, which keeps their spacing right there, and
        // `dy` moves the baseline off it, towards the foot of the letters.
        const drop = number(BASELINE_OFFSET * element.size);
        return `<path id="${id}" d="${data}" fill="none"/><text font-size="${element.size}" text-anchor="middle" dy="${drop}" ${paint(element.style, true)}><textPath href="#${id}" startOffset="50%">${escape(element.text)}</textPath></text>`;
      }
      case 'group': {
        const turn = element.rotation
          ? ` transform="rotate(${number(-degrees(element.rotation))})"`
          : '';
        return `<g data-name="${escape(element.name)}"${turn}>\n${element.children.map(render).join('\n')}\n</g>`;
      }
    }
  };

  const { width, height } = typeof size === 'number' ? { width: size, height: size } : size;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${-width / 2} ${-height / 2} ${width} ${height}" font-family="${escape(fontFamily)}" stroke-linecap="${LINE_ENDS.cap}" stroke-linejoin="${LINE_ENDS.join}" stroke-miterlimit="${LINE_ENDS.miterLimit}" style="font-kerning:none;font-variant-ligatures:none">`,
    ...elements.map(render),
    '</svg>',
    '',
  ].join('\n');
}
