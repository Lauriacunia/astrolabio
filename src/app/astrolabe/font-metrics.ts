// The real widths of Archivo, without kerning or ligatures, as both renderers set it.

import widths from './data/font-widths.json';

const table = (advances: readonly number[]): ReadonlyMap<string, number> =>
  new Map(Array.from(widths.characters, (c, i) => [c, advances[i]]));

const FACES = { regular: table(widths.regular), semiBold: table(widths.semiBold) };

/** Advance width of a text in millimetres, at a font size (em) in millimetres. */
export function textWidth(text: string, size: number, bold = false): number {
  const face = bold ? FACES.semiBold : FACES.regular;
  let thousandths = 0;
  for (const character of text) {
    const advance = face.get(character);
    if (advance === undefined) {
      const code = character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0');
      throw new Error(`No width for "${character}" (U+${code}) in "${text}"`);
    }
    thousandths += advance;
  }
  return (thousandths * size) / 1000;
}
