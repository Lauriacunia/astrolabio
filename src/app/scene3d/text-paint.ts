// Writes the texts of a drawing on a 2D canvas, placed as the SVG renderer places them. The canvas
// comes from the caller, so that this needs no DOM.

import { CHARACTER_WIDTH } from '../astrolabe/label-placement';
import { BASELINE_OFFSET } from '../astrolabe/primitives';
import type { Point } from '../astrolabe/projection';
import { TEXT_FONT, TEXT_PIXELS_PER_MM } from './constants';
import type { TextItem } from './scene-data';

/** The part of CanvasRenderingContext2D that is used. */
export type TextContext = Pick<
  CanvasRenderingContext2D,
  | 'font'
  | 'fillStyle'
  | 'textAlign'
  | 'textBaseline'
  | 'fontKerning'
  | 'measureText'
  | 'fillText'
  | 'save'
  | 'restore'
  | 'translate'
  | 'rotate'
>;

/** Millimetres. */
export interface Box {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

/** Points that a text stays near, and how near. */
function reach(item: TextItem): { points: Point[]; margin: number } {
  const length = item.size * item.text.length * CHARACTER_WIDTH;
  if (item.kind === 'text') {
    const beside = item.anchor === 'middle' ? length / 2 : length;
    return { points: [item.position], margin: beside + item.size };
  }
  // The two ends and the middle of its arc, which may be a small part of a large circle.
  const half = Math.min(Math.PI, length / 2 / item.radius);
  const points = [-1, -0.5, 0, 0.5, 1].map((share) => ({
    x: item.centre.x + item.radius * Math.cos(item.angle + share * half),
    y: item.centre.y + item.radius * Math.sin(item.angle + share * half),
  }));
  // Between two of these points the arc bulges by less than this.
  return { points, margin: item.size + item.radius * (1 - Math.cos(half / 4)) };
}

/** A box that holds every text, so that a texture is no larger than it has to be. */
export function textBox(items: readonly TextItem[]): Box {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const item of items) {
    const { points, margin } = reach(item);
    for (const { x, y } of points) {
      minX = Math.min(minX, x - margin);
      minY = Math.min(minY, y - margin);
      maxX = Math.max(maxX, x + margin);
      maxY = Math.max(maxY, y + margin);
    }
  }
  return { minX, minY, width: maxX - minX, height: maxY - minY };
}

const ALIGN = { start: 'left', middle: 'center', end: 'right' } as const;

export function paintTexts(context: TextContext, items: readonly TextItem[], box: Box): void {
  const scale = TEXT_PIXELS_PER_MM;
  const write = (text: string, x: number, y: number, rotation: number, size: number): void => {
    context.save();
    context.translate((x - box.minX) * scale, (box.minY + box.height - y) * scale);
    context.rotate(-rotation);
    context.fillText(text, 0, BASELINE_OFFSET * size * scale);
    context.restore();
  };

  for (const item of items) {
    context.font = `${item.weight} ${item.size * scale}px ${TEXT_FONT}`;
    context.fillStyle = item.colour;
    context.textBaseline = 'alphabetic';
    context.fontKerning = 'none';
    if (item.kind === 'text') {
      context.textAlign = ALIGN[item.anchor];
      write(item.text, item.position.x, item.position.y, item.rotation, item.size);
      continue;
    }
    // Along a circle, letter by letter. Outward text reads clockwise, inward anticlockwise.
    context.textAlign = 'center';
    const reading = item.orientation === 'outward' ? -1 : 1;
    const widths = [...item.text].map((c) => context.measureText(c).width / scale);
    let along = -widths.reduce((sum, width) => sum + width, 0) / 2;
    [...item.text].forEach((character, i) => {
      const angle = item.angle + (reading * (along + widths[i] / 2)) / item.radius;
      along += widths[i];
      write(
        character,
        item.centre.x + item.radius * Math.cos(angle),
        item.centre.y + item.radius * Math.sin(angle),
        angle + (reading * Math.PI) / 2,
        item.size,
      );
    });
  }
}
